import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/authOptions";
import { prisma } from "./prisma";

export async function getUserAccess() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string | undefined;

  if (!userId) return { userId: null, hasAccess: false };

  const ent = await prisma.entitlement.findUnique({ where: { userId } });
  return { userId, hasAccess: !!ent?.lifetimeAccess };
}
