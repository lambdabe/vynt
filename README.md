# VYNT — Your crypto. Your real-world value.

VYNT is a Solana wallet companion that separates three things most wallets blur together:

1. **Portfolio Value** — a market valuation of your holdings (CoinGecko data).
2. **Estimated Exit Value** — what a liquidity-aware simulation says you could actually realize.
3. **Spending Budget** — a user-configured allocation for everyday expenses.

These values are never presented as interchangeable, and the app never pretends a displayed balance is spendable cash.

## Problem & solution

Wallet UIs show `price × quantity`. For long-tail tokens, thin pools, wide spreads and shallow reserves mean that number can wildly overstate realizable value. VYNT reads your actual token accounts, resolves each mint against CoinGecko's onchain data, and simulates selling your position through real DEX pool reserves — then tells you, in plain language, what you could convert and spend.

## Architecture

- **Next.js 15 App Router** (TypeScript strict, Tailwind v4)
- **Solana wallet adapter** (Phantom, Solflare) + `@solana/web3.js` v1
- **CoinGecko Pro API** — server-side only, cached, with retry/backoff/429 handling
- **Deterministic financial engine** (`lib/finance/engine.ts`, decimal.js) — unit tested with vitest
- Route handlers: `/api/portfolio`, `/api/simulation`, `/api/transactions` (Zod-validated)

## How CoinGecko is used

Verified live endpoints (Pro plan, server-side only):

| Data | Endpoint |
|---|---|
| Token identity + price | `GET /onchain/networks/solana/tokens/multi/{addresses}` |
| Token detail | `GET /onchain/networks/solana/tokens/{address}` |
| Liquidity pools | `GET /onchain/networks/solana/pools?token={address}` |

Data quirks handled (verified against the live API): `base_token_id` can be `null` on pools (token side resolved by price matching), sort options are restricted (pools sorted client-side by reserve), unknown mints render "Market data unavailable" instead of a fake price. CoinGecko attribution is shown wherever market data appears.

## How Solana is used

- Wallet connect/disconnect via Wallet Standard (Phantom, Solflare).
- Portfolio discovery: native SOL (plus wrapped-SOL merged) and SPL/Token-2022 token accounts, deduped, decimals honored.
- Payments: review-then-sign direct token transfers on Devnet. Success is displayed **only after on-chain confirmation** (`getSignatureStatuses` with `getTransaction` fallback); failures and unknowns get explicit states.
- Activity: real on-chain signatures for the connected wallet — nothing fabricated.

## Data methodology (financial integrity)

- **Portfolio Value** = Σ quantity × CoinGecko reference price (unsupported assets excluded and counted, never priced at zero).
- **Liquidity classification**: HEALTHY (deepest pool ≥ $500k and position ≤ 0.5% of reserves), MODERATE (≥ $50k and ≤ 5%), THIN otherwise, INSUFFICIENT_DATA when pools are missing.
- **Estimated Exit Value**: sequential constant-product fills through pools deepest-first (position USD against half-pool reserve depth), pools under $1,000 treated as unusable dust, 0.25% indicative fee per pool. Oversized positions sell only the sellable portion and say so. States: ESTIMATED / UNAVAILABLE — never invented.
- **Spending simulator**: deterministic (USDC shortfall, remaining portfolio/exit/budget), labeled "SIMULATION — no transaction executed", never signs anything.
- All arithmetic is decimal-safe (decimal.js); raw token amounts use base units (BigInt).

## Local development

```bash
cp .env.example .env.local   # add your CoinGecko Pro key
npm install
npm run dev
```

Environment variables (see `.env.example`):

- `COINGECKO_API_KEY` (server-only, never `NEXT_PUBLIC_`)
- `SOLANA_RPC_URL`, `NEXT_PUBLIC_SOLANA_NETWORK` (devnet)
- `NEXT_PUBLIC_USDC_MINT` — Devnet uses a locally minted surrogate USDC (`3mrzJYRAqk4uVQ8nKEUusJL31zjmDkfPe1rD7PytihCa`, held by the demo wallet) because Circle's devnet USDC has no public faucet. On mainnet-beta the real USDC mint is used automatically. Transfers are real on-chain transactions either way.

## Testing

```bash
npx vitest run      # 17 unit tests: liquidity classification, exit simulation, spending math, address validation
npx tsc --noEmit    # typecheck
npm run build       # production build
```

Devnet payment flow was verified end-to-end on-chain: mint → transfer → on-chain confirmation (signature `2dWSJZZF22r1iFTZvBJTYuBYcFcphpDePWKn7Hyko2cocySqtvZwJeaFEWnzFLqi1Nk561YEwWS1CJyCSxTtqcTC`).

## Security

- CoinGecko key never leaves the server; strict env separation; no secrets logged.
- Zod validation on every route input; Solana public-key validation before RPC calls.
- No private keys/seed phrases ever requested or stored; wallet only signs transactions fully shown to the user first.
- No blind approvals: the payment review screen lists exact amount, recipient, network, and mint.

## Screens

`/` landing · `/dashboard` (position + budget) · `/assets` + `/assets/[mint]` (pool-level detail) · `/simulator` · `/payments` · `/activity`

## Known limitations

- Market-data network is Solana mainnet; balances follow the configured RPC network (devnet by default). Set `NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta` + a mainnet RPC for real holdings with mainnet prices.
- Exit simulation uses balanced-pool (half-reserve) depth — an approximation, not a router quote; no swap is executed.
- No automatic token conversion in the payment flow (direct transfers only for the MVP).

## Data attribution

Market data by [CoinGecko](https://www.coingecko.com) (CoinGecko API — https://www.coingecko.com/en/api).
