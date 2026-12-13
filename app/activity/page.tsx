"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useConnection } from "@solana/wallet-adapter-react";
import { useEffect, useState } from "react";
import { Panel, Badge } from "@/components/ui/panel";

const NETWORK = (process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? "devnet") as string;

type Activity = { signature: string; feeSol: number | null; blockTime: number | null; ok: boolean };

export default function Activity() {
  const { publicKey } = useWallet();
  const { connection } = useConnection();
  const [items, setItems] = useState<Activity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!publicKey) return;
    (async () => {
      try {
        const sigs = await connection.getSignaturesForAddress(publicKey, { limit: 15 });
        setItems(sigs.map((s) => ({ signature: s.signature, feeSol: null, blockTime: s.blockTime ?? null, ok: !s.err })));
        setError(null);
      } catch {
        setError("Unable to load on-chain activity for this wallet.");
        setItems([]);
      }
    })();
  }, [publicKey, connection]);

  if (!publicKey) return <Panel><p className="text-sm text-[var(--color-fg2)]">Connect a wallet to see verified on-chain activity.</p></Panel>;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Activity <span className="text-xs text-[var(--color-fg3)]">({NETWORK})</span></h1>
      {error && <Panel><p className="text-sm text-[var(--color-danger)]">{error}</p></Panel>}
      {!items && !error && <div className="h-40 animate-pulse rounded-xl bg-[var(--color-surface)]" />}
      {items && items.length === 0 && !error && <Panel><p className="text-sm text-[var(--color-fg2)]">No on-chain transactions yet. Only real signatures are shown — never fabricated.</p></Panel>}
      {items && items.length > 0 && (
        <div className="space-y-2">
          {items.map((a) => (
            <div key={a.signature} className="flex items-center justify-between rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
              <div>
                <div className="num break-all text-xs">{a.signature}</div>
                <div className="text-xs text-[var(--color-fg3)]">{a.blockTime ? new Date(a.blockTime * 1000).toLocaleString() : ""}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={a.ok ? "good" : "bad"}>{a.ok ? "confirmed" : "failed"}</Badge>
                <a className="text-xs text-[var(--color-accent)]" href={`https://explorer.solana.com/tx/${a.signature}${NETWORK === "devnet" ? "?cluster=devnet" : ""}`} target="_blank" rel="noreferrer">explorer</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
