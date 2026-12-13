import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isValidSolanaAddress, fetchWalletBalances } from "@/lib/solana/balances";
import { buildPortfolio } from "@/lib/portfolio/build";

const querySchema = z.object({ address: z.string().min(32).max(50) });

export async function GET(req: NextRequest) {
  const address = new URL(req.url).searchParams.get("address") ?? "";
  const parsed = querySchema.safeParse({ address });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid wallet address." }, { status: 400 });
  }
  if (!isValidSolanaAddress(address)) {
    return NextResponse.json({ error: "Not a valid Solana public key." }, { status: 400 });
  }
  const rpcUrl = process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com";
  try {
    const balances = await fetchWalletBalances(address, rpcUrl);
    const portfolio = await buildPortfolio(balances.tokens, balances.sol);
    return NextResponse.json({ address, network: process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? "devnet", solNative: { quantity: String(Number(balances.sol) / 1e9), priceUsd: portfolio.assets.find(a => a.mint === "So11111111111111111111111111111111111111112")?.priceUsd ?? null, valueUsd: portfolio.assets.find(a => a.mint === "So11111111111111111111111111111111111111112")?.valueUsd ?? null }, ...portfolio });
  } catch (e) {
    const msg = e instanceof Error && e.message.includes("401") ? "Market data credentials rejected." : "Unable to load portfolio data. Please retry.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
