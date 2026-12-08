import { redirect } from "next/navigation";
import { getCurrentUserRole } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function AuthRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const checkout = params.next === "/checkout";

  const account = await getCurrentUserRole();

  if (!account) {
    redirect(checkout ? "/login?next=/checkout" : "/login");
  }

  if (account.role === "admin") {
    redirect("/admin");
  }

  redirect(checkout ? "/checkout" : "/");
}
