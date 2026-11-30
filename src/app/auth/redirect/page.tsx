import { redirect } from "next/navigation";
import { getCurrentUserRole } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function AuthRedirectPage() {
  const account = await getCurrentUserRole();

  if (!account) {
    redirect("/login");
  }

  if (account.role === "admin") {
    redirect("/admin");
  }

  redirect("/");
}