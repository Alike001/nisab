import "server-only";
import { Connection, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";

export const TOKEN_PROGRAM = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
export const TOKEN_2022_PROGRAM = new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");
export const WSOL = "So11111111111111111111111111111111111111112";

const rpc = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
export const connection = new Connection(rpc, "confirmed");
const mainnetConn = connection;
const devnet = new Connection(process.env.SOLANA_DEVNET_RPC_URL || process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL || "https://api.devnet.solana.com", "confirmed");

export type Holding = { mint: string; amount: number; raw: string; decimals: number; program: "spl" | "token-2022" };

export function isAddress(s: string) {
  try {
    return PublicKey.isOnCurve(new PublicKey(s).toBytes()) || s.length >= 32;
  } catch {
    return false;
  }
}

/** Every fungible balance a wallet holds, SOL included (as wrapped SOL mint). */
export async function walletHoldings(owner: string, net: "mainnet" | "devnet" = "mainnet"): Promise<Holding[]> {
  const pk = new PublicKey(owner);
  const connection = net === "devnet" ? devnet : mainnetConn;
  const [lamports, spl, t22] = await Promise.all([
    connection.getBalance(pk),
    connection.getParsedTokenAccountsByOwner(pk, { programId: TOKEN_PROGRAM }),
    connection.getParsedTokenAccountsByOwner(pk, { programId: TOKEN_2022_PROGRAM }).catch(() => ({ value: [] })),
  ]);
  const byMint = new Map<string, Holding>();
  const push = (h: Holding) => {
    const prev = byMint.get(h.mint);
    if (prev) {
      prev.amount += h.amount;
      prev.raw = (BigInt(prev.raw) + BigInt(h.raw)).toString();
    } else byMint.set(h.mint, h);
  };
  push({ mint: WSOL, amount: lamports / LAMPORTS_PER_SOL, raw: String(lamports), decimals: 9, program: "spl" });
  for (const [list, program] of [
    [spl.value, "spl"],
    [t22.value, "token-2022"],
  ] as const) {
    for (const acc of list) {
      const info = (acc.account.data as { parsed?: { info?: { mint: string; tokenAmount: { uiAmount: number | null; amount: string; decimals: number } } } }).parsed?.info;
      if (!info) continue;
      const ta = info.tokenAmount;
      if (!ta || ta.amount === "0" || ta.decimals === 0) continue; // skip empty + NFTs
      push({ mint: info.mint, amount: ta.uiAmount ?? 0, raw: ta.amount, decimals: ta.decimals, program });
    }
  }
  return [...byMint.values()];
}

const STAKE_PROGRAM = new PublicKey("Stake11111111111111111111111111111111111111");

/**
 * Native staked SOL the wallet controls: stake accounts whose withdraw authority is this wallet.
 * Stake account layout: 4-byte state, 8-byte rent reserve, staker (offset 12), withdrawer (offset 44).
 */
export async function stakedSol(owner: string): Promise<{ sol: number; accounts: number }> {
  try {
    const accs = await Promise.race([
      mainnetConn.getProgramAccounts(STAKE_PROGRAM, {
        dataSlice: { offset: 0, length: 0 },
        filters: [{ dataSize: 200 }, { memcmp: { offset: 44, bytes: owner } }],
      }),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 8000)),
    ]);
    const lamports = accs.reduce((s, a) => s + a.account.lamports, 0);
    return { sol: lamports / LAMPORTS_PER_SOL, accounts: accs.length };
  } catch {
    return { sol: 0, accounts: 0 };
  }
}
