"use client";

import { use } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { usePortfolio } from "@/hooks/use-portfolio";
import { Panel, Badge, fmtUsd, shortMint } from "@/components/ui/panel";

export default function AssetDetail({ params }: { params: Promise<{ mint: string }> }) {
  const { mint } = use(params);
  const { publicKey } = useWallet();
  const { data, isLoading } = usePortfolio(publicKey?.toBase58() ?? null);

  if (!publicKey) return <Panel><p className="text-sm text-[var(--color-fg2)]">Connect a wallet.</p></Panel>;
  if (isLoading) return <div className="h-40 animate-pulse rounded-xl bg-[var(--color-surface)]" />;
  const a = data?.assets.find((x) => x.mint === mint);
  if (!a) return <Panel><p className="text-sm text-[var(--color-fg2)]">This asset was not found in the connected wallet.</p></Panel>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">{a.supported ? `${a.name} (${a.symbol})` : shortMint(a.mint)}</h1>
        <p className="num mt-1 text-xs text-[var(--color-fg3)]">mint {a.mint}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
          <div className="text-xs text-[var(--color-fg3)]">Reference price</div>
          <div className="num mt-1 text-lg">{a.supported ? fmtUsd(a.priceUsd) : "unavailable"}</div>
          {a.priceChange24h != null && <div className={`text-xs ${a.priceChange24h >= 0 ? "text-[var(--color-accent)]" : "text-[var(--color-danger)]"}`}>{a.priceChange24h.toFixed(2)}% 24h</div>}
        </div>
        <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
          <div className="text-xs text-[var(--color-fg3)]">Wallet quantity</div>
          <div className="num mt-1 text-lg">{a.quantity}</div>
        </div>
        <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
          <div className="text-xs text-[var(--color-fg3)]">Portfolio contribution</div>
          <div className="num mt-1 text-lg">{a.supported ? fmtUsd(a.valueUsd) : "—"}</div>
        </div>
        <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
          <div className="text-xs text-[var(--color-fg3)]">Liquidity</div>
          <div className="mt-1"><Badge tone={a.liquidityClass === "HEALTHY" ? "good" : a.liquidityClass === "MODERATE" ? "warn" : a.liquidityClass === "THIN" ? "bad" : "muted"}>{a.liquidityClass.replace("_", " ")}</Badge></div>
        </div>
      </div>
      <Panel title="Estimated exit">
        {a.exit.status === "ESTIMATED" ? (
          <>
            <div className="num text-2xl">{fmtUsd(a.exit.valueUsd)}</div>
            <p className="mt-2 text-xs text-[var(--color-fg2)]">{a.exit.methodology}</p>
          </>
        ) : (
          <p className="text-sm text-[var(--color-fg2)]">{a.exit.methodology ?? "This token does not have enough verified market data to estimate its exit value."}</p>
        )}
      </Panel>
      <Panel title="Liquidity pools (CoinGecko)">
        {a.pools.length === 0 ? <p className="text-sm text-[var(--color-fg2)]">No pools returned for this token.</p> : (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-[var(--color-fg3)]"><th className="pb-2">Pool</th><th>Reserve (USD)</th><th className="text-right">24h volume</th></tr></thead>
            <tbody>
              {a.pools.map((p) => (
                <tr key={p.address} className="border-t border-[var(--color-line)]">
                  <td className="py-2">{p.name}</td>
                  <td className="num">{p.reserveUsd.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}</td>
                  <td className="num text-right">{p.volumeUsd24h != null ? fmtUsd(p.volumeUsd24h) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      {a.provenance && <p className="num text-xs text-[var(--color-fg3)]">Source: {a.provenance.source} · fetched {new Date(a.provenance.fetchedAt).toLocaleString()}</p>}
      <p className="text-xs text-[var(--color-fg3)]">Market data by <a className="underline" href="https://www.coingecko.com" target="_blank" rel="noreferrer">CoinGecko</a>.</p>
    </div>
  );
}
