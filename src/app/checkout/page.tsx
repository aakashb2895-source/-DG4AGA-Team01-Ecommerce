import { redirect } from "next/navigation";
import { getCurrentUserRole } from "@/lib/auth/server";
import CheckoutForm from "./checkout-form";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const account = await getCurrentUserRole();

  if (!account) {
    redirect("/login?next=/checkout");
  }

  if (account.role === "admin") {
    redirect("/admin");
  }

  return <CheckoutForm />;
}
