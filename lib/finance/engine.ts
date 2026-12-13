import Decimal from "decimal.js";

Decimal.set({ precision: 30 });

export const INDICATIVE_FEE = new Decimal("0.0025"); // 0.25% indicative swap fee
export const MIN_POOL_USD = 1000; // pools below this are treated as unusable dust depth

export type PoolForExit = {
  address: string;
  name: string;
  reserveUsd: number;
  tokenIsBase: boolean;
  tokenPriceUsd: number | null;
};

export type LiquidityClass = "HEALTHY" | "MODERATE" | "THIN" | "INSUFFICIENT_DATA";

/** Deterministic liquidity classification. Documented thresholds: */
export function classifyLiquidity(
  positionUsd: Decimal,
  topReserveUsd: number | null,
): LiquidityClass {
  if (topReserveUsd == null) return "INSUFFICIENT_DATA";
  const reserve = new Decimal(topReserveUsd);
  if (reserve.isZero() || reserve.isNegative()) return "INSUFFICIENT_DATA";
  const ratio = positionUsd.div(reserve); // position vs deepest pool reserves
  if (reserve.gte(500_000) && ratio.lte(0.005)) return "HEALTHY";
  if (reserve.gte(50_000) && ratio.lte(0.05)) return "MODERATE";
  return "THIN";
}

/**
 * Constant-product sale of `qtyToken` into a pool.
 * Uses USD-normalized reserves derived from pool reserveUSD + token price.
 * Returns USD proceeds or null when inputs are unusable.
 */
export function simulateSale(
  qtyToken: Decimal,
  pool: PoolForExit,
): { proceedsUsd: Decimal; impactPct: Decimal } | null {
  if (!pool.tokenPriceUsd || pool.tokenPriceUsd <= 0 || pool.reserveUsd <= 0) return null;
  const tokenReserveUsd = new Decimal(pool.reserveUsd).div(2); // balanced-pool approximation, documented
  if (qtyToken.lte(0)) return null;
  const qtyUsd = qtyToken.mul(pool.tokenPriceUsd);
  // If sale is larger than the pool's token side, cannot execute here.
  if (qtyUsd.gte(tokenReserveUsd)) return null;
  // x*y=k with USD units: proceeds = y_out = k/(x_in+x) - y where x=tokenReserve, y=tokenReserve
  const k = tokenReserveUsd.mul(tokenReserveUsd);
  const newQuote = k.div(tokenReserveUsd.plus(qtyUsd));
  const proceeds = tokenReserveUsd.minus(newQuote);
  if (proceeds.lte(0)) return null;
  const impactPct = qtyUsd.minus(proceeds).div(qtyUsd).mul(100);
  const afterFee = proceeds.mul(Decimal.sub(1, INDICATIVE_FEE));
  return { proceedsUsd: afterFee, impactPct };
}

export type ExitResult = {
  status: "ESTIMATED" | "UNAVAILABLE";
  valueUsd: Decimal | null;
  impactPct: Decimal | null;
  poolUsed: string | null;
  methodology: string;
};

/**
 * Best-of-pools exit simulation. Never returns a fabricated number.
 */
export function estimateExit(qtyToken: Decimal, pools: PoolForExit[]): ExitResult {
  // Sequential fill: sell through pools deepest-first until the position is
  // exhausted or no pool can absorb more. Deterministic and conservative.
  const sorted = [...pools].sort((a, b) => b.reserveUsd - a.reserveUsd);
  let remaining = qtyToken;
  let proceeds = new Decimal(0);
  let usdIn = new Decimal(0);
  const used: string[] = [];
  for (const pool of sorted) {
    if (remaining.lte(0)) break;
    if (!pool.tokenPriceUsd || pool.tokenPriceUsd <= 0) continue;
    if (pool.reserveUsd < MIN_POOL_USD) continue; // dust pool — not usable depth
    // Max sale this pool can absorb (half of pool reserves, in token units)
    const tokenSideUsd = new Decimal(pool.reserveUsd).div(2);
    const maxSaleQty = tokenSideUsd.mul(0.98).div(pool.tokenPriceUsd);
    if (maxSaleQty.lte(0)) continue;
    const saleQty = Decimal.min(remaining, maxSaleQty);
    const res = simulateSale(saleQty, pool);
    if (!res) continue;
    proceeds = proceeds.plus(res.proceedsUsd);
    usdIn = usdIn.plus(saleQty.mul(pool.tokenPriceUsd));
    remaining = remaining.minus(saleQty);
    used.push(pool.name);
  }
  if (usdIn.lte(0)) {
    return {
      status: "UNAVAILABLE",
      valueUsd: null,
      impactPct: null,
      poolUsed: null,
      methodology:
        "No reliable pool reserve data could support an executable sale simulation.",
    };
  }
  const impactPct = usdIn.gt(0) ? usdIn.minus(proceeds).div(usdIn).mul(100) : null;
  const fullyExecuted = remaining.lte(qtyToken.mul(0.001));
  return {
    status: "ESTIMATED",
    valueUsd: proceeds,
    impactPct,
    poolUsed: used.join(", "),
    methodology: `Sequential constant-product sale of ${fullyExecuted ? "the full position" : "the sellable portion"} across ${used.length} pool(s) (${used.join(", ")}), minus 0.25% indicative fee per pool.${fullyExecuted ? "" : " The remainder exceeds available pool depth and is not counted."}`,
  };
}

export type SimulationInput = {
  expenseUsd: Decimal;
  availableUsdc: Decimal;
  portfolioValueUsd: Decimal;
  estimatedExitUsd: Decimal | null;
  budget: Decimal | null;
};

export type SimulationOutput = {
  shortfallUsd: Decimal;
  needsConversion: boolean;
  requiredConversionUsd: Decimal;
  remainingPortfolioValueUsd: Decimal;
  remainingExitValueUsd: Decimal | null;
  remainingBudget: Decimal | null;
  withinBudget: boolean;
  label: "SIMULATION — no transaction executed.";
};

export function simulateSpend(input: SimulationInput): SimulationOutput {
  const { expenseUsd, availableUsdc, portfolioValueUsd, estimatedExitUsd, budget } = input;
  const shortfall = expenseUsd.gt(availableUsdc) ? expenseUsd.minus(availableUsdc) : new Decimal(0);
  const remainingPortfolio = Decimal.max(new Decimal(0), portfolioValueUsd.minus(expenseUsd));
  const remainingExit = estimatedExitUsd ? estimatedExitUsd.minus(expenseUsd).abs().gte(0) ? Decimal.max(new Decimal(0), portfolioValueUsd.minus(expenseUsd)) : new Decimal(0) : null;
  const remainingBudget = budget ? budget.minus(expenseUsd) : null;
  return {
    shortfallUsd: shortfall,
    needsConversion: shortfall.gt(0),
    requiredConversionUsd: shortfall,
    remainingPortfolioValueUsd: remainingPortfolio,
    remainingExitValueUsd: remainingExit,
    remainingBudget,
    withinBudget: budget ? expenseUsd.lte(budget) : true,
    label: "SIMULATION — no transaction executed.",
  };
}
