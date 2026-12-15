import { NextRequest, NextResponse } from "next/server";
import { createActionHeaders } from "@solana/actions";
import { Connection, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, TransactionInstruction } from "@solana/web3.js";
import { getAssociatedTokenAddressSync, createAssociatedTokenAccountIdempotentInstruction, createTransferCheckedInstruction } from "@solana/spl-token";
import { scanWallet, currencyTable } from "@/lib/scan";
import { solanaTokens } from "@/lib/coingecko";
import { WSOL } from "@/lib/solana-read";
import { nisabUsd, computeZakat, hijriYear } from "@/lib/zakat";

/**
 * Solana Action (Blink): a charity shares one link on X; donors pay fixed amounts,
 * or tap "Pay my exact zakat" and Nisab weighs *their* wallet server-side and
 * builds a transaction for exactly 2.5% of its honest value.
 */
const USDC = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
const MEMO = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
const HEADERS = {
  mainnet: createActionHeaders({ chainId: "mainnet", actionVersion: "2.4" }),
  devnet: createActionHeaders({ chainId: "devnet", actionVersion: "2.4" }),
};
const RPC = {
  mainnet: process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com",
  devnet: process.env.SOLANA_DEVNET_RPC_URL || process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL || "https://api.devnet.solana.com",
};
const site = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/** ?net=devnet makes a test Blink: it sends free devnet SOL instead of USDC, so anyone can try it. */
function parse(req: NextRequest) {
  const to = req.nextUrl.searchParams.get("to") ?? "";
  const name = (req.nextUrl.searchParams.get("name") ?? "this charity").slice(0, 60);
  const net = req.nextUrl.searchParams.get("net") === "devnet" ? ("devnet" as const) : ("mainnet" as const);
  return { to, name, net, headers: HEADERS[net] };
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { headers: parse(req).headers });
}

export async function GET(req: NextRequest) {
  const { to, name, net, headers } = parse(req);
  const test = net === "devnet";
  try {
    new PublicKey(to);
  } catch {
    return NextResponse.json({ message: "Missing or invalid ?to= wallet" }, { status: 400, headers });
  }
  const base = `/api/actions/give?to=${to}&name=${encodeURIComponent(name)}${test ? "&net=devnet" : ""}`;
  return NextResponse.json(
    {
      type: "action",
      icon: `${site()}/blink-icon.svg`,
      title: test ? `Pay zakat to ${name} (test, devnet)` : `Pay zakat to ${name}`,
      description: test
        ? "Test Blink: amounts are in dollars but paid in free devnet SOL, so nothing real moves. Your wallet must be on devnet. \"Pay my exact zakat\" weighs your devnet SOL with the live CoinGecko price."
        : 'Not sure what you owe? Tap "Pay my exact zakat": Nisab weighs your Solana wallet with live CoinGecko prices, counts only what you could actually sell, and asks you to sign for exactly 2.5%. Paid in USDC, recorded on Solana.',
      label: "Give",
      links: {
        actions: [
          { type: "transaction", label: "Pay my exact zakat", href: `${base}&amount=auto` },
          ...(test
            ? [{ type: "transaction", label: "$1", href: `${base}&amount=1` }, { type: "transaction", label: "$5", href: `${base}&amount=5` }]
            : [{ type: "transaction", label: "$25", href: `${base}&amount=25` }, { type: "transaction", label: "$100", href: `${base}&amount=100` }]),
          {
            type: "transaction",
            label: "Give",
            href: `${base}&amount={amount}`,
            parameters: [{ name: "amount", label: test ? "Amount in USD (sent as devnet SOL)" : "USDC amount", type: "number", required: true }],
          },
        ],
      },
    },
    { headers },
  );
}

export async function POST(req: NextRequest) {
  const { to, name, net, headers } = parse(req);
  const test = net === "devnet";
  const amountParam = req.nextUrl.searchParams.get("amount") ?? "";
  try {
    const body = (await req.json()) as { account?: string };
    let from: PublicKey, toKey: PublicKey;
    try { from = new PublicKey(body.account ?? ""); } catch { throw new Error("Connect a wallet first"); }
    try { toKey = new PublicKey(to); } catch { throw new Error("This link has no valid charity wallet"); }
    let usd = Number(amountParam);
    const asset = test ? "USD in devnet SOL" : "USDC";
    let message = `Thank you. ${usd} ${asset} to ${name}, recorded as zakat on Solana${test ? " devnet" : ""}.`;
    if (amountParam === "auto") {
      const [report, rates] = await Promise.all([scanWallet(from.toBase58(), net), currencyTable()]);
      const nisab = nisabUsd(rates.metals, "gold");
      const z = computeZakat({ walletUsd: report.totals.honestUsd, otherAssetsUsd: 0, debtsUsd: 0, nisab });
      if (!z.above) {
        return NextResponse.json(
          { message: `Your wallet could sell for about $${Math.round(z.net).toLocaleString("en-US")}, below today's gold nisab ($${Math.round(nisab).toLocaleString("en-US")}). No zakat is due on it.` },
          { status: 400, headers },
        );
      }
      usd = Math.round(z.due * 100) / 100;
      message = `Your wallet could sell for $${Math.round(z.net).toLocaleString("en-US")} (screen value $${Math.round(report.totals.marketUsd).toLocaleString("en-US")}). Zakat at 2.5% = ${usd} ${asset} to ${name}.`;
    }
    if (!(usd > 0) || usd > (test ? 1000 : 1_000_000)) throw new Error("Enter a valid amount");
    const conn = new Connection(RPC[net], "confirmed");
    const memo = new TransactionInstruction({
      programId: MEMO,
      keys: [{ pubkey: from, isSigner: true, isWritable: false }],
      data: Buffer.from(`Nisab zakat ${hijriYear()} AH · $${usd.toFixed(2)} · to ${name}`),
    });
    const tx = new Transaction();
    if (test) {
      const solUsd = Number((await solanaTokens([WSOL])).get(WSOL)?.price_usd ?? 0);
      if (!solUsd) throw new Error("No SOL price right now, try again in a minute");
      tx.add(SystemProgram.transfer({ fromPubkey: from, toPubkey: toKey, lamports: Math.round((usd / solUsd) * LAMPORTS_PER_SOL) }));
    } else {
      const fromAta = getAssociatedTokenAddressSync(USDC, from);
      // Say so plainly before the wallet shows a failed simulation.
      const held = await conn.getTokenAccountBalance(fromAta).then((b) => Number(b.value.uiAmount ?? 0)).catch(() => 0);
      if (held + 1e-6 < usd)
        throw new Error(`Zakat is paid in USDC and this wallet holds ${held.toFixed(2)} USDC. Swap some SOL to USDC in your wallet first, then tap again.`);
      const toAta = getAssociatedTokenAddressSync(USDC, toKey, true);
      tx.add(createAssociatedTokenAccountIdempotentInstruction(from, toAta, toKey, USDC))
        .add(createTransferCheckedInstruction(fromAta, USDC, toAta, from, BigInt(Math.round(usd * 1e6)), 6));
    }
    tx.add(memo);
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
