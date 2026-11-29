'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { QRCodeSVG } from 'qrcode.react';
import {
  Wallet,
  Send,
  Download,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  AlertCircle,
  LogOut,
  TrendingUp,
  Clock,
  Link2,
} from 'lucide-react';
import {
  getSolBalance,
  getUsdcBalance,
  buildUsdcTransferTransaction,
  getRecentTransactions,
  isValidSolanaAddress,
  getExplorerTxUrl,
  getRpcEndpoint,
  OnChainTxSummary,
} from '@/lib/solana';
import { Connection, PublicKey as SolPublicKey } from '@solana/web3.js';
import {
  connectEvmWallet,
  fetchEvmBalances,
  getTrustEvmProvider,
  EVM_CHAIN_NAMES,
} from '@/lib/evm';
import { useNetwork } from '@/components/SolanaProviders';

interface LivePrices {
  SOL: number | null;
  ETH: number | null;
  USDT: number | null;
  USDC: number | null;
}

export function WalletModule() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction, connected, wallet, disconnect } =
    useWallet();
  const { network } = useNetwork();

  // Solana Mainnet Portfolio balance (always fetched from Solana Mainnet-Beta)
  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [txHistory, setTxHistory] = useState<OnChainTxSummary[]>([]);
  const [solLoading, setSolLoading] = useState(false);
  const [solError, setSolError] = useState<string | null>(null);

  // EVM (Ethereum) state & balances
  const [evmAddress, setEvmAddress] = useState<string | null>(null);
  const [evmChainId, setEvmChainId] = useState<string | null>(null);
  const [evmProviderName, setEvmProviderName] = useState<string>('Trust Wallet');
  const [ethBalance, setEthBalance] = useState<number | null>(null);
  const [ethUsdtBalance, setEthUsdtBalance] = useState<number | null>(null);
  const [evmLoading, setEvmLoading] = useState(false);
  const [evmError, setEvmError] = useState<string | null>(null);

  // Live prices
  const [prices, setPrices] = useState<LivePrices>({
    SOL: null,
    ETH: null,
    USDT: null,
    USDC: null,
  });
  const [priceError, setPriceError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  // Send / Airdrop state
  const [airdropping, setAirdropping] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [sending, setSending] = useState(false);
  const [txResult, setTxResult] = useState<{
    type: 'success' | 'error';
    message: string;
    signature?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchPrices = useCallback(async () => {
    setPriceError(null);
    try {
      const res = await fetch('/api/prices');
      const data = await res.json();
      if (!res.ok || data.error) {
        setPriceError(data.error || 'Failed to fetch live token prices.');
        return;
      }
      setPrices(data.prices);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch {
      setPriceError('Unable to reach price API.');
    }
  }, []);

  const refreshSolana = useCallback(async () => {
    if (!publicKey) return;
    setSolLoading(true);
    setSolError(null);
    try {
      const mainnetConn = new Connection(
        getRpcEndpoint('mainnet-beta'),
        'confirmed'
      );
      const [sol, txs] = await Promise.all([
        getSolBalance(mainnetConn, publicKey),
        getRecentTransactions(connection, publicKey, 8),
      ]);
      setSolBalance(sol);
      setTxHistory(txs);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err: unknown) {
      setSolBalance(null);
      setSolError(
        err instanceof Error
          ? `Solana Mainnet RPC Error: ${err.message}`
          : 'Failed to fetch SOL balance from Solana Mainnet.'
      );
    } finally {
      setSolLoading(false);
    }
  }, [connection, publicKey]);

  const refreshEvm = useCallback(async () => {
    if (!evmAddress || !evmChainId) return;
    const { provider } = getTrustEvmProvider();
    if (!provider) return;
    setEvmLoading(true);
    setEvmError(null);
    const res = await fetchEvmBalances(provider, evmAddress, evmChainId);
    setEthBalance(res.ethBalance);
    setEthUsdtBalance(res.usdtBalance);
    if (res.error) setEvmError(res.error);
    setLastUpdated(new Date().toLocaleTimeString());
    setEvmLoading(false);
  }, [evmAddress, evmChainId]);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchPrices(), refreshSolana(), refreshEvm()]);
  }, [fetchPrices, refreshSolana, refreshEvm]);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  useEffect(() => {
    if (connected && publicKey) {
      refreshSolana();
    } else {
      setSolBalance(null);
      setTxHistory([]);
      setSolError(null);
    }
  }, [connected, publicKey, refreshSolana]);

  useEffect(() => {
    if (evmAddress && evmChainId) {
      refreshEvm();
    }
  }, [evmAddress, evmChainId, refreshEvm]);

  const handleConnectEvm = async () => {
    setEvmError(null);
    try {
      const res = await connectEvmWallet();
      setEvmAddress(res.address);
      setEvmChainId(res.chainId);
      setEvmProviderName(res.providerName);
    } catch (err: unknown) {
      setEvmError(
        err instanceof Error ? err.message : 'Failed to connect EVM wallet.'
      );
    }
  };

  const handleDisconnectEvm = () => {
    setEvmAddress(null);
    setEvmChainId(null);
    setEthBalance(null);
    setEthUsdtBalance(null);
    setEvmError(null);
  };

  const handleAirdrop = async () => {
    if (!publicKey || network !== 'devnet') return;
    setAirdropping(true);
    setTxResult(null);
    try {
      const sig = await connection.requestAirdrop(
        publicKey,
        1 * LAMPORTS_PER_SOL
      );
      await connection.confirmTransaction(sig, 'confirmed');
      setTxResult({
        type: 'success',
        message: '1 Devnet SOL airdropped for transaction fees.',
        signature: sig,
      });
      await refreshSolana();
    } catch (err: unknown) {
      setTxResult({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Devnet airdrop rate-limited. Try faucet.solana.com.',
      });
    } finally {
      setAirdropping(false);
    }
  };

  const handleSendUsdc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publicKey) return;
    setTxResult(null);

    if (!isValidSolanaAddress(recipient.trim())) {
      setTxResult({ type: 'error', message: 'Invalid Solana recipient address.' });
      return;
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setTxResult({ type: 'error', message: 'Enter a valid USDC amount.' });
      return;
    }

    setSending(true);
    try {
      const tx = await buildUsdcTransferTransaction(
        connection,
        publicKey,
        new PublicKey(recipient.trim()),
        numAmount,
        network
      );
      const signature = await sendTransaction(tx, connection);
      await connection.confirmTransaction(signature, 'confirmed');
      setTxResult({
        type: 'success',
        message: `Sent ${numAmount} USDC on Solana ${
          network === 'mainnet-beta' ? 'Mainnet' : 'Devnet'
        }.`,
        signature,
      });
      setRecipient('');
      setAmount('');
      await refreshSolana();
    } catch (err: unknown) {
      setTxResult({
        type: 'error',
        message: err instanceof Error ? err.message : 'USDC transfer failed.',
      });
    } finally {
      setSending(false);
    }
  };

  const copyAddress = (addr: string) => {
    navigator.clipboard.writeText(addr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Portfolio Valuation: strictly Solana Mainnet SOL + Ethereum Mainnet USDT (ERC-20)
  const solUsd =
    solBalance !== null && prices.SOL !== null
      ? solBalance * prices.SOL
      : null;
  const ethUsdtUsd =
    evmChainId === '0x1' && ethUsdtBalance !== null && prices.USDT !== null
      ? ethUsdtBalance * prices.USDT
      : null;

  const totalPortfolioUsd = (solUsd ?? 0) + (ethUsdtUsd ?? 0);

  const anyLoading = solLoading || evmLoading;

  return (
    <div className="space-y-6">
      {/* Portfolio Summary Header */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              Total Multi-Chain Portfolio Value (Mainnet USD)
            </div>
            <div className="mt-2 text-4xl font-bold tracking-tight text-white">
              ${totalPortfolioUsd.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Includes Solana Mainnet SOL + Ethereum Mainnet USDT (ERC-20).
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <button
              onClick={refreshAll}
              disabled={anyLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${anyLoading ? 'animate-spin' : ''}`}
              />
              {anyLoading ? 'Refreshing...' : 'Refresh All'}
            </button>
            {lastUpdated && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <Clock className="h-3 w-3" /> Last updated: {lastUpdated}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Error Banners */}
      {(priceError || solError || evmError) && (
        <div className="space-y-2">
          {[priceError, solError, evmError].filter(Boolean).map((err, i) => (
            <div
              key={i}
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      {/* Chain Connection Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Solana Connection */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white">
              Solana Network ({network === 'mainnet-beta' ? 'Mainnet' : 'Devnet'})
            </span>
            {connected && publicKey ? (
              <button
                onClick={() => disconnect()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
              >
                <LogOut className="h-3 w-3" /> Disconnect
              </button>
            ) : (
              <span className="text-xs text-slate-500">
                Use header button to connect
              </span>
            )}
          </div>
          {connected && publicKey ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-300">
                {wallet?.adapter.name || 'Solana Wallet'}
              </span>
              <span className="font-mono text-slate-300 truncate">
                {publicKey.toBase58()}
              </span>
              <button
                onClick={() => copyAddress(publicKey.toBase58())}
                className="text-slate-400 hover:text-white"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Connect Trust Wallet, Phantom, or Solflare to read SOL &amp; SPL
              holdings.
            </p>
          )}
        </div>

        {/* Ethereum / EVM Connection */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white">
              Ethereum / EVM (
              {evmChainId
                ? EVM_CHAIN_NAMES[evmChainId] || `Chain ${evmChainId}`
                : 'Not Connected'}
              )
            </span>
            {evmAddress ? (
              <button
                onClick={handleDisconnectEvm}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
              >
                <LogOut className="h-3 w-3" /> Disconnect
              </button>
            ) : (
              <button
                onClick={handleConnectEvm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400"
              >
                <Link2 className="h-3.5 w-3.5" /> Connect Trust EVM
              </button>
            )}
          </div>
          {evmAddress ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 font-medium text-indigo-300">
                {evmProviderName}
              </span>
              <span className="font-mono text-slate-300 truncate">
                {evmAddress}
              </span>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Connect Trust Wallet EVM to read ETH &amp; Ethereum-based USDT
              holdings.
            </p>
          )}
        </div>
      </div>

      {/* Asset Breakdown Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <h3 className="text-sm font-semibold text-white mb-4">
          Multi-Chain Asset Holdings
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-3 font-medium">Asset</th>
                <th className="pb-3 font-medium">Network</th>
                <th className="pb-3 font-medium text-right">Balance</th>
                <th className="pb-3 font-medium text-right">Live Price</th>
                <th className="pb-3 font-medium text-right">USD Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {/* SOL (Solana Mainnet) */}
              <tr>
                <td className="py-3 font-semibold text-white">SOL</td>
                <td className="py-3 text-slate-400">Solana Mainnet</td>
                <td className="py-3 text-right font-mono text-white">
                  {solBalance === null ? (
                    <span className="text-slate-500">Unavailable</span>
                  ) : (
                    solBalance.toFixed(4)
                  )}
                </td>
                <td className="py-3 text-right font-mono text-slate-300">
                  {prices.SOL !== null ? `$${prices.SOL.toFixed(2)}` : '—'}
                </td>
                <td className="py-3 text-right font-mono font-semibold text-emerald-400">
                  {solUsd !== null ? `$${solUsd.toFixed(2)}` : '—'}
                </td>
              </tr>

              {/* Ethereum USDT (ERC-20) */}
              <tr>
                <td className="py-3 font-semibold text-white">USDT (ERC-20)</td>
                <td className="py-3 text-slate-400">
                  {evmChainId === '0x1'
                    ? 'Ethereum Mainnet'
                    : evmChainId
                    ? `Unsupported (${EVM_CHAIN_NAMES[evmChainId] || evmChainId})`
                    : 'Ethereum Mainnet'}
                </td>
                <td className="py-3 text-right font-mono text-white">
                  {ethUsdtBalance === null ? (
                    <span className="text-slate-500">Unavailable</span>
                  ) : (
                    ethUsdtBalance.toFixed(2)
                  )}
                </td>
                <td className="py-3 text-right font-mono text-slate-300">
                  {prices.USDT !== null ? `$${prices.USDT.toFixed(2)}` : '—'}
                </td>
                <td className="py-3 text-right font-mono font-semibold text-emerald-400">
                  {ethUsdtUsd !== null ? `$${ethUsdtUsd.toFixed(2)}` : '—'}
                </td>
              </tr>

            </tbody>
          </table>
        </div>
      </div>

      {txResult && (
        <div
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            txResult.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
              : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex-1">
            <p>{txResult.message}</p>
            {txResult.signature && (
              <a
                href={getExplorerTxUrl(txResult.signature, network)}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 font-mono text-xs underline"
              >
                View on Solana Explorer <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Existing SalamPay Send / Receive & Devnet Airdrop */}
      {connected && publicKey && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSendUsdc}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-semibold">
                <Send className="h-4 w-4 text-emerald-400" />
                Send USDC ({network === 'mainnet-beta' ? 'Mainnet' : 'Devnet'})
              </div>
              {network === 'devnet' && (
                <button
                  type="button"
                  onClick={handleAirdrop}
                  disabled={airdropping}
                  className="rounded-lg bg-emerald-600/20 px-2.5 py-1 text-xs font-medium text-emerald-400 hover:bg-emerald-600/30 disabled:opacity-50"
                >
                  {airdropping ? 'Airdropping...' : '+ Airdrop 1 Devnet SOL'}
                </button>
              )}
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Recipient Solana Address
              </label>
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="Enter base58 Solana public key..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Amount (USDC)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="10.00"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {sending ? 'Confirming on Solana...' : 'Send USDC'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col items-center justify-center text-center">
            <div className="flex items-center gap-2 text-white font-semibold mb-4 self-start">
              <Download className="h-4 w-4 text-emerald-400" />
              Receive on Solana
            </div>
            <div className="rounded-xl bg-white p-3">
              <QRCodeSVG value={publicKey.toBase58()} size={140} />
            </div>
            <p className="mt-3 font-mono text-xs text-slate-400 break-all">
              {publicKey.toBase58()}
            </p>
          </div>
        </div>
      )}

      {/* Recent Solana Transactions */}
      {connected && publicKey && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h3 className="text-sm font-semibold text-white mb-4">
            Recent Solana Transactions (
            {network === 'mainnet-beta' ? 'Mainnet-Beta' : 'Devnet'} RPC)
          </h3>
          {txHistory.length === 0 ? (
            <p className="text-sm text-slate-500">
              No recent transactions found for this wallet.
            </p>
          ) : (
            <div className="space-y-2">
              {txHistory.map((tx) => (
                <div
                  key={tx.signature}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs"
                >
                  <div className="font-mono text-slate-300">
                    {tx.signature.slice(0, 16)}...{tx.signature.slice(-12)}
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2 py-0.5 font-medium ${
                        tx.err
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {tx.err ? 'Failed' : tx.confirmationStatus || 'Confirmed'}
                    </span>
                    <a
                      href={getExplorerTxUrl(tx.signature, network)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                    >
                      Explorer <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
