import { redirect } from "next/navigation";
import { getUserAccess } from "@/app/lib/access";

export default async function PaidLayout({ children }: { children: React.ReactNode }) {
  const { userId, hasAccess } = await getUserAccess();

  if (!userId) redirect("/login");
  if (!hasAccess) redirect("/pay");

  return <>{children}</>;
}
