import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

const DONATE_MIN_AMOUNT_RUB = 10;
const CONFIRMED_STATUSES = new Set(['CONFIRMED', 'PAID', 'SUCCESS', 'SUCCEEDED', 'COMPLETED']);

type CallbackPayload = Record<string, unknown> & {
  id?: string | number;
  transactionId?: string | number;
  amount?: number | string;
  currency?: string;
  status?: string;
  payload?: string | { anonId?: string };
  paymentDetails?: {
    amount?: number | string;
    currency?: string;
  };
};

function getAnonId(payload: CallbackPayload['payload']) {
  if (!payload) return null;
  if (typeof payload === 'string') {
    try {
      const parsed = JSON.parse(payload) as { anonId?: string };
      return parsed?.anonId ?? null;
    } catch {
      return null;
    }
  }
  return payload.anonId ?? null;
}

function getHeader(req: Request, ...names: string[]) {
  for (const name of names) {
    const value = req.headers.get(name);
    if (value) return value;
  }
  return null;
}

function getTransactionId(body: CallbackPayload) {
  const raw = body.transactionId ?? body.id;
  if (raw == null) return null;
  return String(raw);
}

function getAmount(body: CallbackPayload) {
  const raw = body.amount ?? body.paymentDetails?.amount;
  const amount = Number(raw);
  return Number.isFinite(amount) ? amount : 0;
}

function getCurrency(body: CallbackPayload) {
  return (body.currency ?? body.paymentDetails?.currency ?? 'RUB').toString();
}

export async function POST(req: Request) {
  const merchantId = getHeader(req, 'x-merchantid', 'x-merchant-id', 'X-MerchantId');
  const secret = getHeader(req, 'x-secret', 'X-Secret');

  if (merchantId !== process.env.PLATEGA_MERCHANT_ID || secret !== process.env.PLATEGA_SECRET) {
    return NextResponse.json({ ok: false, error: 'forbidden' }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as CallbackPayload | null;
  const transactionId = body ? getTransactionId(body) : null;
  if (!body || !transactionId) {
    return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }

  const now = new Date();
  const status = String(body.status ?? 'PENDING').toUpperCase();
  const amount = getAmount(body);
  const currency = getCurrency(body);
  const isConfirmed = CONFIRMED_STATUSES.has(status);
  const storedStatus = isConfirmed ? 'CONFIRMED' : status;
  const anonIdFromPayload = getAnonId(body.payload);
  const existing = await prisma.donation.findUnique({ where: { transactionId } });

  await prisma.donation.upsert({
    where: { transactionId },
    create: {
      anonId: existing?.anonId ?? anonIdFromPayload ?? null,
      transactionId,
      amount,
      currency,
      status: storedStatus,
      confirmedAt: isConfirmed ? now : null,
    },
    update: {
      anonId: existing?.anonId ?? anonIdFromPayload ?? null,
      status: storedStatus,
      amount,
      currency,
      confirmedAt: isConfirmed ? now : null,
    },
  });

  const qualifies = isConfirmed && amount >= DONATE_MIN_AMOUNT_RUB;
  return NextResponse.json({ ok: true, qualifies });
}
