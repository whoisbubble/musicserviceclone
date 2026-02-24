import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/app/lib/prisma';

const DONATE_ANON_COOKIE = 'bc_donate_anon';
const DONATE_AMOUNT_RUB = 100;
const DONATE_MIN_AMOUNT_RUB = 10;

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
  const baseUrl = process.env.PLATEGA_BASE_URL;
  const merchantId = process.env.PLATEGA_MERCHANT_ID;
  const secret = process.env.PLATEGA_SECRET;
  const appUrl = process.env.APP_URL;

  if (!baseUrl || !merchantId || !secret || !appUrl) {
    return NextResponse.json({ ok: false, error: 'platega_env_missing' }, { status: 500 });
  }

  const paymentMethod = Number(process.env.PLATEGA_PAYMENT_METHOD ?? '2');
  const amount = DONATE_AMOUNT_RUB;
  const currency = 'RUB';

  const cookieStore = await cookies();
  const anonId = cookieStore.get(DONATE_ANON_COOKIE)?.value ?? crypto.randomUUID();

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
      description: `Donate - ${amount} RUB`,
      return: `${appUrl}/pay/success`,
      failedUrl: `${appUrl}/pay/failed`,
      payload: JSON.stringify({
        type: 'donate',
        anonId,
        minAmountToHidePulse: DONATE_MIN_AMOUNT_RUB,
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
    try {
      await prisma.donation.upsert({
        where: { transactionId },
        create: {
          anonId,
          transactionId,
          status: 'PENDING',
          amount,
          currency,
        },
        update: {
          anonId,
          amount,
          currency,
        },
      });
    } catch (error) {
      console.error('Failed to persist pending donation, continue checkout:', error);
    }
  }

  const response = NextResponse.json({ ok: true, redirectUrl: data.redirect });
  if (!cookieStore.get(DONATE_ANON_COOKIE)?.value) {
    response.cookies.set(DONATE_ANON_COOKIE, anonId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return response;
}
