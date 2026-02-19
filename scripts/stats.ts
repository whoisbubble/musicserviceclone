import "dotenv/config";
import { prisma } from "../src/app/lib/prisma";

async function main() {
  const totalUsers = await prisma.user.count();

  const now = new Date();

  const activeUsers = await prisma.entitlement.count({
    where: { accessUntil: { gt: now } },
  });

  const everPaidUsers = await prisma.entitlement.count({
    where: { paidAt: { not: null } },
  });

  const totalPayments = await prisma.payment.count();
  const confirmedPayments = await prisma.payment.count({
    where: { status: "CONFIRMED" },
  });

  console.log("Users total:", totalUsers);
  console.log("Users active (accessUntil > now):", activeUsers);
  console.log("Users ever paid (paidAt not null):", everPaidUsers);
  console.log("Payments total:", totalPayments);
  console.log("Payments CONFIRMED:", confirmedPayments);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
