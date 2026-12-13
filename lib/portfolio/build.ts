import Decimal from "decimal.js";
import { fetchTokensInfoBatch, fetchTopPools, fetchSimplePrice } from "@/lib/coingecko/service";
import { classifyLiquidity, estimateExit } from "@/lib/finance/engine";
import type { AssetView, CGPool, PoolRef } from "@/lib/coingecko/types";

const SOL_MINT = "So11111111111111111111111111111111111111112";

type RawToken = { mint: string; amount: string; decimals: number };

function poolRefs(pools: CGPool[], mint: string, tokenPriceUsd: number | null): PoolRef[] {
  return pools.map((p) => {
    const attrs = p.attributes;
    const basePrice = Number(attrs.base_token_price_usd ?? "") || null;
    const quotePrice = Number(attrs.quote_token_price_usd ?? "") || null;
    // Determine which side is our token: prefer explicit ids, fall back to
    // price matching (verified: base_token_id can be null on this endpoint).
    let tokenIsBase = false;
    if (attrs.base_token_id) tokenIsBase = attrs.base_token_id.includes(mint);
    else if (tokenPriceUsd && basePrice) {
      const relDiff = Math.abs(basePrice - tokenPriceUsd) / tokenPriceUsd;
      tokenIsBase = relDiff < 0.05;
    }
    const priceUsd = tokenIsBase ? basePrice : quotePrice;
    return {
      address: attrs.address,
      name: attrs.name,
      reserveUsd: Number(attrs.reserve_in_usd ?? 0) || 0,
      tokenIsBase,
      priceUsd,
      volumeUsd24h: Number(attrs.volume_usd_24h ?? 0) || 0,
    };
  });
}

export async function buildPortfolio(tokens: RawToken[], solBalance: string) {
  const fetchedAt = new Date().toISOString();
  const warnings: string[] = [];
  // Merge wrapped SOL (token account) into native SOL so SOL is never listed twice
  const wrappedSol = tokens.find((t) => t.mint === SOL_MINT);
  const mergedSol = wrappedSol
    ? (Number(new Decimal(solBalance).plus(new Decimal(wrappedSol.amount).div(new Decimal(10).pow(wrappedSol.decimals)))).toString())
    : solBalance;
  const all = [{ mint: SOL_MINT, amount: mergedSol, decimals: 9 }, ...tokens.filter((t) => t.mint !== SOL_MINT)];

  // Batch CoinGecko token info (includes price_usd per onchain token)
  const infos = await fetchTokensInfoBatch(all.map((t) => t.mint));
  const infoByMint = new Map(infos.map((i) => [i.attributes.address, i]));

  // SOL price fallback via simple price if onchain lacks it
  let solPrice: number | null = infoByMint.get(SOL_MINT)
    ? Number(infoByMint.get(SOL_MINT)!.attributes.price_usd) || null
    : null;
  if (solPrice == null) {
    const sp = await fetchSimplePrice(["solana"]);
    solPrice = sp.solana?.usd ?? null;
  }

  const assets: AssetView[] = [];
  let portfolioValue = new Decimal(0);
  let exitTotal = new Decimal(0);
  let anyExit = false;
  let unsupported = 0;

  for (const tok of all) {
    const qty = new Decimal(tok.amount).div(new Decimal(10).pow(tok.decimals));
    const info = infoByMint.get(tok.mint);
    const price =
      tok.mint === SOL_MINT
        ? solPrice
        : info
          ? Number(info.attributes.price_usd) || null
          : null;
    const supported = !!info && price != null && price > 0;

    if (!supported) unsupported++;
    const value = supported && price ? qty.mul(price) : null;
    if (value) portfolioValue = portfolioValue.plus(value);

    // Pools only for non-negligible positions to save API budget
    let pools: PoolRef[] = [];
    if (supported && value && value.gt(0.5)) {
      const fetched = await fetchTopPools(tok.mint, 20);
      pools = poolRefs(fetched, tok.mint, price)
        .sort((x, y) => y.reserveUsd - x.reserveUsd)
        .slice(0, 5);
    }
    const topReserve = pools.length > 0 ? Math.max(...pools.map((p) => p.reserveUsd)) : null;
    const liquidityClass = supported
      ? classifyLiquidity(value ?? new Decimal(0), topReserve)
      : "INSUFFICIENT_DATA";

    let exitStatus: AssetView["exit"]["status"] = "UNAVAILABLE";
    let exitValue: Decimal | null = null;
    let methodology: string | undefined;
    if (supported && value && value.gt(0.5) && pools.length > 0) {
      const poolExits = pools.map((p) => ({
        address: p.address,
        name: p.name,
        reserveUsd: p.reserveUsd,
        tokenIsBase: p.tokenIsBase,
        tokenPriceUsd: p.priceUsd ?? price,
      }));
      const res = estimateExit(qty, poolExits);
      if (res.status === "ESTIMATED" && res.valueUsd) {
        exitStatus = "ESTIMATED";
        exitValue = res.valueUsd;
        exitTotal = exitTotal.plus(res.valueUsd);
        anyExit = true;
        methodology = res.methodology;
      } else {
        methodology = res.methodology;
      }
    } else if (supported) {
      methodology = "Position below $0.50 or no pools found — exit estimate not computed.";
    }

    assets.push({
      mint: tok.mint,
      symbol: info?.attributes.symbol ?? "?",
      name: info?.attributes.name ?? "Unknown token",
      quantity: qty.toString(),
      decimals: tok.decimals,
      priceUsd: price,
      valueUsd: value ? Number(value.toFixed(2)) : null,
      priceChange24h: info ? Number(info.attributes.price_change_24h) || null : null,
      supported,
      pools,
      liquidityClass,
      exit: {
        status: exitStatus,
        valueUsd: exitValue ? Number(exitValue.toFixed(2)) : null,
        methodology,
      },
      provenance: info
        ? {
            source: "CoinGecko Pro onchain API (solana)",
            fetchedAt,
            isStale: false,
            methodology,
          }
        : null,
    });
  }

  // freshness flag from observedAt is handled client-side; include warnings
  assets.sort((a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1));

  return {
    portfolioValueUsd: Number(portfolioValue.toFixed(2)),
    estimatedExitValueUsd: anyExit ? Number(exitTotal.toFixed(2)) : null,
    assets,
    unsupportedCount: unsupported,
    fetchedAt,
    warnings,
  };
}
