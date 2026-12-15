"use client";
import { useMemo } from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import "@solana/wallet-adapter-react-ui/styles.css";

import { RPC } from "@/lib/pay";
import { NisabTestWalletAdapter } from "@/lib/test-wallet";
import { NetworkProvider } from "./Network";
import { TestWalletWatcher } from "./TestWallet";

const endpoint = RPC.mainnet;

export default function Providers({ children }: { children: React.ReactNode }) {
  // Phantom, Solflare, Backpack… are picked up through Wallet Standard; on Android, Mobile Wallet Adapter is added
  // by the wallet adapter itself. The Nisab test wallet is a free devnet wallet for people without one.
  const wallets = useMemo(() => [new NisabTestWalletAdapter()], []);
  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <NetworkProvider>
            {children}
            <TestWalletWatcher />
          </NetworkProvider>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
