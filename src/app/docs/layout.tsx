import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import Attribution from "@/components/Attribution";
import DocsNav from "./DocsNav";

export const metadata: Metadata = { title: "Docs · Nisab", description: "How Nisab values a Solana wallet for zakat, pays charities, and uses the CoinGecko API." };

export default function DocsLayout({ children }: LayoutProps<"/docs">) {
  return (
    <div className="relative z-10 flex min-h-screen flex-col overflow-x-clip">
      <SiteHeader />
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-5 py-10 md:grid-cols-[220px_minmax(0,1fr)] md:py-14">
        <aside className="min-w-0 md:sticky md:top-24 md:self-start">
          <p className="mb-3 hidden px-3 text-xs uppercase tracking-[.2em] text-gold md:block">Guide</p>
          <DocsNav />
          <div className="mt-6 hidden rounded-xl border border-rule p-4 text-sm md:block">
            <p className="font-medium">Try it as you read</p>
            <Link href="/app?wallet=example" className="mt-2 inline-block text-ink-2 underline decoration-gold underline-offset-4">Open the example →</Link>
          </div>
        </aside>
        <article className="min-w-0 max-w-3xl pb-10">{children}</article>
      </div>
      <Attribution />
    </div>
  );
}
