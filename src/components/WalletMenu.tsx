"use client";
import { useEffect, useRef, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { copyText } from "@/lib/copy";

/** Connect button; once connected, a small menu: weigh, copy, change, disconnect. */
export default function WalletMenu({ onWeigh, onConnectIntent = () => {} }: { onWeigh?: () => void; onConnectIntent?: () => void }) {
  const { publicKey, disconnect, wallet, select } = useWallet();
  // Forget the wallet as well as disconnecting it, so auto-connect can't bring it straight back.
  const signOut = async () => {
    setOpen(false);
    try { await disconnect(); } catch { /* some wallets throw if already disconnected */ }
    select(null);
    try { localStorage.removeItem("walletName"); } catch { /* private mode */ }
  };
  const weigh = onWeigh ?? (() => { if (publicKey) window.location.href = `/app?wallet=${publicKey.toBase58()}`; });
  const { setVisible } = useWalletModal();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  if (!publicKey)
    return (
      <button onClick={() => { onConnectIntent(); setVisible(true); }} className="ink-btn shrink-0 rounded-full px-4 py-2 text-sm">
        Connect
      </button>
    );

  const a = publicKey.toBase58();
  const item = "block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-ink/5";
  return (
    <div ref={ref} className="relative shrink-0">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" className="ink-btn flex items-center gap-2 rounded-full px-4 py-2 text-sm">
        {wallet?.adapter.icon && <img src={wallet.adapter.icon} alt="" className="h-4 w-4" />}
        <span className="num">{a.slice(0, 4)}…{a.slice(-4)}</span>
        <span aria-hidden className="text-[10px] opacity-70">▼</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-ink bg-paper p-1.5 shadow-[4px_4px_0_var(--ink)]">
          <p className="num truncate px-3 pb-1 pt-1.5 text-xs text-ink-2">{a}</p>
          <button role="menuitem" className={item} onClick={() => { setOpen(false); weigh(); }}>Weigh this wallet</button>
          <button role="menuitem" className={item} onClick={() => { copyText(a).then((ok) => { setCopied(ok); setTimeout(() => setCopied(false), 1200); }); }}>
            {copied ? "Copied" : "Copy address"}
          </button>
          <button role="menuitem" className={item} onClick={() => { setOpen(false); onConnectIntent(); setVisible(true); }}>Change wallet</button>
          <button role="menuitem" className={`${item} text-rust`} onClick={signOut}>Disconnect</button>
        </div>
      )}
    </div>
  );
}
