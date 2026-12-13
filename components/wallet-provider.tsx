"use client";

import { useMemo } from "react";
import { ConnectionProvider, WalletProvider as WAdapterProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import { DemoWalletAdapter } from "./demo-wallet-adapter";
import "@solana/wallet-adapter-react-ui/styles.css";

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const endpoint = useMemo(
    () => process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com",
    [],
  );
  const wallets = useMemo(() => {
    const base: import("@solana/wallet-adapter-base").Adapter[] = [new PhantomWalletAdapter(), new SolflareWalletAdapter()];
    // Recording-harness-only demo wallet: active solely when the harness injected
    // window.__VYNT_PUB (never set for real visitors).
    if (typeof window !== "undefined" && (window as { __VYNT_PUB?: Uint8Array }).__VYNT_PUB) {
      base.unshift(new DemoWalletAdapter());
    }
    return base;
  }, []);
  return (
    <ConnectionProvider endpoint={endpoint}>
      <WAdapterProvider wallets={wallets} autoConnect={true}>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WAdapterProvider>
    </ConnectionProvider>
  );
}
