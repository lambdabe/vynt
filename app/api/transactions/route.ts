import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { Connection } from "@solana/web3.js";

const schema = z.object({
  signature: z.string().min(32).max(100),
  network: z.enum(["devnet", "mainnet-beta"]).default("devnet"),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid signature or network." }, { status: 400 });
  const rpcUrl = process.env.SOLANA_RPC_URL ?? (parsed.data.network === "devnet" ? "https://api.devnet.solana.com" : "https://api.mainnet-beta.solana.com");
  try {
    const conn = new Connection(rpcUrl, "confirmed");
    const statuses = await conn.getSignatureStatuses([parsed.data.signature]);
    const st = statuses.value[0];
    if (!st) {
      // Status cache may have purged an older tx — fall back to full lookup
      const tx = await conn.getTransaction(parsed.data.signature, { commitment: "confirmed" });
      if (tx && !tx.meta?.err) return NextResponse.json({ status: "SUCCESS", confirmationStatus: "finalized", slot: tx.slot });
      if (tx?.meta?.err) return NextResponse.json({ status: "FAILED" });
      return NextResponse.json({ status: "UNKNOWN", message: "Transaction not found. Check the address and network." });
    }
    if (st.err) return NextResponse.json({ status: "FAILED", err: st.err });
    if (st.confirmationStatus === "finalized" || st.confirmationStatus === "confirmed") {
      return NextResponse.json({ status: "SUCCESS", confirmationStatus: st.confirmationStatus, slot: st.slot });
    }
    return NextResponse.json({ status: "PENDING", confirmationStatus: st.confirmationStatus });
  } catch {
    return NextResponse.json({ error: "RPC verification failed." }, { status: 502 });
  }
}
