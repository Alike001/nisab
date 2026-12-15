import "server-only";
import { Connection, PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { RECEIPT_RPC, parseReceipt, type Receipt } from "./receipt";

const USDC = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");

export type Gift = Receipt & { usd: number | null; year: string | null };

/** USD value of a gift: USDC is face value; devnet SOL gifts carry the dollar amount in their memo. */
function usdOf(r: Receipt) {
  if (r.asset === "USDC" && r.amount != null) return r.amount;
  const m = r.memo?.match(/\$([\d,]+(?:\.\d+)?)/);
  return m ? Number(m[1].replace(/,/g, "")) : null;
}

/**
 * Zakat paid to a wallet through Nisab, read straight from Solana: recent transactions that touch
 * the wallet (USDC goes to its token account, devnet SOL to the wallet itself) and carry a "Nisab zakat" memo.
 */
export async function zakatReceived(owner: string, net: "mainnet" | "devnet", limit = 1000): Promise<Gift[]> {
  const conn = new Connection(RECEIPT_RPC[net], "confirmed");
  const ownerKey = new PublicKey(owner);
  const watch = net === "mainnet" ? getAssociatedTokenAddressSync(USDC, ownerKey, true) : ownerKey;
  const sigs = await conn.getSignaturesForAddress(watch, { limit });
  const zakat = sigs.filter((s) => !s.err && s.memo?.includes("Nisab zakat")).slice(0, 120);
  if (!zakat.length) return [];
  // one call per transaction, a few at a time (batched JSON-RPC isn't available on every plan)
  const txs: Awaited<ReturnType<Connection["getParsedTransaction"]>>[] = new Array(zakat.length).fill(null);
  let next = 0;
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (next < zakat.length) {
        const k = next++;
        txs[k] = await conn.getParsedTransaction(zakat[k].signature, { maxSupportedTransactionVersion: 0, commitment: "confirmed" }).catch(() => null);
      }
    }),
  );
  const gifts: Gift[] = [];
  txs.forEach((tx, i) => {
    if (!tx) return;
    const r = parseReceipt(zakat[i].signature, net, tx);
    if (r.to !== owner) return; // only gifts that actually landed here
    gifts.push({ ...r, usd: usdOf(r), year: r.memo?.match(/(\d{4}) AH/)?.[1] ?? null });
  });
  return gifts;
}
