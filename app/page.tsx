import Link from "next/link";

const sections = [
  { h: "The problem with displayed balances", p: "Wallet apps show token price × quantity. But thin liquidity, wide spreads and shallow pools mean displayed value can overstate what you can actually convert." },
  { h: "Portfolio Value vs Estimated Exit Value", p: "VYNT keeps them separate. Portfolio Value is a market valuation of your holdings. Estimated Exit Value is what simulation across real DEX pool reserves says you could realize — always labeled, never interchangeable." },
  { h: "Liquidity intelligence", p: "Every asset is classified Healthy, Moderate, Thin or Insufficient Data, based on position size relative to actual pool reserves — not on price alone." },
  { h: "Spending simulator", p: "Enter an everyday expense and see the deterministic impact on your portfolio, your stablecoin balance and your budget before you commit anything." },
  { h: "Solana-powered payments", p: "Send USDC to any Solana address, review exactly what you sign, and verify the transaction on-chain before VYNT shows success." },
];

export default function Landing() {
  return (
    <div>
      <section className="py-16 text-center sm:py-24">
        <h1 className="num text-5xl font-bold tracking-tight sm:text-6xl">VYNT</h1>
        <p className="mt-3 text-lg text-[var(--color-accent)]">Your crypto. Your real-world value.</p>
        <p className="mx-auto mt-4 max-w-xl text-sm text-[var(--color-fg2)]">
          Understand what your wallet is actually worth, what you can convert, and what you can spend.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href="/dashboard" className="rounded-lg bg-[var(--color-accent)] px-6 py-3 text-sm font-semibold text-[#08110c] hover:opacity-90">Connect Wallet</Link>
          <Link href="/dashboard" className="rounded-lg border border-[var(--color-line)] px-6 py-3 text-sm text-[var(--color-fg2)] hover:text-[var(--color-fg)]">Explore How It Works</Link>
        </div>
      </section>
      <section className="space-y-4 pb-10">
        {sections.map((s) => (
          <div key={s.h} className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5">
            <h3 className="font-medium">{s.h}</h3>
            <p className="mt-2 text-sm text-[var(--color-fg2)]">{s.p}</p>
          </div>
        ))}
        <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5 text-xs text-[var(--color-fg3)]">
          VYNT makes no financial performance claims. Market data by <a className="text-[var(--color-fg2)] underline" href="https://www.coingecko.com" target="_blank" rel="noreferrer">CoinGecko</a>. Simulations are estimates — no transaction is executed from the simulator.
        </div>
      </section>
    </div>
  );
}
