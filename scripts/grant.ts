import "dotenv/config";
import { prisma } from "../src/app/lib/prisma";

const email = process.argv[2];
const daysRaw = process.argv[3];

if (!email || !daysRaw) {
  console.error('Usage: npm run grant -- "user@mail.com" 30');
  console.error('       npm run grant -- "user@mail.com" 0   (revoke)');
  process.exit(1);
}

const days = Number(daysRaw);
if (!Number.isFinite(days) || days < 0 || days > 3650) {
  console.error("Days must be a number between 0 and 3650");
  process.exit(1);
}

async function main() {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error("User not found:", email);
    process.exit(2);
  }

  const now = new Date();
  const newUntil = days === 0 ? null : new Date(now.getTime() + days * 86400000);

  await prisma.entitlement.upsert({
    where: { userId: user.id },
    update: { accessUntil: newUntil, paidAt: days === 0 ? null : now },
    create: { userId: user.id, accessUntil: newUntil, paidAt: days === 0 ? null : now },
  });

  console.log(`OK: ${email} -> accessUntil=${newUntil?.toISOString() ?? "null"}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });