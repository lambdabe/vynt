import { cgFetch } from "./client";
import type { CGOnchainTokenInfo, CGPool } from "./types";

const NETWORK = "solana";

/** Onchain token info by mint address. */
export async function fetchTokenInfo(mint: string): Promise<CGOnchainTokenInfo | null> {
  try {
    const data = await cgFetch<{ data: CGOnchainTokenInfo[] }>(
      `/onchain/networks/${NETWORK}/tokens/${mint}`,
      { ttlMs: 60_000 },
    );
    return data.data?.[0] ?? null;
  } catch {
    return null;
  }
}

/** Multiple tokens in one call. */
export async function fetchTokensInfoBatch(mints: string[]): Promise<CGOnchainTokenInfo[]> {
  if (mints.length === 0) return [];
  const list = mints.slice(0, 50).join(",");
  try {
    const data = await cgFetch<{ data: CGOnchainTokenInfo[] }>(
      `/onchain/networks/${NETWORK}/tokens/multi/${list}`,
      { ttlMs: 60_000 },
    );
    return data.data ?? [];
  } catch {
    return [];
  }
}

/**
 * Top pools containing the given token. NOTE (verified against live API):
 * the correct endpoint is /onchain/networks/{net}/pools?token={address} and
 * pool attributes may expose base_token_id as null → the token side is
 * resolved in build.ts by matching prices, not by name alone.
 */
export async function fetchTopPools(mint: string, limit = 5): Promise<CGPool[]> {
  try {
    const data = await cgFetch<{ data: CGPool[] }>(
      `/onchain/networks/${NETWORK}/pools?token=${mint}`,
      { ttlMs: 60_000 },
    );
    return (data.data ?? []).slice(0, limit);
  } catch {
    return [];
  }
}

/** OHLCV for a pool (single data object returned by API). */
export async function fetchPoolOHLCV(
  pool: string,
  timeframe: "day" | "hour" = "day",
  days = 7,
) {
  try {
    const data = await cgFetch<{ data?: unknown }>(
      `/onchain/networks/${NETWORK}/pools/${pool}/ohlcv/${timeframe}?aggregate=1&limit=${days}`,
      { ttlMs: 120_000 },
    );
    return data;
  } catch {
    return null;
  }
}

/** Simple price (non-onchain coins like SOL via coingecko_coin_id). */
export async function fetchSimplePrice(ids: string[]): Promise<Record<string, { usd: number }>> {
  if (ids.length === 0) return {};
  try {
    return await cgFetch(`/simple/price?ids=${ids.join(",")}&vs_currencies=usd`, { ttlMs: 30_000 });
  } catch {
    return {};
  }
}
