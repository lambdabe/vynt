const KEY = process.env.COINGECKO_API_KEY;
const BASE = "https://pro-api.coingecko.com/api/v3";

if (!KEY && process.env.NEXT_PHASE !== "phase-production-build") {
  // fail fast at runtime, not build time
  console.warn("[coingecko] COINGECKO_API_KEY is not set");
}

const cache = new Map<string, { value: unknown; expires: number }>();

export function cacheGet<T>(k: string): T | undefined {
  const hit = cache.get(k);
  if (!hit) return undefined;
  if (Date.now() > hit.expires) {
    cache.delete(k);
    return undefined;
  }
  return hit.value as T;
}

export function cacheSet(k: string, v: unknown, ttlMs: number) {
  cache.set(k, { value: v, expires: Date.now() + ttlMs });
  if (cache.size > 500) {
    const oldest = Array.from(cache.entries())
      .sort((a, b) => a[1].expires - b[1].expires)
      .slice(0, 100);
    oldest.forEach(([k2]) => cache.delete(k2));
  }
}

export class CGError extends Error {
  constructor(
    public status: number,
    message: string,
    public retryable: boolean,
  ) {
    super(message);
  }
}

export async function cgFetch<T>(path: string, opts?: { ttlMs?: number; retries?: number }): Promise<T> {
  const url = `${BASE}${path}`;
  const cached = cacheGet<T>(url);
  if (cached !== undefined) return cached;

  const retries = opts?.retries ?? 2;
  let lastErr: CGError | undefined;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12_000);
    try {
      const res = await fetch(url, {
        headers: { "x-cg-pro-api-key": KEY ?? "" },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.status === 429) {
        lastErr = new CGError(429, "CoinGecko rate limit reached", true);
        await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt));
        continue;
      }
      if (res.status === 401 || res.status === 403) {
        throw new CGError(res.status, "Invalid CoinGecko API credentials", false);
      }
      if (!res.ok) {
        lastErr = new CGError(res.status, `CoinGecko HTTP ${res.status}`, res.status >= 500);
        if (res.status >= 500) {
          await new Promise((r) => setTimeout(r, 800 * 2 ** attempt));
          continue;
        }
        throw lastErr;
      }
      const json = (await res.json()) as T;
      cacheSet(url, json, opts?.ttlMs ?? 30_000);
      return json;
    } catch (e) {
      clearTimeout(timer);
      if (e instanceof CGError) throw e;
      lastErr = new CGError(0, "CoinGecko request failed or timed out", true);
      if (attempt < retries) await new Promise((r) => setTimeout(r, 800 * 2 ** attempt));
    }
  }
  throw lastErr ?? new CGError(0, "CoinGecko request failed", true);
}
