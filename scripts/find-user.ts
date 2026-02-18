import "dotenv/config";
import { prisma } from "../src/app/lib/prisma";

const email = process.argv[2]?.toLowerCase().trim();

if (!email) {
  console.log('Usage: npx tsx scripts/find-user.ts "email"');
  process.exit(1);
}

async function main() {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      entitlement: true,
      payments: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  if (!user) {
    console.log("User not found:", email);
    process.exit(1);
  }

  console.log("Email:", user.email);
  console.log("ID:", user.id);
  console.log("Created:", user.createdAt);
  console.log("Entitlement:", user.entitlement);
  console.log("Last payments:", user.payments);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
