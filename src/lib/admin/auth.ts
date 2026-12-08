import "server-only";

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export function adminResponse(
  body: unknown,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

export async function requireAdminApi() {
  const supabase = await createClient();

  if (!supabase) {
    return {
      ok: false as const,
      response: adminResponse(
        { error: "Database unavailable." },
        503
      ),
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false as const,
      response: adminResponse(
        { error: "Authentication required." },
        401
      ),
    };
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error || profile?.role !== "admin") {
    return {
      ok: false as const,
      response: adminResponse(
        { error: "Administrator access required." },
        403
      ),
    };
  }

  return {
    ok: true as const,
    supabase,
    user,
  };
}
