"use client";

import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { useState } from "react";
import { PublicKey, Transaction } from "@solana/web3.js";
import { getAssociatedTokenAddress, createTransferInstruction, getAccount, createAssociatedTokenAccountInstruction, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { Panel, Badge } from "@/components/ui/panel";
import { usdcMintFor } from "@/lib/solana/payments-client";

type TxState =
  | { phase: "idle" }
  | { phase: "error"; message: string }
  | { phase: "signing" }
  | { phase: "sent"; signature: string }
  | { phase: "success"; signature: string }
  | { phase: "failed"; signature: string };

const NETWORK = (process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? "devnet") as "devnet" | "mainnet-beta";

export default function Payments() {
  const { publicKey, signTransaction } = useWallet();
  const { connection } = useConnection();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [review, setReview] = useState(false);
  const [tx, setTx] = useState<TxState>({ phase: "idle" });

  const mint = usdcMintFor(NETWORK);
  const amt = Number(amount);

  async function send() {
    setTx({ phase: "signing" });
    try {
      const mintPk = new PublicKey(mint);
      const fromAta = await getAssociatedTokenAddress(mintPk, publicKey!);
      const acc = await getAccount(connection, fromAta);
      const baseUnits = BigInt(Math.round(amt * 1_000_000)); // USDC = 6 decimals
      if (acc.amount < baseUnits) { setTx({ phase: "error", message: "Insufficient USDC balance." }); return; }
      const toAta = getAssociatedTokenAddressSync(mintPk, new PublicKey(recipient));
      const txb = new Transaction();
      const destExists = await connection.getAccountInfo(toAta);
      if (!destExists) {
        txb.add(createAssociatedTokenAccountInstruction(publicKey!, toAta, new PublicKey(recipient), mintPk));
      }
      txb.add(createTransferInstruction(fromAta, toAta, publicKey!, baseUnits));
      txb.feePayer = publicKey!;
      if (!txb.recentBlockhash) {
        const { blockhash, lastValidBlockHeight: lvb } = await connection.getLatestBlockhash();
        txb.recentBlockhash = blockhash;
        txb.lastValidBlockHeight = lvb;
      }
      const signed = await signTransaction!(txb);
      const sig = await connection.sendRawTransaction(signed.serialize());
      setTx({ phase: "sent", signature: sig });
      // Verify on-chain before declaring success
      const latest = await connection.confirmTransaction(sig, "confirmed");
      if (latest.value.err) setTx({ phase: "failed", signature: sig });
      else setTx({ phase: "success", signature: sig });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Payment failed.";
      setTx({ phase: "error", message: msg.startsWith("User rejected") || msg.includes("reject") ? "Wallet connection was rejected." : msg });
    }
  }

  if (!publicKey) return <Panel><p className="text-sm text-[var(--color-fg2)]">Connect a wallet to send a payment.</p></Panel>;

  const explorer = (sig: string) => `https://explorer.solana.com/tx/${sig}${NETWORK === "devnet" ? "?cluster=devnet" : ""}`;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Send USDC</h1>
      <Panel title={`Network: ${NETWORK}`}>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--color-fg3)]">Recipient Solana address</label>
            <input value={recipient} onChange={(e) => setRecipient(e.target.value.trim())} placeholder="Base58 address"
              className="num mt-1 w-full rounded-md border border-[var(--color-line)] bg-[var(--color-elev)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-[var(--color-fg3)]">Amount (USDC)</label>
            <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              className="num mt-1 w-48 rounded-md border border-[var(--color-line)] bg-[var(--color-elev)] px-3 py-2 text-lg" />
          </div>
          <button disabled={!recipient || !(amt > 0)} onClick={() => setReview(true)}
            className="rounded-md bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-[#08110c] disabled:opacity-40">
            Review payment
          </button>
        </div>
      </Panel>

      {review && tx.phase === "idle" && (
        <Panel title="Confirm — you will sign exactly this">
          <ul className="space-y-1 text-sm">
            <li>Send <span className="num">{amt} USDC</span></li>
            <li>To <span className="num text-xs">{recipient}</span></li>
            <li>On <span className="num">{NETWORK}</span></li>
            <li>Mint <span className="num text-xs">{mint}</span></li>
          </ul>
          <div className="mt-4 flex gap-2">
            <button onClick={send} className="rounded-md bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-[#08110c]">Sign & send</button>
            <button onClick={() => setReview(false)} className="rounded-md border border-[var(--color-line)] px-4 py-2 text-sm">Cancel</button>
          </div>
        </Panel>
      )}

      {tx.phase === "signing" && <Panel><p className="text-sm text-[var(--color-fg2)]">Transaction submitted. Waiting for network confirmation…</p></Panel>}
      {tx.phase === "sent" && <Panel><p className="text-sm">Verifying on-chain… <span className="num text-xs">{tx.signature}</span></p></Panel>}
      {tx.phase === "success" && (
        <Panel>
          <Badge tone="good">SUCCESS — confirmed on-chain</Badge>
          <p className="num mt-2 break-all text-xs text-[var(--color-fg2)]">{tx.signature}</p>
          <a href={explorer(tx.signature)} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-[var(--color-accent)]">View in explorer →</a>
        </Panel>
      )}
      {tx.phase === "failed" && (
        <Panel>
          <Badge tone="bad">Transaction failed on-chain</Badge>
          <a href={explorer(tx.signature)} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-[var(--color-accent)]">View in explorer →</a>
        </Panel>
      )}
      {tx.phase === "error" && <Panel><p className="text-sm text-[var(--color-danger)]">{tx.message}</p></Panel>}
      <p className="text-xs text-[var(--color-fg3)]">VYNT never constructs transactions you haven&apos;t reviewed, and success is shown only after on-chain confirmation.</p>
    </div>
  );
}
