import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/authOptions';
import { prisma } from '../../../lib/prisma';
import { getSessionUserId } from '../../../lib/auth';

export async function POST() {
  const session = await getServerSession(authOptions);
  const userId = getSessionUserId(session);
  if (!userId) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const ent = await prisma.entitlement.findUnique({ where: { userId } });

  const hasAccess = !!ent?.accessUntil && new Date(ent.accessUntil).getTime() > Date.now();

  if (hasAccess) {
    return NextResponse.json({ ok: false, error: 'already_paid' }, { status: 400 });
  }

  const baseUrl = process.env.PLATEGA_BASE_URL!;
  const merchantId = process.env.PLATEGA_MERCHANT_ID!;
  const secret = process.env.PLATEGA_SECRET!;
  const appUrl = process.env.APP_URL!;
  const paymentMethod = Number(process.env.PLATEGA_PAYMENT_METHOD ?? '2');

  const amount = Number(process.env.PRICE_RUB ?? '299');
  const currency = 'RUB';
  const payload = JSON.stringify({ userId, product: 'sub_30d' });

  const res = await fetch(`${baseUrl}/transaction/process`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-MerchantId': merchantId,
      'X-Secret': secret,
    },
    body: JSON.stringify({
      paymentMethod,
      paymentDetails: { amount, currency },
      description: `MusicAccess - ${amount} RUB / 30 days`,
      return: `${appUrl}/pay/success`,
      failedUrl: `${appUrl}/pay/failed`,
      payload,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return NextResponse.json({ ok: false, error: 'platega_error', details: text }, { status: 502 });
  }

  const data = (await res.json()) as {
    transactionId: string;
    redirect: string;
    status: string;
  };

  await prisma.payment.create({
    data: {
      userId,
      transactionId: data.transactionId,
      status: data.status ?? 'PENDING',
      amount,
      currency,
    },
  });

  return NextResponse.json({ ok: true, redirectUrl: data.redirect });
}

