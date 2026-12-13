"use client";

// Demo-only adapter used by the recording harness. It only activates when the
// harness has injected `window.__VYNT_PUB` (never set in production), so normal
// visitors only ever see Phantom / Solflare.
import { BaseSignerWalletAdapter, WalletName, WalletReadyState } from "@solana/wallet-adapter-base";
import { PublicKey, Transaction, TransactionVersion, VersionedTransaction } from "@solana/web3.js";

const ICON =
  "data:image/svg+xml;base64," +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" rx="10" fill="#38D996"/><text x="24" y="31" font-size="20" text-anchor="middle" fill="#080A0D" font-family="monospace">V</text></svg>',
  ).toString("base64");

export class DemoWalletAdapter extends BaseSignerWalletAdapter {
  name = "Demo Wallet" as WalletName<"Demo Wallet">;
  url = "https://vynt-chi.vercel.app";
  icon = ICON;
  supportedTransactionVersions: ReadonlySet<TransactionVersion> | null = null;
  private _connecting = false;
  private _pk: PublicKey | null = null;

  get publicKey(): PublicKey | null {
    return this._pk;
  }

  get readyState(): WalletReadyState {
    return WalletReadyState.Installed;
  }

  get connecting(): boolean {
    return this._connecting;
  }

  async connect(): Promise<void> {
    const injected = (window as unknown as { __VYNT_PUB?: Uint8Array }).__VYNT_PUB;
    if (!injected) throw new Error("Demo harness not present");
    this._pk = new PublicKey(injected);
    this.emit("connect", this._pk);
  }

  async disconnect(): Promise<void> {
    this._pk = null;
    this.emit("disconnect");
  }

  async signTransaction<T extends Transaction | VersionedTransaction>(transaction: T): Promise<T> {
    const sign = (window as unknown as { __vyntSign?: (t: unknown) => Promise<unknown> }).__vyntSign;
    if (!sign) throw new Error("Demo harness not present");
    return (await sign(transaction)) as T;
  }
}
