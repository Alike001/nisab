"use client";
import { useEffect, useRef, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { TEST_WALLET_NAME } from "@/lib/test-wallet";
import { useNetwork } from "./Network";

export const useIsTestWallet = () => useWallet().wallet?.adapter.name === TEST_WALLET_NAME;

/** One tap: a free devnet wallet in this browser, topped up by the Nisab test faucet. */
export function TestWalletButton({ className = "", label = "Use a free test wallet" }: { className?: string; label?: string }) {
  const { select, publicKey } = useWallet();
  const isTest = useIsTestWallet();
  const { setNet } = useNetwork();
  if (publicKey && isTest) return null;
  return (
    <button onClick={() => { setNet("devnet"); select(TEST_WALLET_NAME); }} className={className}>
      {label}
    </button>
  );
}

/** When the test wallet connects: switch to Test mode and top it up with devnet SOL. */
export function TestWalletWatcher() {
  const { publicKey } = useWallet();
  const isTest = useIsTestWallet();
  const { setNet } = useNetwork();
  const [note, setNote] = useState<{ kind: "busy" | "ok" | "error"; msg: string } | null>(null);
  const done = useRef<string | null>(null);

  useEffect(() => {
    if (!publicKey || !isTest) return;
    const addr = publicKey.toBase58();
    if (done.current === addr) return;
    done.current = addr;
    setNet("devnet");
    setNote({ kind: "busy", msg: "Setting up your test wallet with free devnet SOL…" });
    fetch("/api/faucet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: addr }) })
      .then(async (r) => {
        const d = (await r.json()) as { ok?: boolean; sol?: number; error?: string };
        if (!r.ok || !d.ok) throw new Error(d.error || "Faucet failed");
        window.dispatchEvent(new CustomEvent("nisab-test-funded", { detail: addr }));
        setNote({ kind: "ok", msg: `Test wallet ready: ${d.sol?.toFixed(3)} devnet SOL. Nothing real moves. Pay with it like a normal wallet.` });
      })
      .catch((e) => setNote({ kind: "error", msg: e instanceof Error ? e.message : String(e) }));
  }, [publicKey, isTest, setNet]);

  useEffect(() => {
    if (note?.kind !== "ok") return;
    const t = setTimeout(() => setNote(null), 7000);
    return () => clearTimeout(t);
  }, [note]);

  if (!note) return null;
  return (
    <div role="status" className={`fixed bottom-4 left-1/2 z-[60] w-[min(92vw,460px)] -translate-x-1/2 rounded-2xl border border-ink px-4 py-3 text-sm shadow-[4px_4px_0_var(--ink)] ${note.kind === "error" ? "bg-[#fbeee9] text-rust" : "bg-[#fbf8f1]"}`}>
      <div className="flex items-start gap-3">
        <span className="flex-1">{note.msg}</span>
        <button aria-label="Close" onClick={() => setNote(null)} className="text-ink-2">×</button>
      </div>
    </div>
  );
}
