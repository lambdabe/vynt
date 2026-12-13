"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useMemo, useState } from "react";
import { Panel, Badge, fmtUsd, shortMint } from "@/components/ui/panel";
import { usePortfolio } from "@/hooks/use-portfolio";
import Link from "next/link";

export default function Assets() {
  const { publicKey } = useWallet();
  const { data, isLoading, error } = usePortfolio(publicKey?.toBase58() ?? null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"value" | "name">("value");

  const assets = useMemo(() => {
    let list = data?.assets ?? [];
    if (q) list = list.filter((a) => a.symbol.toLowerCase().includes(q.toLowerCase()) || a.name.toLowerCase().includes(q.toLowerCase()) || a.mint.includes(q));
    return [...list].sort((a, b) => sort === "value" ? (b.valueUsd ?? -1) - (a.valueUsd ?? -1) : a.symbol.localeCompare(b.symbol));
  }, [data, q, sort]);

  if (!publicKey) return <Panel><p className="text-sm text-[var(--color-fg2)]">Connect a wallet to view assets.</p></Panel>;
  if (isLoading) return <Skeleton />;
  if (error) return <Panel><p className="text-sm text-[var(--color-danger)]">Unable to retrieve market data.</p></Panel>;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Assets</h1>
      <div className="flex gap-2">
        <input placeholder="Search symbol, name or mint…" value={q} onChange={(e) => setQ(e.target.value)}
          className="w-full rounded-md border border-[var(--color-line)] bg-[var(--color-elev)] px-3 py-2 text-sm" />
        <button onClick={() => setSort(sort === "value" ? "name" : "value")}
          className="rounded-md border border-[var(--color-line)] px-3 py-2 text-xs text-[var(--color-fg2)]">Sort: {sort}</button>
      </div>
      {assets.length === 0 && <Panel><p className="text-sm text-[var(--color-fg2)]">No assets found for this wallet.</p></Panel>}
      <div className="space-y-2">
        {assets.map((a) => (
          <Link key={a.mint} href={`/assets/${a.mint}`} className="block rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 hover:border-[var(--color-fg3)]">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{a.supported ? a.symbol : `${shortMint(a.mint)} (unknown)`}</div>
                <div className="num text-xs text-[var(--color-fg3)]">{a.quantity} {a.supported ? `× ${fmtUsd(a.priceUsd)}` : ""}</div>
              </div>
              <div className="text-right">
                <div className="num">{a.supported ? fmtUsd(a.valueUsd) : "Market data unavailable"}</div>
                <Badge tone={a.liquidityClass === "HEALTHY" ? "good" : a.liquidityClass === "MODERATE" ? "warn" : a.liquidityClass === "THIN" ? "bad" : "muted"}>{a.liquidityClass.replace("_", " ")}</Badge>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Skeleton() {
  return <div className="space-y-2">{[0,1,2,3].map(i => <div key={i} className="h-16 animate-pulse rounded-xl bg-[var(--color-surface)]" />)}</div>;
}
