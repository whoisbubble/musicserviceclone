import "dotenv/config";
import { prisma } from "../src/app/lib/prisma";

const take = Math.min(Math.max(Number(process.argv[2] ?? "50"), 1), 500);

async function main() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take,
    select: {
      email: true,
      createdAt: true,
      entitlement: { select: { accessUntil: true, paidAt: true } },
    },
  });

  for (const u of users) {
    const active =
      !!u.entitlement?.accessUntil &&
      new Date(u.entitlement.accessUntil).getTime() > Date.now();

    const status = active ? "ACTIVE" : "INACTIVE";
    const until = u.entitlement?.accessUntil
      ? new Date(u.entitlement.accessUntil).toISOString()
      : "-";
    const paidAt = u.entitlement?.paidAt ? new Date(u.entitlement.paidAt).toISOString() : "-";

    console.log(
      `${status}\t${u.email}\tcreated=${new Date(u.createdAt).toISOString()}\tuntil=${until}\tpaidAt=${paidAt}`
    );
  }

  console.log(`\nTotal printed: ${users.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
