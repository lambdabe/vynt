import { describe, it, expect } from "vitest";
import Decimal from "decimal.js";
import { classifyLiquidity, estimateExit, simulateSpend, simulateSale } from "@/lib/finance/engine";

const d = (x: number) => new Decimal(x);

describe("classifyLiquidity", () => {
  it("healthy for large reserves and small position", () => {
    expect(classifyLiquidity(d(100), 1_000_000)).toBe("HEALTHY");
  });
  it("moderate for mid reserves", () => {
    expect(classifyLiquidity(d(1000), 100_000)).toBe("MODERATE");
  });
  it("thin when position is large vs pool", () => {
    expect(classifyLiquidity(d(50_000), 100_000)).toBe("THIN");
  });
  it("insufficient data without pools", () => {
    expect(classifyLiquidity(d(10), null)).toBe("INSUFFICIENT_DATA");
  });
});

describe("simulateSale", () => {
  const pool = { address: "p", name: "X / USDC", reserveUsd: 1_000_000, tokenIsBase: true, tokenPriceUsd: 1 };
  it("proceeds below nominal value for large sales", () => {
    const res = simulateSale(d(50_000), pool);
    expect(res).not.toBeNull();
    if (res) {
      expect(res.proceedsUsd.lt(50_000)).toBe(true);
      expect(res.impactPct.gt(0)).toBe(true);
    }
  });
  it("negligible impact for tiny sales", () => {
    const res = simulateSale(d(1), pool);
    if (res) expect(res.impactPct.lt(0.5)).toBe(true);
  });
  it("rejects sales larger than pool token side", () => {
    expect(simulateSale(d(600_000), pool)).toBeNull();
  });
  it("rejects invalid pools", () => {
    expect(simulateSale(d(1), { ...pool, tokenPriceUsd: 0 })).toBeNull();
    expect(simulateSale(d(1), { ...pool, reserveUsd: 0 })).toBeNull();
  });
});

describe("estimateExit", () => {
  it("unavailable when no pool supports the sale", () => {
    const r = estimateExit(d(1_000_000), [{ address: "p", name: "X/USDC", reserveUsd: 10, tokenIsBase: true, tokenPriceUsd: 1 }]);
    expect(r.status).toBe("UNAVAILABLE");
    expect(r.valueUsd).toBeNull();
  });
  it("fills the deepest pool first", () => {
    const pools = [
      { address: "a", name: "small", reserveUsd: 40_000, tokenIsBase: true, tokenPriceUsd: 1 },
      { address: "b", name: "large", reserveUsd: 4_000_000, tokenIsBase: true, tokenPriceUsd: 1 },
    ];
    const r = estimateExit(d(10_000), pools);
    expect(r.status).toBe("ESTIMATED");
    expect(r.poolUsed).toContain("large");
    expect(r.valueUsd!.lt(10_000)).toBe(true);
  });
  it("sells the sellable portion of an oversized position across pools", () => {
    const pools = [
      { address: "a", name: "p1", reserveUsd: 100_000, tokenIsBase: true, tokenPriceUsd: 1 },
      { address: "b", name: "p2", reserveUsd: 200_000, tokenIsBase: true, tokenPriceUsd: 1 },
    ];
    const r = estimateExit(d(500_000), pools);
    expect(r.status).toBe("ESTIMATED");
    expect(r.valueUsd!.lt(300_000)).toBe(true); // only ~150k USD of depth absorbed
    expect(r.methodology).toContain("sellable portion");
  });
});

describe("simulateSpend", () => {
  it("no conversion needed when USDC covers expense", () => {
    const r = simulateSpend({ expenseUsd: d(250), availableUsdc: d(500), portfolioValueUsd: d(5000), estimatedExitUsd: d(4800), budget: d(1000) });
    expect(r.needsConversion).toBe(false);
    expect(r.withinBudget).toBe(true);
    expect(Number(r.remainingPortfolioValueUsd)).toBe(4750);
  });
  it("flags shortfall and over-budget", () => {
    const r = simulateSpend({ expenseUsd: d(250), availableUsdc: d(100), portfolioValueUsd: d(5000), estimatedExitUsd: null, budget: d(100) });
    expect(r.needsConversion).toBe(true);
    expect(Number(r.requiredConversionUsd)).toBe(150);
    expect(r.withinBudget).toBe(false);
    expect(r.remainingExitValueUsd).toBeNull();
  });
  it("never returns negative remaining values", () => {
    const r = simulateSpend({ expenseUsd: d(6000), availableUsdc: d(0), portfolioValueUsd: d(5000), estimatedExitUsd: d(4800), budget: null });
    expect(r.remainingPortfolioValueUsd.toNumber()).toBe(0);
    expect(r.remainingExitValueUsd!.toNumber()).toBe(0);
  });
  it("label is always the simulation disclaimer", () => {
    const r = simulateSpend({ expenseUsd: d(1), availableUsdc: d(1), portfolioValueUsd: d(1), estimatedExitUsd: null, budget: null });
    expect(r.label).toContain("no transaction executed");
  });
});
