"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";

export function DynamicConnectButton() {
  const { wallet, publicKey, connecting, disconnect } = useWallet();
  const { setVisible } = useWalletModal();

  if (publicKey && wallet) {
    const short = `${publicKey.toBase58().slice(0, 4)}…${publicKey.toBase58().slice(-4)}`;
    return (
      <div className="flex items-center gap-2">
        <span className="num rounded-md border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-fg2)]">{short}</span>
        <button onClick={() => disconnect().catch(console.error)}
          className="rounded-md border border-[var(--color-line)] px-3 py-1.5 text-xs text-[var(--color-fg)] hover:bg-[var(--color-elev)]">
          Disconnect
        </button>
      </div>
    );
  }
  return (
    <button
      onClick={() => setVisible(true)}
      disabled={connecting}
      className="rounded-md bg-[var(--color-accent)] px-4 py-1.5 text-xs font-semibold text-[#08110c] hover:opacity-90 disabled:opacity-50"
    >
      {connecting ? "Connecting…" : "Connect Wallet"}
    </button>
  );
}
