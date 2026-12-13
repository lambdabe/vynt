export function Panel({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5 ${className}`}>
      {title && <h2 className="mb-3 text-sm font-medium text-[var(--color-fg2)]">{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub, tone = "default" }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: "default" | "accent" | "warn" }) {
  const color = tone === "accent" ? "text-[var(--color-accent)]" : tone === "warn" ? "text-[var(--color-warn)]" : "text-[var(--color-fg)]";
  return (
    <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
      <div className="text-xs text-[var(--color-fg3)]">{label}</div>
      <div className={`num mt-1 text-2xl font-semibold ${color}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-[var(--color-fg3)]">{sub}</div>}
    </div>
  );
}

export function Badge({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "good" | "warn" | "bad" }) {
  const map = {
    muted: "border-[var(--color-line)] text-[var(--color-fg2)]",
    good: "border-[var(--color-accent)]/40 text-[var(--color-accent)]",
    warn: "border-[var(--color-warn)]/40 text-[var(--color-warn)]",
    bad: "border-[var(--color-danger)]/40 text-[var(--color-danger)]",
  } as const;
  return <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] ${map[tone]}`}>{children}</span>;
}

export function fmtUsd(v: number | null | undefined): string {
  if (v == null) return "—";
  return v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

export function shortMint(m: string) { return `${m.slice(0, 4)}…${m.slice(-4)}`; }
