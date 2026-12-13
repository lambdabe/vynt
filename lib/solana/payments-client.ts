export function usdcMintFor(network: "devnet" | "mainnet-beta"): string {
  if (process.env.NEXT_PUBLIC_USDC_MINT) return process.env.NEXT_PUBLIC_USDC_MINT;
  return network === "devnet"
    ? "4zMMC9rZ5k3UMGwvz1bBFbEfcJLhM1SbFXSA2jBncXjb" // devnet USDC faucet mint
    : "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
}
