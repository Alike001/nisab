import { NextRequest, NextResponse } from "next/server";
import { createActionHeaders } from "@solana/actions";
import { Connection, PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import { getAssociatedTokenAddressSync, createAssociatedTokenAccountIdempotentInstruction, createTransferCheckedInstruction } from "@solana/spl-token";
import { scanWallet, currencyTable } from "@/lib/scan";
import { nisabUsd, computeZakat, hijriYear } from "@/lib/zakat";

/**
 * Solana Action (Blink): a charity shares one link on X; donors pay fixed amounts,
 * or tap "Pay my exact zakat" and Nisab weighs *their* wallet server-side and
 * builds a transaction for exactly 2.5% of its honest value.
 */
const USDC = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
const MEMO = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
const headers = createActionHeaders({ chainId: "mainnet", actionVersion: "2.4" });
const site = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

function parse(req: NextRequest) {
  const to = req.nextUrl.searchParams.get("to") ?? "";
  const name = (req.nextUrl.searchParams.get("name") ?? "this charity").slice(0, 60);
  return { to, name };
}

export async function OPTIONS() {
  return new NextResponse(null, { headers });
}

export async function GET(req: NextRequest) {
  const { to, name } = parse(req);
  try {
    new PublicKey(to);
  } catch {
    return NextResponse.json({ message: "Missing or invalid ?to= wallet" }, { status: 400, headers });
  }
  const base = `/api/actions/give?to=${to}&name=${encodeURIComponent(name)}`;
  return NextResponse.json(
    {
      type: "action",
      icon: `${site()}/blink-icon.svg`,
      title: `Pay zakat to ${name}`,
      description:
        'Not sure what you owe? Tap "Pay my exact zakat": Nisab weighs your Solana wallet with live CoinGecko prices, counts only what you could actually sell, and asks you to sign for exactly 2.5%. Paid in USDC, recorded on Solana.',
      label: "Give",
      links: {
        actions: [
          { type: "transaction", label: "Pay my exact zakat", href: `${base}&amount=auto` },
          { type: "transaction", label: "$25", href: `${base}&amount=25` },
          { type: "transaction", label: "$100", href: `${base}&amount=100` },
          {
            type: "transaction",
            label: "Give",
            href: `${base}&amount={amount}`,
            parameters: [{ name: "amount", label: "USDC amount", type: "number", required: true }],
          },
        ],
      },
    },
    { headers },
  );
}

export async function POST(req: NextRequest) {
  const { to, name } = parse(req);
  const amountParam = req.nextUrl.searchParams.get("amount") ?? "";
  try {
    const body = (await req.json()) as { account?: string };
    const from = new PublicKey(body.account ?? "");
    const toKey = new PublicKey(to);
    let usd = Number(amountParam);
    let message = `Thank you. ${usd} USDC to ${name}, recorded as zakat on Solana.`;
    if (amountParam === "auto") {
      const [report, rates] = await Promise.all([scanWallet(from.toBase58()), currencyTable()]);
      const nisab = nisabUsd(rates.metals, "gold");
      const z = computeZakat({ walletUsd: report.totals.honestUsd, otherAssetsUsd: 0, debtsUsd: 0, nisab });
      if (!z.above) {
        return NextResponse.json(
          { message: `Your wallet could sell for about $${Math.round(z.net).toLocaleString("en-US")}, below today's gold nisab ($${Math.round(nisab).toLocaleString("en-US")}). No zakat is due on it.` },
          { status: 400, headers },
        );
      }
      usd = Math.round(z.due * 100) / 100;
      message = `Your wallet could sell for $${Math.round(z.net).toLocaleString("en-US")} (screen value $${Math.round(report.totals.marketUsd).toLocaleString("en-US")}). Zakat at 2.5% = ${usd} USDC to ${name}.`;
    }
    if (!(usd > 0) || usd > 1_000_000) throw new Error("Enter a valid amount");
    const conn = new Connection(process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com", "confirmed");
    const fromAta = getAssociatedTokenAddressSync(USDC, from);
    const toAta = getAssociatedTokenAddressSync(USDC, toKey, true);
    const tx = new Transaction()
      .add(createAssociatedTokenAccountIdempotentInstruction(from, toAta, toKey, USDC))
      .add(createTransferCheckedInstruction(fromAta, USDC, toAta, from, BigInt(Math.round(usd * 1e6)), 6))
      .add(
        new TransactionInstruction({
          programId: MEMO,
          keys: [{ pubkey: from, isSigner: true, isWritable: false }],
          data: Buffer.from(`Nisab zakat ${hijriYear()} AH · ${usd} USDC · to ${name}`),
        }),
      );
    tx.feePayer = from;
    tx.recentBlockhash = (await conn.getLatestBlockhash()).blockhash;
    return NextResponse.json(
      { type: "transaction", transaction: tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64"), message },
      { headers },
    );
  } catch (e) {
    return NextResponse.json({ message: e instanceof Error ? e.message : "Could not build the transaction" }, { status: 400, headers });
  }
}
