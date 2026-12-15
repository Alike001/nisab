// Mainnet RPC proxy: the browser never sees the RPC key. Only the calls the pay flow needs are forwarded.
const UPSTREAM = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
const ALLOWED = new Set([
  "getLatestBlockhash", "sendTransaction", "simulateTransaction", "getSignatureStatuses", "getBlockHeight",
  "getAccountInfo", "getBalance", "getMinimumBalanceForRentExemption", "getTokenAccountBalance", "getEpochInfo",
  "getSlot", "getVersion", "getGenesisHash", "isBlockhashValid", "getFeeForMessage",
]);

export async function POST(req: Request) {
  const text = await req.text();
  if (text.length > 20_000) return Response.json({ error: "too large" }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(text); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  const calls = Array.isArray(body) ? body : [body];
  if (calls.length > 5 || !calls.every((c) => c && typeof c === "object" && ALLOWED.has((c as { method?: string }).method ?? "")))
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32601, message: "Method not allowed" } }, { status: 403 });
  const r = await fetch(UPSTREAM, { method: "POST", headers: { "content-type": "application/json" }, body: text });
  return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json" } });
}
