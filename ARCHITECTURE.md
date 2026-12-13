# VYNT — Architecture

```
Next.js 15 App Router (TS strict, Tailwind v4)
├── app/
│   ├── page.tsx                 Landing
│   ├── dashboard/               Portfolio position
│   ├── assets/                  Asset list + [mint]/ detail
│   ├── simulator/               Spending simulation
│   ├── payments/                Devnet USDC payments
│   ├── activity/                On-chain verified activity
│   └── api/                     Route handlers (server-only secrets)
│       ├── portfolio/           {address} → assets + provenance
│       ├── market/[mint]/       price, pools, OHLCV
│       ├── simulation/          deterministic spend simulation
│       └── transactions/        verify signature on-chain
├── lib/
│   ├── coingecko/               client.ts (retry/backoff/429/cache), tokens, pools, prices, types
│   ├── solana/                  balances.ts (SPL discovery), payments.ts
│   ├── finance/                 portfolio.ts, liquidity.ts, exit.ts, simulator.ts  ← deterministic
│   └── cache/                   TTL in-memory cache
├── components/                  wallet provider, ui primitives, cards
└── tests/                       vitest unit tests for finance engine
```

## Data flow
Wallet address → server route → web3 RPC (token accounts) → CoinGecko Pro (token info, prices, pools) → finance engine (decimal.js, deterministic) → UI with provenance (source, fetchedAt, isStale).

## Security
- CG key server-only, never `NEXT_PUBLIC_`, never logged.
- Zod validation on every route input.
- Simulation never signs anything; payments sign only a pre-viewed USDC transfer.
- Success states only after on-chain confirmation (devnet commitment confirmed).

## Exit-value methodology
For each token with pools: take top pools by liquidity; simulate selling the full wallet position through each pool's constant-product curve using current reserve levels; best-of-pools result minus 0.25% indicative fee ⇒ Estimated Exit Value, classified:
- ESTIMATED — pools with sufficient reserves found
- UNAVAILABLE — no reliable pool data
- STALE — pool data older than 10 min
Portfolio Value is always displayed separately. Total pool TVL is never treated as executable liquidity.
