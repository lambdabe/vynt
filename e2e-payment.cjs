
const fs = require("fs");
const { Connection, Keypair, PublicKey, Transaction } = require("@solana/web3.js");
const { getAssociatedTokenAddressSync, createTransferInstruction, createAssociatedTokenAccountInstruction, getAccount } = require("@solana/spl-token");
(async () => {
  const conn = new Connection("https://api.devnet.solana.com", "confirmed");
  const from = Keypair.fromSecretKey(new Uint8Array(JSON.parse(fs.readFileSync("/root/vynt-devnet-wallet.json").toString()).secretKey));
  const to = Keypair.generate(); // test recipient
  const mintPk = new PublicKey("3mrzJYRAqk4uVQ8nKEUusJL31zjmDkfPe1rD7PytihCa");
  const fromAta = getAssociatedTokenAddressSync(mintPk, from.publicKey);
  const acc = await getAccount(conn, fromAta);
  const baseUnits = BigInt(2_500_000); // 2.5 tokens
  if (acc.amount < baseUnits) { console.log("INSUFFICIENT", acc.amount); process.exit(1); }
  const toAta = getAssociatedTokenAddressSync(mintPk, to.publicKey);
  const txb = new Transaction();
  if (!(await conn.getAccountInfo(toAta))) txb.add(createAssociatedTokenAccountInstruction(from.publicKey, toAta, to.publicKey, mintPk));
  txb.add(createTransferInstruction(fromAta, toAta, from.publicKey, baseUnits));
  txb.feePayer = from.publicKey;
  const sig = await conn.sendTransaction(txb, [from]);
  const conf = await conn.confirmTransaction(sig, "confirmed");
  console.log("SIG", sig, conf.value.err ? "FAILED" : "SUCCESS");
})().catch(e => console.error("ERR", e.message));
