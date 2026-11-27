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

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <AccountDashboard
      name={profile?.display_name?.trim() || "Plant Lover"}
      email={user.email || ""}
    />
  );
}