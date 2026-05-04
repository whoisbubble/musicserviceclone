import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { addDays } from '@/app/lib/access';
import { SUBSCRIPTION_DAYS } from '@/app/lib/subscription';

const DONATE_MIN_AMOUNT_RUB = 10;
const CONFIRMED_STATUSES = new Set(['CONFIRMED', 'PAID', 'SUCCESS', 'SUCCEEDED', 'COMPLETED']);

type CallbackPayload = Record<string, unknown> & {
  id?: string | number;
  transactionId?: string | number;
  amount?: number | string;
  currency?: string;
  status?: string;
  payload?: string | { anonId?: string; userId?: string; type?: string; days?: number };
  paymentDetails?: {
    amount?: number | string;
    currency?: string;
  };
};

type ParsedPayload = {
  anonId?: string;
  userId?: string;
  type?: string;
  days?: number;
};

function getPayloadMeta(payload: CallbackPayload['payload']): ParsedPayload | null {
  if (!payload) return null;
  if (typeof payload === 'string') {
    try {
      return JSON.parse(payload) as ParsedPayload;
    } catch {
      return null;
    }
  }
  return payload;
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

async function handleDonation(transactionId: string, body: CallbackPayload, isConfirmed: boolean) {
  const now = new Date();
  const status = String(body.status ?? 'PENDING').toUpperCase();
  const amount = getAmount(body);
  const currency = getCurrency(body);
  const storedStatus = isConfirmed ? 'CONFIRMED' : status;
  const payloadMeta = getPayloadMeta(body.payload);
  const anonId = payloadMeta?.anonId ?? null;
  const existing = await prisma.donation.findUnique({ where: { transactionId } });

  await prisma.donation.upsert({
    where: { transactionId },
    create: {
      anonId: existing?.anonId ?? anonId,
      transactionId,
      amount,
      currency,
      status: storedStatus,
      confirmedAt: isConfirmed ? now : null,
    },
    update: {
      anonId: existing?.anonId ?? anonId,
      status: storedStatus,
      amount,
      currency,
      confirmedAt: isConfirmed ? now : null,
    },
  });

  const qualifies = isConfirmed && amount >= DONATE_MIN_AMOUNT_RUB;
  return NextResponse.json({ ok: true, qualifies });
}

async function handleSubscription(transactionId: string, body: CallbackPayload, isConfirmed: boolean) {
  const now = new Date();
  const status = String(body.status ?? 'PENDING').toUpperCase();
  const amount = getAmount(body);
  const currency = getCurrency(body);
  const storedStatus = isConfirmed ? 'CONFIRMED' : status;
  const payloadMeta = getPayloadMeta(body.payload);
  const userId = payloadMeta?.userId;
  const daysRaw = Number(payloadMeta?.days ?? SUBSCRIPTION_DAYS);
  const days = Number.isFinite(daysRaw) && daysRaw > 0 ? daysRaw : SUBSCRIPTION_DAYS;

  if (!userId) {
    return NextResponse.json({ ok: false, error: 'user_missing' }, { status: 400 });
  }

  await prisma.payment.upsert({
    where: { transactionId },
    create: {
      userId,
      transactionId,
      amount,
      currency,
      status: storedStatus,
      confirmedAt: isConfirmed ? now : null,
    },
    update: {
      status: storedStatus,
      amount,
      currency,
      confirmedAt: isConfirmed ? now : null,
    },
  });

  if (isConfirmed) {
    const entitlement = await prisma.entitlement.findUnique({ where: { userId } });
    const base =
      entitlement?.accessUntil && entitlement.accessUntil.getTime() > now.getTime()
        ? entitlement.accessUntil
        : now;
    const accessUntil = addDays(base, days);

    await prisma.entitlement.upsert({
      where: { userId },
      create: {
        userId,
        accessUntil,
        paidAt: now,
      },
      update: {
        accessUntil,
        paidAt: now,
      },
    });
  }

  return NextResponse.json({ ok: true, subscription: true, confirmed: isConfirmed });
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

  const status = String(body.status ?? 'PENDING').toUpperCase();
  const isConfirmed = CONFIRMED_STATUSES.has(status);
  const payloadMeta = getPayloadMeta(body.payload);
  const type = payloadMeta?.type ?? 'donate';

  if (type === 'subscription') {
    return handleSubscription(transactionId, body, isConfirmed);
  }

  return handleDonation(transactionId, body, isConfirmed);
}
