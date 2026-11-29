'use client';

import React, { useState, useEffect } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { ArrowRightLeft, ExternalLink, Info, ShieldCheck } from 'lucide-react';
import { TARGET_CORRIDORS } from '@/lib/corridors';
import {
  buildUsdcTransferTransaction,
  isValidSolanaAddress,
  getExplorerTxUrl,
} from '@/lib/solana';
import { useNetwork } from '@/components/SolanaProviders';
import type { RemittanceTransferRecord } from '@/lib/db';

export function TransferModule() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction, connected } = useWallet();
  const { network } = useNetwork();

  const [selectedCorridorId, setSelectedCorridorId] = useState(TARGET_CORRIDORS[0].id);
  const [selectedPartner, setSelectedPartner] = useState(
    TARGET_CORRIDORS[0].mobileMoneyRails[0]
  );
  const [recipientWallet, setRecipientWallet] = useState('');
  const [amountUsdc, setAmountUsdc] = useState('25');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [transfers, setTransfers] = useState<RemittanceTransferRecord[]>([]);

  const corridor =
    TARGET_CORRIDORS.find((c) => c.id === selectedCorridorId) || TARGET_CORRIDORS[0];

  useEffect(() => {
    setSelectedPartner(corridor.mobileMoneyRails[0]);
  }, [corridor]);

  useEffect(() => {
    fetch('/api/transfers')
      .then((r) => r.json())
      .then((d) => setTransfers(d.transfers || []))
      .catch(() => {});
  }, []);

  const handleCrossBorderTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connected || !publicKey) {
      setStatusMsg('Please connect your Solana wallet first.');
      return;
    }
    if (!isValidSolanaAddress(recipientWallet.trim())) {
      setStatusMsg('Invalid recipient Solana address.');
      return;
    }
    const amt = parseFloat(amountUsdc);
    if (isNaN(amt) || amt <= 0) {
      setStatusMsg('Enter a valid USDC amount.');
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    try {
      const tx = await buildUsdcTransferTransaction(
        connection,
        publicKey,
        new PublicKey(recipientWallet.trim()),
        amt,
        network
      );
      const signature = await sendTransaction(tx, connection);
      await connection.confirmTransaction(signature, 'confirmed');

      const res = await fetch('/api/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderWallet: publicKey.toBase58(),
          recipientWallet: recipientWallet.trim(),
          corridorCountry: corridor.country,
          payoutPartner: selectedPartner,
          amountUsdc: amt,
          txSignature: signature,
          onchainStatus: 'confirmed',
        }),
      });
      const data = await res.json();
      if (data.transfer) {
        setTransfers((prev) => [data.transfer, ...prev]);
      }
      setStatusMsg(
        `On-chain Devnet USDC settlement confirmed (${signature.slice(0, 12)}...).`
      );
      setRecipientWallet('');
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : 'Transfer failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleCrossBorderTransfer}
          className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
              <ArrowRightLeft className="h-5 w-5 text-emerald-400" />
              Cross-Border USDC Transfer
            </h2>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
              Solana Devnet Settlement
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Destination Corridor
              </label>
              <select
                value={selectedCorridorId}
                onChange={(e) => setSelectedCorridorId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {TARGET_CORRIDORS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.flag} {c.country} ({c.currency})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Local Payout Rail (Demonstration)
              </label>
              <select
                value={selectedPartner}
                onChange={(e) => setSelectedPartner(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {corridor.mobileMoneyRails.map((rail) => (
                  <option key={rail} value={rail}>
                    {rail} (Demo)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Recipient Solana Wallet (or Partner Settlement Address)
            </label>
            <input
              type="text"
              value={recipientWallet}
              onChange={(e) => setRecipientWallet(e.target.value)}
              placeholder="Enter recipient Devnet Solana address..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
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
              value={amountUsdc}
              onChange={(e) => setAmountUsdc(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              required
            />
          </div>

          {statusMsg && (
            <div className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-slate-200">
              {statusMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !connected}
            className="w-full rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {submitting
              ? 'Settling on Solana Devnet...'
              : connected
              ? 'Execute Cross-Border USDC Settlement'
              : 'Connect Wallet to Send'}
          </button>
        </form>

        {/* Fee & Compliance Transparency */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Fee &amp; Regulatory Transparency
          </h3>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">Solana Network Fee</span>
              <span className="font-mono text-emerald-400">
                {corridor.solanaSettlementFee}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">Legacy MSO Cost</span>
              <span className="text-slate-300">{corridor.estimatedLegacyFee}</span>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-amber-200">
              <div className="flex items-center gap-1.5 font-semibold mb-1">
                <Info className="h-3.5 w-3.5" />
                Regulatory &amp; Demo Notice
              </div>
              <p className="leading-relaxed text-amber-200/80">
                {corridor.regulatoryNote}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recorded Transfers */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <h3 className="text-sm font-semibold text-white mb-4">
          Recorded Cross-Border Settlements
        </h3>
        {transfers.length === 0 ? (
          <p className="text-sm text-slate-500">
            No cross-border settlements recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {transfers.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">
                    {t.amountUsdc} USDC
                  </span>{' '}
                  <span className="text-slate-400">
                    → {t.corridorCountry} ({t.payoutPartner})
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
                    On-Chain: {t.onchainStatus}
                  </span>
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-amber-300">
                    Local Payout: Demo
                  </span>
                  <a
                    href={`https://explorer.solana.com/tx/${t.txSignature}?cluster=devnet`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                  >
                    Tx <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
