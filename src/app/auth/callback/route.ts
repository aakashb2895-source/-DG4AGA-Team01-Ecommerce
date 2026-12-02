

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/";

  // Only allow safe internal destinations.
  const allowedDestinations = ["/", "/reset-password", "/my-account", "/checkout"];

  const destination = allowedDestinations.includes(next)
    ? next
    : "/";

  if (!code) {
    const errorDestination =
      destination === "/reset-password"
        ? "/forgot-password?error=invalid_link"
        : "/login?error=invalid_link";

    return NextResponse.redirect(
      new URL(errorDestination, origin)
    );
  }

  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.redirect(
      new URL("/login?error=configuration", origin)
    );
  }

  const { error } =
    await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    const errorDestination =
      destination === "/reset-password"
        ? "/forgot-password?error=expired_link"
        : "/login?error=confirmation_failed";

    return NextResponse.redirect(
      new URL(errorDestination, origin)
    );
  }

  return NextResponse.redirect(
    new URL(destination, origin)
  );
}
