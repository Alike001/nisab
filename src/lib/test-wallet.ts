"use client";
import { BaseSignerWalletAdapter, WalletReadyState, type WalletName, type TransactionOrVersionedTransaction } from "@solana/wallet-adapter-base";
import { Keypair, Transaction, type PublicKey, type TransactionVersion } from "@solana/web3.js";

export const TEST_WALLET_NAME = "Nisab test wallet" as WalletName<"Nisab test wallet">;
const STORE = "nisab-test-wallet";

const ICON =
  "data:image/svg+xml;base64," +
  (typeof btoa === "undefined"
    ? ""
    : btoa(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1d1a15"/><g fill="none" stroke="#e0b04a" stroke-width="3" stroke-linecap="round"><line x1="32" y1="14" x2="32" y2="50"/><line x1="14" y1="20" x2="50" y2="20"/><path d="M14 20 9 34h10zM50 20l-5 14h10z"/><line x1="24" y1="51" x2="40" y2="51"/></g></svg>',
      ));

/**
 * A throwaway devnet wallet that lives in this browser, for people whose wallet has no test mode.
 * Its key is kept in localStorage: fine for free devnet SOL, never for real money,
 * so the app refuses Real payments from it.
 */
export class NisabTestWalletAdapter extends BaseSignerWalletAdapter {
  name = TEST_WALLET_NAME;
  url = "https://nisab-kappa.vercel.app/docs";
  icon = ICON;
  readyState = typeof window === "undefined" ? WalletReadyState.Unsupported : WalletReadyState.Loadable;
  supportedTransactionVersions = new Set<TransactionVersion>(["legacy"]);
  private kp: Keypair | null = null;
  connecting = false;

  get publicKey(): PublicKey | null {
    return this.kp?.publicKey ?? null;
  }

  async connect() {
    this.connecting = true;
    try {
      const saved = localStorage.getItem(STORE);
      this.kp = saved ? Keypair.fromSecretKey(Uint8Array.from(JSON.parse(saved))) : Keypair.generate();
      if (!saved) localStorage.setItem(STORE, JSON.stringify(Array.from(this.kp.secretKey)));
      this.emit("connect", this.kp.publicKey);
    } finally {
      this.connecting = false;
    }
  }

  async disconnect() {
    this.kp = null;
    this.emit("disconnect");
  }

  async signTransaction<T extends TransactionOrVersionedTransaction<this["supportedTransactionVersions"]>>(tx: T): Promise<T> {
    if (!this.kp) throw new Error("Test wallet is not connected");
    (tx as Transaction).partialSign(this.kp);
    return tx;
  }
}
