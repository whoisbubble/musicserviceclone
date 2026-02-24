import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';

const DONATE_MIN_AMOUNT_RUB = 10;

type CallbackPayload = {
  id: string;
  amount: number;
  currency: string;
  status: 'CONFIRMED' | 'CANCELED' | 'CHARGEBACK' | string;
  paymentMethod: number;
};

export async function POST(req: Request) {
  const merchantId = req.headers.get('x-merchantid');
  const secret = req.headers.get('x-secret');

  if (merchantId !== process.env.PLATEGA_MERCHANT_ID || secret !== process.env.PLATEGA_SECRET) {
    return NextResponse.json({ ok: false, error: 'forbidden' }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as CallbackPayload | null;
  if (!body?.id) return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 });

  const now = new Date();
  const existing = await prisma.donation.findUnique({ where: { transactionId: body.id } });

  await prisma.donation.upsert({
    where: { transactionId: body.id },
    create: {
      anonId: existing?.anonId ?? null,
      transactionId: body.id,
      amount: body.amount,
      currency: body.currency || 'RUB',
      status: body.status,
      confirmedAt: body.status === 'CONFIRMED' ? now : null,
    },
    update: {
      status: body.status,
      amount: body.amount,
      currency: body.currency || 'RUB',
      confirmedAt: body.status === 'CONFIRMED' ? now : null,
    },
  });

  const qualifies = body.status === 'CONFIRMED' && Number(body.amount) >= DONATE_MIN_AMOUNT_RUB;
  return NextResponse.json({ ok: true, qualifies });
}
