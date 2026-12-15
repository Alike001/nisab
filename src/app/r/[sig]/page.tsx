import { Suspense } from "react";
import type { Metadata } from "next";
import { readReceipt } from "@/lib/receipt";
import { hijri } from "@/lib/zakat";

export const metadata: Metadata = { title: "Zakat receipt · Nisab", description: "A zakat payment recorded on Solana." };

const short = (s: string | null) => (s ? `${s.slice(0, 6)}…${s.slice(-6)}` : "?");

async function Receipt({ params, searchParams }: PageProps<"/r/[sig]">) {
  const { sig } = await params;
  const sp = await searchParams;
  const net = sp.net === "mainnet" ? "mainnet" : "devnet";
  let r = null;
  try { r = await readReceipt(sig, net); } catch { r = null; }
  const explorer = `https://explorer.solana.com/tx/${sig}${net === "devnet" ? "?cluster=devnet" : ""}`;
  if (!r) {
    return <p className="text-center text-ink-2">Transaction not found on {net} yet. It can take a few seconds. <a className="underline" href="">Refresh</a></p>;
  }
  const isZakat = (r.memo ?? "").includes("Nisab zakat");
  const when = r.time ? new Date(r.time * 1000) : null;
  return (
    <div className="mx-auto w-full max-w-xl rounded-[28px] border border-ink bg-[#fbf8f1] p-8 shadow-[8px_8px_0_var(--ink)]">
      <div className="flex items-center justify-between">
        <span className="font-serif text-2xl font-semibold">Nisab</span>
        <span className={`chip ${r.ok && isZakat ? "text-green" : "text-rust"}`}>{r.ok ? (isZakat ? "Verified on Solana" : "Not a Nisab payment") : "Failed"}</span>
      </div>
      <p className="mt-8 text-xs uppercase tracking-[.2em] text-ink-2">Zakat receipt</p>
      <p className="num mt-2 text-5xl font-semibold text-green">{r.amount?.toLocaleString(undefined, { maximumFractionDigits: r.asset === "SOL" ? 4 : 2 })} {r.asset}</p>
      {r.memo && <p className="mt-3 font-serif text-lg italic">“{r.memo}”</p>}
      <dl className="mt-8 grid grid-cols-[110px_1fr] gap-y-3 border-t border-rule pt-6 text-sm">
        <dt className="text-ink-2">From</dt><dd className="num">{short(r.from)}</dd>
        <dt className="text-ink-2">To</dt><dd className="num">{short(r.to)}</dd>
        <dt className="text-ink-2">Date</dt><dd>{when ? `${when.toUTCString().slice(0, 16)} · ${hijri(when)}` : "?"}</dd>
        <dt className="text-ink-2">Network</dt><dd>Solana {net}{net === "devnet" ? " (test mode)" : ""}</dd>
        <dt className="text-ink-2">Signature</dt><dd className="num break-all text-xs">{sig}</dd>
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href={explorer} target="_blank" rel="noreferrer" className="ink-btn rounded-full px-5 py-2.5 text-sm">View on Solana Explorer</a>
        <a href="/" className="ghost-btn rounded-full px-5 py-2.5 text-sm">Weigh another wallet</a>
      </div>
      <p className="mt-6 text-xs text-ink-2">Anyone can check this receipt: it is read live from the blockchain, not from our database. It shows the payment, never the payer&apos;s balance.</p>
    </div>
  );
}

export default function Page(props: PageProps<"/r/[sig]">) {
  return (
    <main className="relative z-10 flex min-h-screen items-center justify-center px-5 py-16">
      <Suspense fallback={<p className="font-serif text-2xl">Reading Solana…</p>}>
        <Receipt {...props} />
      </Suspense>
    </main>
  );
}
