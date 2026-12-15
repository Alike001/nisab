"use client";
import { Connection, PublicKey, SystemProgram, Transaction, TransactionInstruction, LAMPORTS_PER_SOL } from "@solana/web3.js";
import {
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
} from "@solana/spl-token";

export const MEMO_PROGRAM = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
export const USDC_MAINNET = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
export type Net = "mainnet" | "devnet";

export const RPC: Record<Net, string> = {
  // Mainnet goes through our /api/rpc proxy so the RPC key stays on the server.
  mainnet: typeof window !== "undefined" ? `${window.location.origin}/api/rpc` : "https://api.mainnet-beta.solana.com",
  devnet: process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL || "https://api.devnet.solana.com",
};

export function memoIx(text: string, signer: PublicKey) {
  return new TransactionInstruction({ programId: MEMO_PROGRAM, keys: [{ pubkey: signer, isSigner: true, isWritable: false }], data: Buffer.from(text, "utf8") });
}

/**
 * Mainnet: pays the zakat in USDC (1 USDC ≈ 1 USD), creating the recipient's USDC account if needed.
 * Devnet (test mode): pays the same USD value in devnet SOL so judges can try it for free.
 */
export async function buildZakatTx(opts: { net: Net; from: PublicKey; to: PublicKey; usd: number; solUsd: number; memo: string }) {
  const conn = new Connection(RPC[opts.net], "confirmed");
  const tx = new Transaction();
  if (opts.net === "mainnet") {
    const fromAta = getAssociatedTokenAddressSync(USDC_MAINNET, opts.from);
    const toAta = getAssociatedTokenAddressSync(USDC_MAINNET, opts.to, true);
    const raw = BigInt(Math.round(opts.usd * 1e6));
    tx.add(createAssociatedTokenAccountIdempotentInstruction(opts.from, toAta, opts.to, USDC_MAINNET));
    tx.add(createTransferCheckedInstruction(fromAta, USDC_MAINNET, toAta, opts.from, raw, 6));
  } else {
    const lamports = Math.round((opts.usd / opts.solUsd) * LAMPORTS_PER_SOL);
    tx.add(SystemProgram.transfer({ fromPubkey: opts.from, toPubkey: opts.to, lamports }));
  }
  tx.add(memoIx(opts.memo, opts.from));
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = opts.from;
  return { tx, conn, lastValidBlockHeight };
}
