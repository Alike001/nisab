# Testing Nisab by hand

Every feature, in the order a new user meets it. Tick each box. It takes about 25 minutes on a laptop and 10 on a phone.

Live site: https://nisab-kappa.vercel.app

Before you start: open a **private / incognito window**, so the intro and the guide behave like a first visit.

---

## Part A · Laptop (Chrome + Phantom)

### 1. Landing page (`/`)
- [ ] The scale rocks gently. The right pan shows today's gold nisab in dollars.
- [ ] The strip under the hero shows gold nisab, silver nisab, today's hijri date and "CoinGecko, live".
- [ ] The real-wallet card shows the wallet's screen value vs what it could sell for. **Scan it again, live** opens the app with that wallet.
- [ ] Header links **The problem**, **What you get**, **Docs** and **For charities** each go to the right place.
- [ ] Open a FAQ question. It expands.

### 2. Example, no wallet (`/app?wallet=example`)
- [ ] Press **Try the example, no wallet**. The intro ("Nisab · نصاب") plays once, about 2.5 s. Clicking skips it.
- [ ] The 3-step guide appears. Press **Next** through it.
- [ ] The ledger lists SOL, USDC, Bonk, JUP, WIF and one thin token marked **Thin**, with a reason on each row.
- [ ] In **Adjust**:
  - [ ] Switch to **Silver**: the nisab and the verdict change.
  - [ ] Switch to **Screen price**: the zakat goes up.
  - [ ] Type 1000 in **held elsewhere** and 500 in **debts**: the zakat changes.
- [ ] Untick a token in the ledger: the zakat drops.
- [ ] Change the currency (e.g. NGN). Every amount converts.
- [ ] Press **Save as a statement (PDF)**. The print preview shows one clean page with "Zakat statement", both dates, the wallets and the zakat due. Cancel.
- [ ] In the dark payment box, press **Walk through the payment** → **Next** → **Next**. Step 3 shows the receipt mock.
- [ ] **See a real receipt (devnet)** opens a receipt that says "Nisab zakat 1448 AH".
- [ ] **Google Calendar** opens an event a lunar year ahead. **Apple / Outlook (.ics)** downloads a file.

### 3. Bad input
- [ ] Type `hello` in the address box and press **Weigh it**: a friendly error.
- [ ] Paste a real empty wallet: "empty on mainnet", with a **Switch to Test** button.

### 4. Any real wallet, read-only
- [ ] Paste `86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY`. It shows about $12.7M on screen vs about $119k sellable, 150 tokens, "No market" collapsed at the bottom.
- [ ] The page did **not** jump down by itself. It only scrolls when you press a button.
- [ ] Paste `HMY86WoQJUvvgGa4UrketVDFPZdK8gZy5BRorUh4jgTB`: a **Staked SOL** row, worth about $9.6k (just below the nisab).
- [ ] Under **Adjust → Other wallets you own**, add `EHdKKq5zFvWjdJFnE9DGERBgmdBC2WnXbKBp297PsCuz`. The header says **2 wallets together** and zakat is now due. Remove it with ×.

### 5. Free test wallet (no Phantom needed)
- [ ] Press **use a free test wallet** under the address box. In a few seconds a toast says "Test wallet ready: 0.030 devnet SOL". The header switch moves to **Test**.
- [ ] The result shows about $1.70.
- [ ] In the payment box, $1.00 is filled in. Press **Pay (test, devnet)**. You see "Paid. Taqabbal Allahu minna wa minkum."
- [ ] **Copy receipt link** copies it. **Share Nisab, not your gift** opens X with no amount in the text.
- [ ] **Open receipt** shows **Verified on Solana** (it may say "Checking again automatically…" for a few seconds first).
- [ ] Switch the header to **Real**: the payment box says the test wallet only holds devnet SOL, and the pay button is disabled.

### 6. Wallet menu
- [ ] Click the address button in the header: the menu shows the full address.
- [ ] **Copy address** copies it.
- [ ] **Weigh this wallet** weighs it.
- [ ] **Change wallet** opens the wallet list.
- [ ] **Disconnect**: the header goes back to **Connect** and the wallet's result clears.
- [ ] Reload the page. It stays disconnected.

### 7. Your own wallet: Phantom on Test
- [ ] Phantom → Settings → Developer Settings → Testnet Mode on (Solana Devnet).
- [ ] In Nisab, set the header to **Test**, then **Connect** → Phantom. Your devnet SOL is weighed.
- [ ] Pay $1 to the test fund (already filled in) and sign in Phantom. Then open the receipt.

### 8. Your own wallet: Real (optional, real money)
- [ ] Phantom back on mainnet. Set the header to **Real** and connect. Your mainnet tokens are weighed.
- [ ] Only pay if you really mean to: it sends real USDC.

### 9. For charities (`/give`)
- [ ] Type a name and your Solana address. The links and the QR code appear.
- [ ] Choose **Test · devnet SOL**: every link now ends with `net=devnet`.
- [ ] **Donation page → Open**: the app opens in **Test**, with your wallet as the recipient.
- [ ] **Blink → Open**: the Blink page with your organisation's name.
- [ ] **Zakat received → Open**: your received page.
- [ ] **Action URL → Open**: raw JSON.
- [ ] **Download PNG**: the QR downloads. Scan it with your phone and it opens the Blink.
- [ ] Close the tab, open `/give` again: your name and wallet are still filled in.
- [ ] In **Already set up?**, paste a wallet and press **Open**: its received page opens.

### 10. Blink (`/blink`)
- [ ] All 5 **Blink checks** are ticked.
- [ ] Connect the test wallet (or Phantom on devnet).
- [ ] **Pay my exact zakat** says no zakat is due (a test wallet is below the nisab).
- [ ] **$1** pays. **Paid. Open the receipt** works.
- [ ] Type `0.5` in the amount box and press **Give**: that pays too.

### 11. Zakat received (`/received/9sJj7t7thUsxyJ3hWg1EkgRnVrPbrvFBugGU1hLh62XQ?net=devnet`)
- [ ] Your test gifts are listed with date, hijri date, amount, donor and receipt.
- [ ] Search `8e1f`: only your Phantom wallet's gifts remain.
- [ ] Pick a **From** date of tomorrow: "No gifts match", then **Clear the filters**.
- [ ] Try **Today**, **Last 7 days** and **All**, and sort by **Largest first**.
- [ ] **Download CSV** opens in a spreadsheet with dates, amounts, donors and receipt links.
- [ ] Switch to **Real · USDC**: "No zakat through Nisab yet".

### 12. Receipts (`/r/...`)
- [ ] **← Back** returns to where you came from.
- [ ] **View on Solana Explorer** shows the same transaction.
- [ ] **All zakat to this wallet** opens the received page.
- [ ] Change one letter of the signature in the address bar: you get "Not found", with **Look on mainnet**.

### 13. Docs (`/docs`)
- [ ] All 5 pages open from the sidebar: Start here, Method, Payments, For charities, Developers.

### 14. Share images
- [ ] Paste `https://nisab-kappa.vercel.app` into an X draft. The preview card shows "What does your wallet really owe?". Don't post.
- [ ] Paste a receipt link. The card says "Zakat given · 1448 AH" with **no amount**.

---

## Part B · Phone (Android or iPhone)

1. [ ] Open https://nisab-kappa.vercel.app. Nothing scrolls sideways, and the scale and text fit.
2. [ ] Open the menu links and scroll the whole landing page.
3. [ ] **Try the example**: the guide works with taps, and the ledger scrolls sideways inside its box only.
4. [ ] **use a free test wallet** → pay $1 → open the receipt. This is the full flow on a phone, with no app needed.
5. [ ] Open the **Blink** page: you see **Open in Phantom / Open in Solflare**. Tap Phantom; the same page opens inside the Phantom app. Connect and pay $1 (with Phantom on devnet).
6. [ ] Tap **Connect** in the normal browser: the wallet list fits on screen.
7. [ ] Scan your QR from `/give`: it opens your Blink.
8. [ ] Open your **Zakat received** page: the filters stack neatly, and the table scrolls sideways inside its box.
9. [ ] Install it: Chrome menu → **Add to Home screen** (iPhone: Share → **Add to Home Screen**). It opens like an app with the Nisab icon.

---

## Already covered by the automated browser tests

134+ checks run against the live site in real Chrome: every page and link, mobile widths, the APIs, Blink headers, the faucet, test-wallet payments through the app and the Blink, receipts, the received page filters and CSV, multi-wallet, the PDF statement, copy and disconnect.

What a script can't do is sign with **Phantom** or use a **real phone**. That's what Part A steps 7–8 and Part B are for.
