import "dotenv/config";
import { prisma } from "../src/app/lib/prisma";

async function main() {
  const totalUsers = await prisma.user.count();

  const paidUsers = await prisma.entitlement.count({
    where: { lifetimeAccess: true },
  });

  const totalPayments = await prisma.payment.count();
  const confirmedPayments = await prisma.payment.count({
    where: { status: "CONFIRMED" },
  });

  console.log("Users total:", totalUsers);
  console.log("Users paid:", paidUsers);
  console.log("Payments total:", totalPayments);
  console.log("Payments CONFIRMED:", confirmedPayments);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
