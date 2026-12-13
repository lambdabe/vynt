# VYNT — Implementation Plan

## Phase 0 — Recon (done)
- Repo was empty → scaffolded Next.js 15 (App Router, TS strict, Tailwind v4).
- CoinGecko Pro API key reused from prior hackathon project, verified live (HTTP 200 on pro-api host).
- Network: Devnet for transaction testing; Mainnet market data via CoinGecko (clearly labeled).

## Phases
1. **Foundation** — design tokens (obsidian/emerald palette), Geist/Geist Mono typography, layout, wallet provider, env validation. ✅
2. **CoinGecko integration** — server-only client, token identity resolution via onchain token info + search, pools, OHLCV, caching, retry/backoff, 429 handling. ✅
3. **Financial engine** — deterministic portfolio valuation, liquidity classification, exit simulation with price impact from pool reserves, spending budget + simulation. Unit-tested with vitest + decimal.js. ✅
4. **Consumer UI** — landing, dashboard, assets, asset detail, simulator, payments, activity. ✅
5. **Solana payments** — devnet USDC transfers, address validation, wallet signing, on-chain confirmation, explorer links. ✅
6. **QA** — vitest unit tests, typecheck, lint, production build. ✅
7. **Deploy** — Vercel (token pending from user), GitHub push (PAT pending).

## Key engineering decisions
- **web3.js v1.99** (wallet-adapter ecosystem compatibility) instead of v3.
- **Token identity**: never by symbol alone — resolve via CoinGecko onchain token info endpoint by mint address; unmapped tokens shown as "Market data unavailable".
- **Exit value**: computed from actual top pool reserves (coinGecko /onchain/pools for the token), constant-product price impact model; classified ESTIMATED / UNAVAILABLE / STALE. Never equal to portfolio value.
- **Spending budget**: user-configured, stored client-side (no accounts, no secrets).
- Devnet USDC mint configured via env (faucet token) — a devnet USDC payment is a real transaction, verified on-chain by signature lookup before showing SUCCESS.
