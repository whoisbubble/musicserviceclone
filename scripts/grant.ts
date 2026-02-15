import "dotenv/config";
import { prisma } from "../src/app/lib/prisma";

const email = process.argv[2]?.toLowerCase().trim();
const value = process.argv[3] === "true";

if (!email) {
  console.log("Usage: node scripts/grant.ts <email> <true|false>");
  process.exit(1);
}

async function main() {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.log("User not found:", email);
    process.exit(1);
  }

  await prisma.entitlement.upsert({
    where: { userId: user.id },
    update: { lifetimeAccess: value, paidAt: value ? new Date() : null },
    create: { userId: user.id, lifetimeAccess: value, paidAt: value ? new Date() : null },
  });

  console.log(`OK: ${email} lifetimeAccess=${value}`);
}

main().finally(() => prisma.$disconnect());
