import { describe, it, expect } from "vitest";
import { isValidSolanaAddress } from "@/lib/solana/balances";

describe("isValidSolanaAddress", () => {
  it("accepts valid base58 pubkey", () => {
    expect(isValidSolanaAddress("So11111111111111111111111111111111111111112")).toBe(true);
  });
  it("rejects garbage", () => {
    expect(isValidSolanaAddress("not-a-real-address!!")).toBe(false);
    expect(isValidSolanaAddress("")).toBe(false);
  });
});
