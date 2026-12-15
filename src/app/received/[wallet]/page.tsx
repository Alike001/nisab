import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicKey } from "@solana/web3.js";
import SiteHeader from "@/components/SiteHeader";
import Attribution from "@/components/Attribution";
import GiftsTable from "@/components/GiftsTable";
import { zakatReceived } from "@/lib/received";
import { hijriYear } from "@/lib/zakat";

export const metadata: Metadata = { title: "Zakat received · Nisab", description: "Zakat paid to this wallet through Nisab, read live from Solana." };

const short = (s: string | null) => (s ? `${s.slice(0, 4)}…${s.slice(-4)}` : "?");
const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

async function Gifts({ params, searchParams }: PageProps<"/received/[wallet]">) {
  const { wallet } = await params;
  const sp = await searchParams;
  const net = sp.net === "devnet" ? "devnet" : "mainnet";
  const name = typeof sp.name === "string" ? sp.name.slice(0, 60) : "";
  try {
    new PublicKey(wallet);
  } catch {
    return <p className="rounded-2xl border border-rust/40 p-5 text-rust">That isn&apos;t a valid Solana wallet.</p>;
  }
  let gifts: Awaited<ReturnType<typeof zakatReceived>> = [];
  let error = "";
  try {
    gifts = await zakatReceived(wallet, net);
  } catch (e) {
    error = e instanceof Error ? e.message : "Couldn't read Solana";
  }
  const year = hijriYear();
  const thisYear = gifts.filter((g) => g.year === year);
  const total = (list: typeof gifts) => list.reduce((s, g) => s + (g.usd ?? 0), 0);
  const q = (n: string) => `?net=${n}${name ? `&name=${encodeURIComponent(name)}` : ""}`;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[.2em] text-gold">Zakat received</p>
          <h1 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">{name || short(wallet)}</h1>
          <p className="num mt-1 break-all text-xs text-ink-2">{wallet}</p>
        </div>
        <div role="radiogroup" aria-label="Network" className="flex rounded-full border border-ink/25 bg-white/50 p-0.5 text-xs">
          {(["mainnet", "devnet"] as const).map((n) => (
            <a key={n} role="radio" aria-checked={net === n} href={q(n)}
              className={`rounded-full px-3 py-1.5 ${net === n ? (n === "mainnet" ? "bg-ink text-paper" : "bg-gold text-ink") : "text-ink-2"}`}>
              {n === "mainnet" ? "Real · USDC" : "Test · devnet"}
            </a>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink bg-[#fbf8f1] p-4">
          <p className="text-xs uppercase tracking-wider text-ink-2">This year · {year} AH</p>
          <p className="num mt-1 text-2xl font-semibold text-green">{usd(total(thisYear))}</p>
        </div>
        <div className="rounded-2xl border border-rule bg-white/50 p-4">
          <p className="text-xs uppercase tracking-wider text-ink-2">Gifts this year</p>
          <p className="num mt-1 text-2xl font-semibold">{thisYear.length}</p>
        </div>
        <div className="col-span-2 rounded-2xl border border-rule bg-white/50 p-4 sm:col-span-1">
          <p className="text-xs uppercase tracking-wider text-ink-2">All shown</p>
          <p className="num mt-1 text-2xl font-semibold">{usd(total(gifts))} <span className="text-sm font-normal text-ink-2">· {gifts.length}</span></p>
        </div>
      </div>

      {error ? (
        <p className="mt-6 rounded-2xl border border-rust/40 p-5 text-sm text-rust">Couldn&apos;t read Solana right now: {error}</p>
      ) : gifts.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-rule bg-white/50 p-8 text-center">
          <p className="font-serif text-2xl">No zakat through Nisab yet</p>
          <p className="mt-2 text-sm text-ink-2">
            Gifts appear here a few seconds after they land. {net === "mainnet" ? "Testing? Switch to Test · devnet above." : "Paying from a test link? Make sure it was a Test link."}
          </p>
        </div>
      ) : (
        <GiftsTable net={net} name={name} gifts={gifts.map((g) => ({ sig: g.sig, time: g.time, usd: g.usd, amount: g.amount, asset: g.asset, from: g.from, memo: g.memo }))} />
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-ink-2">
        <a href="" className="ghost-btn rounded-full px-4 py-2 text-sm text-ink">Refresh</a>
        <span>Read live from Solana, not from a database. Lists the latest 120 payments to this wallet that carry the Nisab zakat memo. Amounts are in US dollars at the time of giving. Bookmark this page, or find it again any time from <a href="/give" className="underline">For charities</a>.</span>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/received/[wallet]">) {
  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-5 py-8 md:py-12">
        <Suspense fallback={<p className="py-20 text-center font-serif text-2xl">Reading Solana…</p>}>
          <Gifts {...props} />
        </Suspense>
      </main>
      <Attribution />
    </div>
  );
}
