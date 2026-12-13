
const fs = require("fs");
const { Connection, Keypair } = require("@solana/web3.js");
const { createMint, mintTo, getOrCreateAssociatedTokenAccount } = require("@solana/spl-token");
(async () => {
  const conn = new Connection("https://api.devnet.solana.com", "confirmed");
  const payer = Keypair.fromSecretKey(new Uint8Array(JSON.parse(fs.readFileSync("/root/vynt-devnet-wallet.json").toString()).secretKey));
  const mint = await createMint(conn, payer, payer.publicKey, null, 6);
  const ata = await getOrCreateAssociatedTokenAccount(conn, payer, mint, payer.publicKey);
  await mintTo(conn, payer, mint, ata.address, payer, 1_000_000_000); // 1000 tokens
  console.log("MINT=" + mint.toBase58());
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
