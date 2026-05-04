import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/authOptions';
import { getSessionUserId } from '@/app/lib/auth';
import { prisma } from '@/app/lib/prisma';
import { SUBSCRIPTION_DAYS, SUBSCRIPTION_PRICE_RUB } from '@/app/lib/subscription';

type ProcessResponse = {
  redirect?: string;
  id?: string;
  transactionId?: string;
  transaction?: {
    id?: string;
    transactionId?: string;
  };
};

export async function POST() {
  const session = await getServerSession(authOptions);
  const userId = getSessionUserId(session);
  const email = session?.user?.email ?? null;

  if (!userId || !email) {
    return NextResponse.json({ ok: false, error: 'auth_required' }, { status: 401 });
  }

  const baseUrl = process.env.PLATEGA_BASE_URL;
  const merchantId = process.env.PLATEGA_MERCHANT_ID;
  const secret = process.env.PLATEGA_SECRET;
  const appUrl = process.env.APP_URL;

  if (!baseUrl || !merchantId || !secret || !appUrl) {
    return NextResponse.json({ ok: false, error: 'platega_env_missing' }, { status: 500 });
  }

  const paymentMethod = Number(process.env.PLATEGA_PAYMENT_METHOD ?? '2');
  const amount = SUBSCRIPTION_PRICE_RUB;
  const currency = 'RUB';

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
      description: `BostonCrew subscription - ${amount} RUB / ${SUBSCRIPTION_DAYS} days`,
      return: `${appUrl}/pay/success`,
      failedUrl: `${appUrl}/pay/failed`,
      payload: JSON.stringify({
        type: 'subscription',
        userId,
        email,
        days: SUBSCRIPTION_DAYS,
      }),
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return NextResponse.json({ ok: false, error: 'platega_error', details: text }, { status: 502 });
  }

  const data = (await res.json()) as ProcessResponse;
  if (!data.redirect) {
    return NextResponse.json({ ok: false, error: 'no_redirect' }, { status: 502 });
  }

  const transactionId =
    data.transactionId ?? data.id ?? data.transaction?.transactionId ?? data.transaction?.id;

  if (transactionId) {
    await prisma.payment.upsert({
      where: { transactionId },
      create: {
        userId,
        transactionId,
        status: 'PENDING',
        amount,
        currency,
      },
      update: {
        userId,
        amount,
        currency,
      },
    });
  }

  return NextResponse.json({ ok: true, redirectUrl: data.redirect });
}
