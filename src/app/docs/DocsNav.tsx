"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const DOCS = [
  { href: "/docs", label: "Start here" },
  { href: "/docs/method", label: "Method and valuation" },
  { href: "/docs/payments", label: "Paying and receipts" },
  { href: "/docs/charities", label: "For charities" },
  { href: "/docs/developers", label: "Developers and API" },
];

export default function DocsNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto text-sm md:flex-col md:gap-0.5">
      {DOCS.map((d) => (
        <Link key={d.href} href={d.href}
          className={`shrink-0 rounded-lg px-3 py-2 ${path === d.href ? "bg-ink text-paper" : "text-ink-2 hover:bg-ink/5 hover:text-ink"}`}>
          {d.label}
        </Link>
      ))}
    </nav>
  );
}
