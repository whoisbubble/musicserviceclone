import "dotenv/config";
import { prisma } from "../src/app/lib/prisma";

const transactionId = process.argv[2]?.trim();
const anonId = process.argv[3]?.trim();
const amountRaw = process.argv[4];
const currency = (process.argv[5] ?? "RUB").toUpperCase();

if (!transactionId || !anonId || !amountRaw) {
  console.log('Usage: npm run add-donation -- "txn_123" "anon_uuid" 100 [RUB]');
  process.exit(1);
}

const amount = Number(amountRaw);
if (!Number.isFinite(amount) || amount <= 0) {
  console.error("Amount must be a positive number");
  process.exit(1);
}

async function main() {
  const now = new Date();

  const donation = await prisma.donation.upsert({
    where: { transactionId },
    create: {
      transactionId,
      anonId,
      amount,
      currency,
      status: "CONFIRMED",
      confirmedAt: now,
    },
    update: {
      anonId,
      amount,
      currency,
      status: "CONFIRMED",
      confirmedAt: now,
    },
  });

  console.log("OK: donation confirmed");
  console.log({
    id: donation.id,
    transactionId: donation.transactionId,
    anonId: donation.anonId,
    amount: donation.amount,
    status: donation.status,
    confirmedAt: donation.confirmedAt?.toISOString(),
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
