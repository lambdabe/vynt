export type Provenance = {
  source: string;
  fetchedAt: string;
  observedAt?: string;
  isStale: boolean;
  methodology?: string;
};

export type ExitStatus = "ESTIMATED" | "UNAVAILABLE" | "STALE";

export type PoolRef = {
  address: string;
  name: string;
  reserveUsd: number;
  tokenIsBase: boolean;
  baseTokenId?: string;
  quoteTokenId?: string;
  priceUsd?: number | null;
  volumeUsd24h?: number;
};

export type AssetView = {
  mint: string;
  symbol: string;
  name: string;
  quantity: string; // decimal string
  decimals: number;
  priceUsd: number | null;
  valueUsd: number | null;
  priceChange24h: number | null;
  supported: boolean;
  pools: PoolRef[];
  liquidityClass: "HEALTHY" | "MODERATE" | "THIN" | "INSUFFICIENT_DATA";
  exit: {
    status: ExitStatus;
    valueUsd: number | null;
    methodology?: string;
  };
  provenance: Provenance | null;
};

export type PortfolioResponse = {
  address: string;
  network: string;
  solNative: { quantity: string; priceUsd: number | null; valueUsd: number | null };
  assets: AssetView[];
  portfolioValueUsd: number | null;
  estimatedExitValueUsd: number | null;
  unsupportedCount: number;
  fetchedAt: string;
  totals?: unknown;
  warnings: string[];
};

export type CGOnchainTokenInfo = {
  id: string;
  attributes: {
    address: string;
    name: string;
    symbol: string;
    decimals: number;
    price_usd?: string;
    price_change_24h?: string;
    total_reserve_in_usd?: string;
    coingecko_coin_id?: string;
    image_url?: string;
  };
};

export type CGPool = {
  id: string;
  attributes: {
    name: string;
    address: string;
    reserve_in_usd: string;
    base_token_price_usd?: string;
    quote_token_price_usd?: string;
    volume_usd_24h?: string;
    base_token_id: string;
    quote_token_id: string;
  };
};
