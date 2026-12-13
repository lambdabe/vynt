"use client";

import { useQuery } from "@tanstack/react-query";
import type { PortfolioResponse } from "@/lib/coingecko/types";

async function fetchPortfolio(address: string): Promise<PortfolioResponse> {
  const res = await fetch(`/api/portfolio?address=${address}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? "Unable to load portfolio.");
  }
  return res.json();
}

export function usePortfolio(address: string | null) {
  return useQuery({
    queryKey: ["portfolio", address],
    queryFn: () => fetchPortfolio(address!),
    enabled: !!address,
    staleTime: 30_000,
    retry: 1,
  });
}
