"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useEffect, useMemo, useState } from "react";
import { usePortfolio } from "@/hooks/use-portfolio";
import { Panel, fmtUsd, Badge } from "@/components/ui/panel";
import { simulateSpend } from "@/lib/finance/engine";
import Decimal from "decimal.js";

export default function Simulator() {
  const { publicKey } = useWallet();
  const { data } = usePortfolio(publicKey?.toBase58() ?? null);
  const [amount, setAmount] = useState("");
  const [budget, setBudget] = useState<number | null>(null);
  useEffect(() => { setBudget(Number(localStorage.getItem("vynt-budget") ?? 0) || null); }, []);

  const usdc = data?.assets.find((a) => a.symbol === "USDC");

  const result = useMemo(() => {
    const amt = Number(amount);
    if (!data || !amt || amt <= 0) return null;
    return simulateSpend({
      expenseUsd: new Decimal(amt),
      availableUsdc: new Decimal(usdc?.valueUsd ?? 0),
      portfolioValueUsd: new Decimal(data.portfolioValueUsd ?? 0),
      estimatedExitUsd: data.estimatedExitValueUsd != null ? new Decimal(data.estimatedExitValueUsd) : null,
      budget: budget != null ? new Decimal(budget) : null,
    });
  }, [amount, data, usdc, budget]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Spending Simulator</h1>
      {!publicKey && <Panel><p className="text-sm text-[var(--color-fg2)]">Connect a wallet to simulate an expense.</p></Panel>}
      {publicKey && (
        <>
          <Panel title="Everyday expense (USD)">
            <input inputMode="decimal" placeholder="e.g. 250" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              className="num w-56 rounded-md border border-[var(--color-line)] bg-[var(--color-elev)] px-3 py-2 text-lg" />
          </Panel>
          {result && (
            <>
              <div className="rounded-lg border border-[var(--color-warn)]/40 bg-[var(--color-warn)]/10 px-4 py-2 text-xs text-[var(--color-warn)]">{result.label}</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Panel title="Available USDC"><div className="num text-xl">{fmtUsd(usdc?.valueUsd ?? 0)}</div></Panel>
                <Panel title="Conversion required">
                  {result.needsConversion ? (
                    <>
                      <div className="num text-xl text-[var(--color-warn)]">{fmtUsd(Number(result.requiredConversionUsd.toFixed(2)))}</div>
                      <p className="mt-1 text-xs text-[var(--color-fg3)]">Your USDC does not cover this expense. Conversion cost depends on live quotes — not computed here.</p>
                    </>
                  ) : <div className="text-sm text-[var(--color-accent)]">None — USDC covers the expense.</div>}
                </Panel>
                <Panel title="Remaining portfolio value"><div className="num text-xl">{fmtUsd(Number(result.remainingPortfolioValueUsd.toFixed(2)))}</div></Panel>
                <Panel title="Remaining exit value"><div className="num text-xl">{result.remainingExitValueUsd != null ? fmtUsd(Number(result.remainingExitValueUsd.toFixed(2))) : "—"}</div></Panel>
                <Panel title="Remaining budget">
                  <div className="num text-xl">{result.remainingBudget != null ? fmtUsd(Number(result.remainingBudget.toFixed(2))) : "Budget not set"}</div>
                  <div className="mt-2"><Badge tone={result.withinBudget ? "good" : "bad"}>{result.withinBudget ? "within budget" : "over budget"}</Badge></div>
                </Panel>
              </div>
            </>
          )}
          <p className="text-xs text-[var(--color-fg3)]">Deterministic simulation — no transaction is executed. Market data by CoinGecko.</p>
        </>
      )}
    </div>
  );
}
