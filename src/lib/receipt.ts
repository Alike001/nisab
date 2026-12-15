import "server-only";
import { Connection, LAMPORTS_PER_SOL, type ParsedInstruction, type ParsedTransactionWithMeta, type PartiallyDecodedInstruction } from "@solana/web3.js";

export type Receipt = {
  sig: string; net: "mainnet" | "devnet"; ok: boolean; memo: string | null; from: string | null; to: string | null;
  amount: number | null; asset: "USDC" | "SOL" | null; time: number | null; slot: number;
};

export const RECEIPT_RPC = {
  mainnet: process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
  devnet: process.env.SOLANA_DEVNET_RPC_URL || process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL || "https://api.devnet.solana.com",
};

export async function readReceipt(sig: string, net: "mainnet" | "devnet"): Promise<Receipt | null> {
  const conn = new Connection(RECEIPT_RPC[net], "confirmed");
  const tx = await conn.getParsedTransaction(sig, { maxSupportedTransactionVersion: 0, commitment: "confirmed" });
  if (!tx) return null;
  return parseReceipt(sig, net, tx);
}

export function parseReceipt(sig: string, net: "mainnet" | "devnet", tx: ParsedTransactionWithMeta): Receipt {
  const r: Receipt = { sig, net, ok: !tx.meta?.err, memo: null, from: tx.transaction.message.accountKeys[0]?.pubkey.toBase58() ?? null, to: null, amount: null, asset: null, time: tx.blockTime ?? null, slot: tx.slot };
  for (const ix of tx.transaction.message.instructions as (ParsedInstruction | PartiallyDecodedInstruction)[]) {
    if (!("parsed" in ix)) continue;
    if (ix.program === "spl-memo") r.memo = String(ix.parsed);
    if (ix.program === "system" && ix.parsed?.type === "transfer") {
      r.from = ix.parsed.info.source; r.to = ix.parsed.info.destination; r.amount = ix.parsed.info.lamports / LAMPORTS_PER_SOL; r.asset = "SOL";
    }
    if (ix.program === "spl-token" && ix.parsed?.type === "transferChecked") {
      r.from = ix.parsed.info.authority; r.amount = ix.parsed.info.tokenAmount.uiAmount; r.asset = "USDC";
      // destination is a token account; resolve its owner from post balances
      const dest = ix.parsed.info.destination as string;
      const keys = tx.transaction.message.accountKeys.map((k) => k.pubkey.toBase58());
      const idx = keys.indexOf(dest);
      r.to = tx.meta?.postTokenBalances?.find((b) => b.accountIndex === idx)?.owner ?? dest;
    }
  }
  return r;
}
