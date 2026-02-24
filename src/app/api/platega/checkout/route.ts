import { NextResponse } from 'next/server';

export async function POST() {
  const baseUrl = process.env.PLATEGA_BASE_URL;
  const merchantId = process.env.PLATEGA_MERCHANT_ID;
  const secret = process.env.PLATEGA_SECRET;
  const appUrl = process.env.APP_URL;

  if (!baseUrl || !merchantId || !secret || !appUrl) {
    return NextResponse.json({ ok: false, error: 'platega_env_missing' }, { status: 500 });
  }

  const paymentMethod = Number(process.env.PLATEGA_PAYMENT_METHOD ?? '2');
  const amount = 100;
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
      description: `Donate - ${amount} RUB`,
      return: `${appUrl}/pay/success`,
      failedUrl: `${appUrl}/pay/failed`,
      payload: JSON.stringify({ type: 'donate_100' }),
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return NextResponse.json({ ok: false, error: 'platega_error', details: text }, { status: 502 });
  }

  const data = (await res.json()) as {
    redirect?: string;
  };

  if (!data.redirect) {
    return NextResponse.json({ ok: false, error: 'no_redirect' }, { status: 502 });
  }

  return NextResponse.json({ ok: true, redirectUrl: data.redirect });
}
