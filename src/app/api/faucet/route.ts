import { NextRequest, NextResponse } from "next/server";
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";

/**
 * Devnet-only drip for the built-in test wallet: 0.03 devnet SOL (about $1.50 of test money),
 * only to wallets that hold less than 0.02, at most 5 top-ups per visitor per hour.
 */
const DRIP = 0.03 * LAMPORTS_PER_SOL;
const devnet = new Connection(process.env.SOLANA_DEVNET_RPC_URL || process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL || "https://api.devnet.solana.com", "confirmed");
const seen = new Map<string, number[]>();

export async function POST(req: NextRequest) {
  const secret = process.env.TEST_FAUCET_SECRET;
  if (!secret) return NextResponse.json({ error: "The test faucet isn't set up on this server." }, { status: 503 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (seen.get(ip) ?? []).filter((t) => now - t < 3600_000);

  let to: PublicKey;
  try {
    to = new PublicKey(((await req.json()) as { address?: string }).address ?? "");
  } catch {
    return NextResponse.json({ error: "Invalid address" }, { status: 400 });
  }
  try {
    const bal = await devnet.getBalance(to);
    if (bal >= 0.02 * LAMPORTS_PER_SOL) return NextResponse.json({ ok: true, already: true, sol: bal / LAMPORTS_PER_SOL });
    // Only top-ups count toward the limit: a wallet that still has test SOL never sees it.
    if (recent.length >= 5)
      return NextResponse.json({ error: "Free test SOL is limited to 5 top-ups an hour, to keep it free for everyone. Try again in a little while, or use faucet.solana.com." }, { status: 429 });
    const faucet = Keypair.fromSecretKey(Uint8Array.from(Buffer.from(secret, "base64")));
    if ((await devnet.getBalance(faucet.publicKey)) < DRIP + 10_000)
      return NextResponse.json({ error: "The Nisab test faucet is empty right now. Get free test SOL at faucet.solana.com." }, { status: 503 });
    const { blockhash, lastValidBlockHeight } = await devnet.getLatestBlockhash();
    const tx = new Transaction({ feePayer: faucet.publicKey, blockhash, lastValidBlockHeight }).add(
      SystemProgram.transfer({ fromPubkey: faucet.publicKey, toPubkey: to, lamports: DRIP }),
    );
    tx.sign(faucet);
    const sig = await devnet.sendRawTransaction(tx.serialize());
    await devnet.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, "confirmed");
    seen.set(ip, [...recent, now]);
    return NextResponse.json({ ok: true, sig, sol: (bal + DRIP) / LAMPORTS_PER_SOL });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message.slice(0, 160) : "Faucet failed" }, { status: 500 });
  }
}
