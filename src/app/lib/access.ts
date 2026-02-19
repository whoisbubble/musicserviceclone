import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/authOptions";
import { prisma } from "./prisma";

export async function getUserAccess() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string | undefined;

  if (!userId) return { userId: null, hasAccess: false };

  const ent = await prisma.entitlement.findUnique({
    where: { userId },
  });

  return {
    userId,
    hasAccess: isAccessActive(ent?.accessUntil ?? null),
  };
}

export function isAccessActive(accessUntil?: Date | string | null) {
  if (!accessUntil) return false;

  const until =
    accessUntil instanceof Date
      ? accessUntil
      : new Date(accessUntil);

  return until.getTime() > Date.now();
}

export function addDays(base: Date, days: number) {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}
