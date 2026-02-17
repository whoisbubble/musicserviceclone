import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/authOptions";
import { prisma } from "../../../lib/prisma";

export async function POST() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string | undefined;
  if (!userId) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });

  const ent = await prisma.entitlement.findUnique({ where: { userId } });
  if (ent?.lifetimeAccess) return NextResponse.json({ ok: false, error: "already_paid" }, { status: 400 });

  const baseUrl = process.env.PLATEGA_BASE_URL!;
  const merchantId = process.env.PLATEGA_MERCHANT_ID!;
  const secret = process.env.PLATEGA_SECRET!;
  const appUrl = process.env.APP_URL!;
  const paymentMethod = Number(process.env.PLATEGA_PAYMENT_METHOD ?? "2");

  const amount = Number(process.env.PRICE_RUB ?? "299");

  const currency = "RUB";

  const payload = JSON.stringify({ userId, product: "lifetime_299" });

  const res = await fetch(`${baseUrl}/transaction/process`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-MerchantId": merchantId,
      "X-Secret": secret,
    },
    body: JSON.stringify({
      paymentMethod,
      paymentDetails: { amount, currency },
      description: "Lifetime access — 299 RUB",
      return: `${appUrl}/pay/success`,
      failedUrl: `${appUrl}/pay/failed`,
      payload,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return NextResponse.json({ ok: false, error: "platega_error", details: text }, { status: 502 });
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
      status: data.status ?? "PENDING",
      amount,
      currency,
    },
  });

  return NextResponse.json({ ok: true, redirectUrl: data.redirect });
}
