import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import Decimal from "decimal.js";
import { simulateSpend } from "@/lib/finance/engine";

const schema = z.object({
  expenseUsd: z.number().positive().max(1_000_000),
  availableUsdc: z.number().nonnegative(),
  portfolioValueUsd: z.number().nonnegative(),
  estimatedExitUsd: z.number().nullable().optional(),
  budget: z.number().nonnegative().nullable().optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid simulation input." }, { status: 400 });
  const d = parsed.data;
  const out = simulateSpend({
    expenseUsd: new Decimal(d.expenseUsd),
    availableUsdc: new Decimal(d.availableUsdc),
    portfolioValueUsd: new Decimal(d.portfolioValueUsd),
    estimatedExitUsd: d.estimatedExitUsd != null ? new Decimal(d.estimatedExitUsd) : null,
    budget: d.budget != null ? new Decimal(d.budget) : null,
  });
  return NextResponse.json(out);
}
