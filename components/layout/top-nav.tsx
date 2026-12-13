"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DynamicConnectButton } from "@/components/dynamic-connect";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/assets", label: "Assets" },
  { href: "/simulator", label: "Simulator" },
  { href: "/payments", label: "Payments" },
  { href: "/activity", label: "Activity" },
];

export function TopNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-line)] bg-[var(--color-bg)]/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-6 px-4 py-3 sm:px-6">
        <Link href="/" className="num text-lg font-bold tracking-tight text-[var(--color-fg)]">VYNT</Link>
        <nav className="hidden items-center gap-1 sm:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className={`rounded-md px-3 py-1.5 text-sm ${pathname?.startsWith(l.href) ? "bg-[var(--color-elev)] text-[var(--color-fg)]" : "text-[var(--color-fg2)] hover:text-[var(--color-fg)]"}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2"><DynamicConnectButton /></div>
      </div>
      <nav className="flex gap-1 border-t border-[var(--color-line)] px-3 py-2 sm:hidden">
        {links.map((l) => (
          <Link key={l.href} href={l.href}
            className={`rounded-md px-2.5 py-1 text-xs ${pathname?.startsWith(l.href) ? "bg-[var(--color-elev)] text-[var(--color-fg)]" : "text-[var(--color-fg2)]"}`}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
