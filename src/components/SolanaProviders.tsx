'use client';

import React, { createContext, useContext, useMemo, useState, useCallback } from 'react';
import {
  ConnectionProvider,
  WalletProvider,
} from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { WalletError } from '@solana/wallet-adapter-base';
import {
  PhantomWalletAdapter,
  SolflareWalletAdapter,
  TrustWalletAdapter,
} from '@solana/wallet-adapter-wallets';
import { getRpcEndpoint, SolanaNetworkType } from '@/lib/solana';

import '@solana/wallet-adapter-react-ui/styles.css';

interface NetworkContextValue {
  network: SolanaNetworkType;
  setNetwork: (network: SolanaNetworkType) => void;
  endpoint: string;
  walletError: string | null;
  clearWalletError: () => void;
}

const NetworkContext = createContext<NetworkContextValue>({
  network: 'devnet',
  setNetwork: () => {},
  endpoint: getRpcEndpoint('devnet'),
  walletError: null,
  clearWalletError: () => {},
});

export function useNetwork() {
  return useContext(NetworkContext);
}

export function SolanaProviders({ children }: { children: React.ReactNode }) {
  const [network, setNetwork] = useState<SolanaNetworkType>('devnet');
  const [walletError, setWalletError] = useState<string | null>(null);

  const endpoint = useMemo(() => getRpcEndpoint(network), [network]);

  // Explicit adapters for Phantom, Solflare, and Trust Wallet alongside Wallet Standard discovery
  const wallets = useMemo(
    () => [
      new TrustWalletAdapter(),
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
    ],
    []
  );

  const handleWalletError = useCallback((error: WalletError) => {
    const msg = error.message || 'Wallet connection error occurred.';
    setWalletError(msg);
  }, []);

  const clearWalletError = useCallback(() => setWalletError(null), []);

  return (
    <NetworkContext.Provider
      value={{
        network,
        setNetwork,
        endpoint,
        walletError,
        clearWalletError,
      }}
    >
      <ConnectionProvider endpoint={endpoint}>
        <WalletProvider
          wallets={wallets}
          autoConnect
          onError={handleWalletError}
        >
          <WalletModalProvider>{children}</WalletModalProvider>
        </WalletProvider>
      </ConnectionProvider>
    </NetworkContext.Provider>
  );
}
