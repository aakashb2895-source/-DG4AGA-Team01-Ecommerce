import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AccountDashboard from "./account-dashboard";
import "./my-account.css";

export default async function MyAccountPage() {
  const supabase = await createClient();

  if (!supabase) {
    return <p>Account service is currently unavailable.</p>;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "display_name, first_name, last_name, phone, created_at, role"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) {
    return <p>Unable to load your profile. Please try again.</p>;
  }

  if (profile.role === "admin") {
    redirect("/admin");
  }

  if (profile.role !== "customer") {
    return <p>Unable to verify your account permissions.</p>;
  }

  return (
    <AccountDashboard
      name={
        profile.first_name?.trim() ||
        profile.display_name?.trim() ||
        "Plant Lover"
      }
      email={user.email || ""}
      profile={{
        first_name: profile.first_name || "",
        last_name: profile.last_name || "",
        phone: profile.phone || "",
        created_at: profile.created_at || "",
      }}
    />
  );
}
