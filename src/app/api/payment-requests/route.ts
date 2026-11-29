import { NextResponse } from 'next/server';
import {
  listPaymentRequests,
  addPaymentRequest,
  updatePaymentRequestStatus,
  PaymentRequestRecord,
} from '@/lib/db';

export async function GET() {
  try {
    const items = listPaymentRequests();
    return NextResponse.json({ paymentRequests: items });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to load payment requests' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const record: PaymentRequestRecord = {
      id: crypto.randomUUID(),
      merchantWallet: body.merchantWallet,
      recipientLabel: body.recipientLabel || 'SalamPay Merchant',
      amountUsdc: Number(body.amountUsdc),
      referencePubkey: body.referencePubkey,
      solanaPayUrl: body.solanaPayUrl,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    const saved = addPaymentRequest(record);
    return NextResponse.json({ paymentRequest: saved }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create payment request' },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const updated = updatePaymentRequestStatus(
      body.referencePubkey,
      body.status,
      body.txSignature
    );
    if (!updated) {
      return NextResponse.json(
        { error: 'Payment request not found' },
        { status: 404 }
      );
    }
    return NextResponse.json({ paymentRequest: updated });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update payment request' },
      { status: 400 }
    );
  }
}
