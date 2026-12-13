import { Connection, PublicKey } from "@solana/web3.js";

export type WalletBalances = {
  owner: string;
  sol: string; // raw lamports (base units)
  tokens: { mint: string; amount: string; decimals: number }[];
  rpcUrl: string;
};

/** Discover native SOL + SPL token balances (deduped, zero-balance filtered). */
export async function fetchWalletBalances(
  address: string,
  rpcUrl: string,
): Promise<WalletBalances> {
  const conn = new Connection(rpcUrl, "confirmed");
  const owner = new PublicKey(address);

  const lamports = await conn.getBalance(owner);
  const sol = lamports.toString();

  // Dual-program token accounts (token + token-2022)
  const [tokenAccounts, token22Accounts] = await Promise.all([
    conn.getParsedTokenAccountsByOwner(owner, { programId: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA") }),
    conn.getParsedTokenAccountsByOwner(owner, { programId: new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb") }).catch(() => ({ value: [] })),
  ]);

  const byMint = new Map<string, { amount: bigint; decimals: number }>();
  for (const acc of [...tokenAccounts.value, ...token22Accounts.value]) {
    const parsed = acc.account.data?.parsed;
    if (parsed?.info?.mint == null) continue;
    const mint: string = parsed.info.mint;
    const amt = parsed.info.tokenAmount;
    const amount = BigInt(amt.amount);
    if (amount === 0n) continue;
    const prev = byMint.get(mint);
    if (prev) prev.amount += amount;
    else byMint.set(mint, { amount, decimals: amt.decimals });
  }

  return {
    owner: address,
    sol,
    tokens: Array.from(byMint.entries()).map(([mint, v]) => ({
      mint,
      amount: v.amount.toString(),
      decimals: v.decimals,
    })),
    rpcUrl,
  };
}

export function isValidSolanaAddress(addr: string): boolean {
  try {
    new PublicKey(addr);
    return true;
  } catch {
    return false;
  }
}
