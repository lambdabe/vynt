"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useEffect, useState } from "react";
import { Stat, Panel, Badge, fmtUsd } from "@/components/ui/panel";
import { usePortfolio } from "@/hooks/use-portfolio";
import Link from "next/link";

export default function Dashboard() {
  const { publicKey } = useWallet();
  const addr = publicKey?.toBase58() ?? null;
  const [budget, setBudget] = useState<number | null>(null);
  useEffect(() => { setBudget(Number(localStorage.getItem("vynt-budget") ?? 0) || 0); }, []);
  const { data, isLoading, error, refetch } = usePortfolio(addr);

  if (!addr) return <EmptyState />;
  if (isLoading) return <Skeleton />;
  if (error) return (
    <Panel><p className="text-sm text-[var(--color-danger)]">Unable to retrieve portfolio data.</p>
    <button onClick={() => refetch()} className="mt-3 rounded-md border border-[var(--color-line)] px-4 py-2 text-xs">Retry</button></Panel>
  );
  if (!data) return null;

  const usdc = data.assets.find((a) => a.symbol === "USDC");
  const exitTone = data.estimatedExitValueUsd == null ? "warn" : "default";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Your position</h1>
        <span className="num text-xs text-[var(--color-fg3)]">as of {new Date(data.fetchedAt).toLocaleTimeString()}</span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Portfolio Value" value={fmtUsd(data.portfolioValueUsd)} sub="Market valuation of supported holdings" />
        <Stat label="Estimated Exit Value" value={fmtUsd(data.estimatedExitValueUsd)} tone={exitTone}
          sub={data.estimatedExitValueUsd == null ? "Insufficient pool data for a reliable estimate" : "Liquidity-aware simulation"} />
        <Stat label="Spending Budget" value={budget ? fmtUsd(budget) : "Not set"} sub="User-configured" />
        <Stat label="Available USDC" value={fmtUsd(usdc?.valueUsd ?? 0)} tone="accent" sub="Spendable stablecoin balance" />
      </div>
      <Panel title="Set your spending budget (USD)">
        <div className="flex gap-2">
          <input type="number" min="0" value={budget || ""} placeholder="e.g. 500"
            onChange={(e) => { setBudget(Number(e.target.value) || 0); localStorage.setItem("vynt-budget", String(e.target.value)); }}
            className="num w-40 rounded-md border border-[var(--color-line)] bg-[var(--color-elev)] px-3 py-2 text-sm" />
          <span className="self-center text-xs text-[var(--color-fg3)]">This is your own allocation — not a prediction.</span>
        </div>
      </Panel>
      <Panel title="Assets">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-[var(--color-fg3)]"><th className="pb-2">Asset</th><th>Value</th><th>Liquidity</th><th className="text-right">Exit</th></tr></thead>
          <tbody>
            {data.assets.slice(0, 6).map((a) => (
              <tr key={a.mint} className="border-t border-[var(--color-line)]">
                <td className="py-2"><Link href={`/assets/${a.mint}`} className="font-medium hover:text-[var(--color-accent)]">{a.symbol}</Link></td>
                <td className="num">{fmtUsd(a.valueUsd)}</td>
                <td><Badge tone={a.liquidityClass === "HEALTHY" ? "good" : a.liquidityClass === "MODERATE" ? "warn" : a.liquidityClass === "THIN" ? "bad" : "muted"}>{a.liquidityClass.replace("_", " ")}</Badge></td>
                <td className="num text-right">{a.exit.status === "ESTIMATED" ? fmtUsd(a.exit.valueUsd) : <span className="text-[var(--color-fg3)]">{a.exit.status}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.unsupportedCount > 0 && <p className="mt-3 text-xs text-[var(--color-warn)]">{data.unsupportedCount} token(s) without verified market data are excluded from totals. Market data unavailable.</p>}
        <div className="mt-3 text-right"><Link href="/assets" className="text-xs text-[var(--color-accent)]">View all assets →</Link></div>
      </Panel>
      <p className="text-xs text-[var(--color-fg3)]">Market data by <a className="underline" href="https://www.coingecko.com" target="_blank" rel="noreferrer">CoinGecko</a>. Estimates are not guaranteed liquidation amounts.</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-8 text-center">
      <h2 className="text-lg font-medium">Connect your Solana wallet</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--color-fg2)]">VYNT reads only your public wallet address. No keys, no approvals beyond what you explicitly sign.</p>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-[var(--color-surface)]" />)}
    </div>
  );
}
