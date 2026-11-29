import fs from 'fs';
import path from 'path';

export interface PaymentRequestRecord {
  id: string;
  merchantWallet: string;
  recipientLabel: string;
  amountUsdc: number;
  referencePubkey: string;
  solanaPayUrl: string;
  status: 'pending' | 'confirmed';
  txSignature?: string;
  createdAt: string;
}

export interface RemittanceTransferRecord {
  id: string;
  senderWallet: string;
  recipientWallet: string;
  corridorCountry: string;
  payoutPartner: string;
  amountUsdc: number;
  txSignature: string;
  onchainStatus: 'confirmed' | 'pending' | 'failed';
  payoutDemoStatus: 'demonstration_simulated';
  createdAt: string;
}

interface DatabaseSchema {
  paymentRequests: PaymentRequestRecord[];
  remittanceTransfers: RemittanceTransferRecord[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'salampay_db.json');

function ensureDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial: DatabaseSchema = {
      paymentRequests: [],
      remittanceTransfers: [],
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw) as DatabaseSchema;
}

function saveDb(data: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

export function listPaymentRequests(): PaymentRequestRecord[] {
  return ensureDb().paymentRequests;
}

export function addPaymentRequest(
  record: PaymentRequestRecord
): PaymentRequestRecord {
  const db = ensureDb();
  db.paymentRequests.unshift(record);
  saveDb(db);
  return record;
}

export function updatePaymentRequestStatus(
  referencePubkey: string,
  status: 'pending' | 'confirmed',
  txSignature?: string
): PaymentRequestRecord | null {
  const db = ensureDb();
  const idx = db.paymentRequests.findIndex(
    (r) => r.referencePubkey === referencePubkey
  );
  if (idx === -1) return null;
  db.paymentRequests[idx].status = status;
  if (txSignature) {
    db.paymentRequests[idx].txSignature = txSignature;
  }
  saveDb(db);
  return db.paymentRequests[idx];
}

export function listRemittanceTransfers(): RemittanceTransferRecord[] {
  return ensureDb().remittanceTransfers;
}

export function addRemittanceTransfer(
  record: RemittanceTransferRecord
): RemittanceTransferRecord {
  const db = ensureDb();
  db.remittanceTransfers.unshift(record);
  saveDb(db);
  return record;
}
