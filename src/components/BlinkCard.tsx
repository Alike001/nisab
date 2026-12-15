"use client";
import { useEffect, useState } from "react";
import { Connection, Transaction } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { RPC, type Net } from "@/lib/pay";
import { TestWalletButton, useIsTestWallet } from "./TestWallet";
import MobileWalletHint from "./MobileWalletHint";

type ActionLink = { type?: string; label: string; href: string; parameters?: { name: string; label?: string; type?: string; required?: boolean }[] };
type ActionMeta = { type: string; icon: string; title: string; description: string; label: string; links?: { actions: ActionLink[] }; message?: string };
type Check = { label: string; ok: boolean; detail: string };

const b64ToBytes = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));

/**
 * A Blink client for Nisab's own Solana Actions: it reads the action (GET), shows its buttons,
 * asks the action to build a transaction for the connected wallet (POST), then signs and sends it.
 * Only actions on this site are rendered, so the page can't be used to sign someone else's transaction.
 */
export default function BlinkCard({ action }: { action: string }) {
  const { publicKey, signTransaction } = useWallet();
  const isTestWallet = useIsTestWallet();
  const { setVisible } = useWalletModal();
  const [meta, setMeta] = useState<ActionMeta | null>(null);
  const [checks, setChecks] = useState<Check[]>([]);
  const [error, setError] = useState("");
  const [params, setParams] = useState<Record<string, string>>({});
  const [state, setState] = useState<{ kind: "idle" | "busy" | "done" | "error"; msg?: string; sig?: string }>({ kind: "idle" });

  let url: URL | null = null;
  try {
    url = new URL(action.replace(/^solana-action:/, ""), typeof window === "undefined" ? "http://localhost" : window.location.origin);
  } catch {
    url = null;
  }
  const sameSite = !!url && typeof window !== "undefined" && url.origin === window.location.origin && url.pathname.startsWith("/api/actions/");
  const net: Net = url?.searchParams.get("net") === "devnet" ? "devnet" : "mainnet";
  const href = url?.toString() ?? "";

  useEffect(() => {
    if (!href || !sameSite) return;
    let live = true;
    (async () => {
      try {
        const [res, rules] = await Promise.all([fetch(href), fetch("/actions.json").catch(() => null)]);
        const body = (await res.json()) as ActionMeta;
        if (!live) return;
        if (!res.ok) throw new Error(body.message || `The action answered ${res.status}`);
        setMeta(body);
        const ver = res.headers.get("x-action-version");
        const chain = res.headers.get("x-blockchain-ids");
        setChecks([
          { label: "actions.json", ok: !!rules?.ok, detail: rules?.ok ? "Found at the site root" : "Missing" },
          { label: "Action metadata", ok: body.type === "action" && !!body.title && !!body.icon, detail: `${body.links?.actions.length ?? 0} buttons` },
          { label: "Action version", ok: !!ver, detail: ver ? `X-Action-Version: ${ver}` : "Header missing" },
          { label: "Blockchain", ok: !!chain, detail: chain ? (chain.includes("EtWTRABZaYq6iMfeYKouRu166VU2xqa1") ? "Solana devnet" : "Solana mainnet") : "Header missing" },
          { label: "CORS", ok: res.headers.get("access-control-allow-origin") === "*" || res.type === "basic", detail: "Any Blink client can read it" },
        ]);
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      live = false;
    };
  }, [href, sameSite]);

  async function run(link: ActionLink) {
    if (!publicKey || !signTransaction) return setVisible(true);
    if (isTestWallet && net === "mainnet") return setState({ kind: "error", msg: "The Nisab test wallet only holds devnet SOL. Connect your own wallet to pay for real." });
    let target = link.href;
    for (const p of link.parameters ?? []) {
      const v = (params[p.name] ?? "").trim();
      if (p.required && !v) return setState({ kind: "error", msg: `Enter ${p.label ?? p.name} first.` });
      target = target.replace(`{${p.name}}`, encodeURIComponent(v));
    }
    setState({ kind: "busy", msg: link.label === "Pay my exact zakat" ? "Weighing your wallet…" : "Building the transaction…" });
    try {
      const res = await fetch(new URL(target, window.location.origin), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ account: publicKey.toBase58() }),
      });
      const body = (await res.json()) as { transaction?: string; message?: string };
      if (!res.ok || !body.transaction) return setState({ kind: "error", msg: body.message || "The action could not build a transaction." });
      setState({ kind: "busy", msg: body.message ? `${body.message} Waiting for your signature…` : "Waiting for your signature…" });
      const tx = Transaction.from(b64ToBytes(body.transaction));
      const signed = await signTransaction(tx);
      const conn = new Connection(RPC[net], "confirmed");
      const sig = await conn.sendRawTransaction(signed.serialize());
      setState({ kind: "busy", msg: "Sending to Solana…" });
      const bh = await conn.getLatestBlockhash();
      await conn.confirmTransaction({ signature: sig, blockhash: tx.recentBlockhash!, lastValidBlockHeight: bh.lastValidBlockHeight }, "confirmed");
      setState({ kind: "done", sig, msg: body.message });
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      setState({
        kind: "error",
        msg: /reject|cancel|declin/i.test(m)
          ? "The signature was cancelled in your wallet. Nothing was sent."
          : /insufficient|0x1\b|debit an account/i.test(m)
            ? net === "devnet" ? "Not enough devnet SOL. Get free test SOL at faucet.solana.com." : "Not enough USDC (or SOL for the fee) in this wallet."
            : /blockhash|network|fetch/i.test(m)
              ? `Couldn't reach Solana ${net}. Check your wallet is on ${net === "devnet" ? "devnet (Testnet Mode)" : "mainnet"}.`
              : m.slice(0, 200),
      });
    }
  }

  if (!url || (typeof window !== "undefined" && !sameSite))
    return <p className="rounded-2xl border border-rust/40 bg-white/50 p-5 text-sm text-rust">This page only shows Nisab&apos;s own Blinks. Make one on the <a className="underline" href="/give">charity page</a>.</p>;
  if (error) return <p className="rounded-2xl border border-rust/40 bg-white/50 p-5 text-sm text-rust">Couldn&apos;t load this Blink: {error}</p>;
  if (!meta) return <p className="py-16 text-center font-serif text-2xl">Loading the Blink…</p>;

  const actions = meta.links?.actions ?? [];
  const plain = actions.filter((a) => !a.parameters?.length);
  const withInput = actions.filter((a) => a.parameters?.length);

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_280px] [&>*]:min-w-0">
      <div className="overflow-hidden rounded-[22px] border border-ink bg-[#fbf8f1] shadow-[6px_6px_0_var(--ink)]">
        <div className="flex items-center gap-3 border-b border-rule px-5 py-3 text-xs text-ink-2">
          <span className={`h-2 w-2 rounded-full ${net === "devnet" ? "bg-[#e0b04a]" : "bg-green"}`} />
          {url.host} · {net === "devnet" ? "Test · devnet" : "Real · mainnet"}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={meta.icon} alt="" className="aspect-[2/1] w-full border-b border-rule bg-paper-2 object-contain p-6" />
        <div className="p-5">
          <p className="font-serif text-2xl leading-snug">{meta.title}</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">{meta.description}</p>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {plain.map((a, i) => (
              <button key={a.href} disabled={state.kind === "busy"} onClick={() => run(a)}
                className={`${i === 0 ? "col-span-2 sm:col-span-3 bg-ink text-paper" : "border border-ink/30 bg-white/60"} rounded-full px-4 py-2.5 text-sm font-medium transition hover:brightness-110 disabled:opacity-40`}>
                {!publicKey && i === 0 ? `Connect wallet · ${a.label}` : a.label}
              </button>
            ))}
          </div>
          {withInput.map((a) => (
            <div key={a.href} className="mt-3 flex gap-2">
              {a.parameters!.map((p) => (
                <input key={p.name} inputMode="decimal" aria-label={p.label ?? p.name} placeholder={p.label ?? p.name} value={params[p.name] ?? ""}
                  onChange={(e) => setParams({ ...params, [p.name]: e.target.value })}
                  className="num min-w-0 flex-1 rounded-full border border-ink/30 bg-white/60 px-4 py-2.5 text-sm outline-none focus:border-ink" />
              ))}
              <button disabled={state.kind === "busy"} onClick={() => run(a)} className="rounded-full bg-gold px-5 text-sm font-medium text-ink disabled:opacity-40">{a.label}</button>
            </div>
          ))}
          {state.msg && (
            <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${state.kind === "error" ? "bg-rust/10 text-rust" : state.kind === "done" ? "bg-green/10 text-green" : "bg-paper-2 text-ink-2"}`}>
              {state.msg}
            </p>
          )}
          {state.kind === "done" && state.sig && (
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={`/r/${state.sig}?net=${net}`} className="ink-btn rounded-full px-5 py-2 text-sm">Paid. Open the receipt →</a>
            </div>
          )}
        </div>
      </div>

      <aside className="space-y-4 text-sm">
        <MobileWalletHint />
        {net === "devnet" && !publicKey && (
          <div className="rounded-2xl border border-gold/60 bg-gold/10 p-4">
            <p className="font-medium">No devnet wallet?</p>
            <p className="mt-1 text-ink-2">Use a free test wallet that lives in this browser. It comes with test SOL. Nothing real moves.</p>
            <TestWalletButton className="ink-btn mt-3 w-full rounded-full px-4 py-2 text-xs" label="Use a free test wallet" />
          </div>
        )}
        <div className="rounded-2xl border border-rule bg-white/50 p-4">
          <p className="text-xs uppercase tracking-wider text-ink-2">Blink checks</p>
          <ul className="mt-3 space-y-2">
            {checks.map((c) => (
              <li key={c.label} className="flex gap-2">
                <span className={c.ok ? "text-green" : "text-rust"}>{c.ok ? "✓" : "✗"}</span>
                <span><b className="font-medium">{c.label}</b> <span className="block text-xs text-ink-2">{c.detail}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-rule bg-white/50 p-4 text-ink-2">
          <p className="text-xs uppercase tracking-wider">How it works</p>
          <p className="mt-2">Each button asks Nisab to build one transaction for your wallet. You see it in your wallet and sign once. The money goes straight to the charity.</p>
          {net === "devnet" && <p className="mt-2">Test Blink: your wallet must be on devnet. Free test SOL: <a className="underline" href="https://faucet.solana.com" target="_blank" rel="noreferrer">faucet.solana.com</a>.</p>}
        </div>
      </aside>
    </div>
  );
}
