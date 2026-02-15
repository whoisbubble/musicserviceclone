import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

type CallbackPayload = {
  id: string; // transactionId
  amount: number;
  currency: string;
  status: "CONFIRMED" | "CANCELED" | "CHARGEBACK" | string;
  paymentMethod: number;
};

export async function POST(req: Request) {
  // Platega auth via headers
  const merchantId = req.headers.get("x-merchantid");
  const secret = req.headers.get("x-secret");

  if (merchantId !== process.env.PLATEGA_MERCHANT_ID || secret !== process.env.PLATEGA_SECRET) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as CallbackPayload | null;
  if (!body?.id) return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });

  const payment = await prisma.payment.findUnique({ where: { transactionId: body.id } });
  if (!payment) return NextResponse.json({ ok: false, error: "payment_not_found" }, { status: 404 });

  await prisma.payment.update({
    where: { transactionId: body.id },
    data: {
      status: body.status,
      confirmedAt: body.status === "CONFIRMED" ? new Date() : undefined,
    },
  });

  if (body.status === "CONFIRMED") {
    await prisma.entitlement.upsert({
      where: { userId: payment.userId },
      update: { lifetimeAccess: true, paidAt: new Date() },
      create: { userId: payment.userId, lifetimeAccess: true, paidAt: new Date() },
    });
  }

  return new NextResponse(null, { status: 200 });
}
