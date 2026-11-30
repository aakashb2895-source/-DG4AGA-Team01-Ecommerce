import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getCurrentUserRole() {
  const supabase = await createClient();

  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (
    error ||
    !profile ||
    !["customer", "admin"].includes(profile.role)
  ) {
    return null;
  }

  return {
    user,
    role: profile.role as "customer" | "admin",
  };
}

export async function requireAdmin() {
  const account = await getCurrentUserRole();

  if (!account) {
    redirect("/login");
  }

  if (account.role !== "admin") {
    redirect("/my-account");
  }

  return account;
}