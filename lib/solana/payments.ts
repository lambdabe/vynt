import { Connection, PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddress, getAccount } from "@solana/spl-token";

export function usdcMint(network: string): string {
  return process.env.NEXT_PUBLIC_USDC_MINT ??
    (network === "devnet"
      ? "4zMMC9rZ5k3UMGwvz1bBFbEfcJLhM1SbFXSA2jBncXjb"
      : "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
}

/** Returns raw USDC balance (base units) for owner, 0 when no ATA. */
export async function fetchUsdcBalance(conn: Connection, owner: PublicKey, mint: PublicKey): Promise<bigint> {
  try {
    const ata = await getAssociatedTokenAddress(mint, owner);
    const acc = await getAccount(conn, ata);
    return acc.amount;
  } catch {
    return 0n;
  }
}

