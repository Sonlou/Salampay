import { NextResponse } from 'next/server';
import {
  listRemittanceTransfers,
  addRemittanceTransfer,
  RemittanceTransferRecord,
} from '@/lib/db';

export async function GET() {
  try {
    const transfers = listRemittanceTransfers();
    return NextResponse.json({ transfers });
  } catch {
    return NextResponse.json(
      { error: 'Failed to load transfers' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const record: RemittanceTransferRecord = {
      id: crypto.randomUUID(),
      senderWallet: body.senderWallet,
      recipientWallet: body.recipientWallet,
      corridorCountry: body.corridorCountry,
      payoutPartner: body.payoutPartner,
      amountUsdc: Number(body.amountUsdc),
      txSignature: body.txSignature,
      onchainStatus: body.onchainStatus || 'confirmed',
      payoutDemoStatus: 'demonstration_simulated',
      createdAt: new Date().toISOString(),
    };
    const saved = addRemittanceTransfer(record);
    return NextResponse.json({ transfer: saved }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to record transfer' },
      { status: 400 }
    );
  }
}
