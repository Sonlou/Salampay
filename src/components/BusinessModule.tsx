'use client';

import React, { useState, useEffect } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Keypair, PublicKey } from '@solana/web3.js';
import { QRCodeSVG } from 'qrcode.react';
import { Store, QrCode, CheckCircle2, RefreshCw, Copy, Check } from 'lucide-react';
import {
  getUsdcMint,
  verifySolanaPayReference,
  encodeSolanaPayUrl,
} from '@/lib/solana';
import { useNetwork } from '@/components/SolanaProviders';
import type { PaymentRequestRecord } from '@/lib/db';

export function BusinessModule() {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const { network } = useNetwork();

  const [label, setLabel] = useState('Addis Freelance Studio');
  const [amount, setAmount] = useState('15');
  const [message, setMessage] = useState('Invoice #104 - Web Design');
  const [requests, setRequests] = useState<PaymentRequestRecord[]>([]);
  const [activeRequest, setActiveRequest] = useState<PaymentRequestRecord | null>(
    null
  );
  const [verifying, setVerifying] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    fetch('/api/payment-requests')
      .then((r) => r.json())
      .then((d) => {
        const list = d.paymentRequests || [];
        setRequests(list);
        if (list.length > 0) setActiveRequest(list[0]);
      })
      .catch(() => {});
  }, []);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connected || !publicKey) return;

    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) return;

    const reference = (await Keypair.generate()).publicKey;
    const url = encodeSolanaPayUrl({
      recipient: publicKey,
      amount: amt,
      splToken: getUsdcMint(network),
      reference,
      label: label.trim() || 'SalamPay Merchant',
      message: message.trim() || 'SalamPay Payment',
    });

    const res = await fetch('/api/payment-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchantWallet: publicKey.toBase58(),
        recipientLabel: label.trim(),
        amountUsdc: amt,
        referencePubkey: reference.toBase58(),
        solanaPayUrl: url.toString(),
      }),
    });
    const data = await res.json();
    if (data.paymentRequest) {
      setRequests((prev) => [data.paymentRequest, ...prev]);
      setActiveRequest(data.paymentRequest);
    }
  };

  const handleVerifyOnChain = async (req: PaymentRequestRecord) => {
    setVerifying(req.referencePubkey);
    try {
      const sig = await verifySolanaPayReference(
        connection,
        new PublicKey(req.referencePubkey)
      );
      if (sig) {
        const res = await fetch('/api/payment-requests', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            referencePubkey: req.referencePubkey,
            status: 'confirmed',
            txSignature: sig,
          }),
        });
        const data = await res.json();
        if (data.paymentRequest) {
          setRequests((prev) =>
            prev.map((item) =>
              item.referencePubkey === req.referencePubkey
                ? data.paymentRequest
                : item
            )
          );
          if (activeRequest?.referencePubkey === req.referencePubkey) {
            setActiveRequest(data.paymentRequest);
          }
        }
      }
    } finally {
      setVerifying(null);
    }
  };

  const copyPayUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Generator */}
        <form
          onSubmit={handleCreateRequest}
          className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-lg font-semibold text-white">
            <Store className="h-5 w-5 text-emerald-400" />
            Create Solana Pay Request
          </div>
          <p className="text-xs text-slate-400">
            Generate a real <span className="font-mono">solana:</span> payment
            link and QR code for USDC on Devnet with a unique on-chain{' '}
            <span className="font-mono">reference</span> key.
          </p>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Business / Freelancer Name
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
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
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Memo / Invoice Description
            </label>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={!connected}
            className="w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {connected
              ? 'Generate Payment Link & QR'
              : 'Connect Merchant Wallet First'}
          </button>
        </form>

        {/* Active QR */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col items-center justify-center text-center">
          {activeRequest ? (
            <>
              <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
                <QrCode className="h-4 w-4 text-emerald-400" />
                {activeRequest.recipientLabel} — {activeRequest.amountUsdc} USDC
              </div>
              <div className="rounded-xl bg-white p-3">
                <QRCodeSVG value={activeRequest.solanaPayUrl} size={170} />
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2">
                <span className="font-mono text-xs text-slate-300 truncate max-w-[240px]">
                  {activeRequest.solanaPayUrl}
                </span>
                <button
                  onClick={() => copyPayUrl(activeRequest.solanaPayUrl)}
                  className="text-slate-400 hover:text-white"
                  title="Copy Solana Pay URL"
                >
                  {copiedUrl ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    activeRequest.status === 'confirmed'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {activeRequest.status === 'confirmed'
                    ? 'Confirmed On-Chain'
                    : 'Awaiting Payment'}
                </span>
                {activeRequest.status === 'pending' && (
                  <button
                    onClick={() => handleVerifyOnChain(activeRequest)}
                    disabled={verifying === activeRequest.referencePubkey}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-white hover:bg-slate-700"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${
                        verifying === activeRequest.referencePubkey
                          ? 'animate-spin'
                          : ''
                      }`}
                    />
                    Verify on RPC
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-500">
              Generate a payment request to preview its Solana Pay QR code.
            </div>
          )}
        </div>
      </div>

      {/* Merchant Requests List */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <h3 className="text-sm font-semibold text-white mb-4">
          Merchant Payment Requests
        </h3>
        {requests.length === 0 ? (
          <p className="text-sm text-slate-500">No payment requests created yet.</p>
        ) : (
          <div className="space-y-2">
            {requests.map((r) => (
              <div
                key={r.id}
                onClick={() => setActiveRequest(r)}
                className="cursor-pointer flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs hover:border-slate-700"
              >
                <div>
                  <span className="font-semibold text-white">
                    {r.recipientLabel}
                  </span>{' '}
                  <span className="text-emerald-400 font-mono">
                    {r.amountUsdc} USDC
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
                      r.status === 'confirmed'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {r.status === 'confirmed' && (
                      <CheckCircle2 className="h-3 w-3" />
                    )}
                    {r.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
