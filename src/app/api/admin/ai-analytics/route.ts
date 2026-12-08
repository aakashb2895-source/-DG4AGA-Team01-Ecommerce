import {
  requireAdminApi,
  adminResponse,
} from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  const url = new URL(request.url);

  const days = Number(
    url.searchParams.get("days") || "30"
  );

  if (![7, 30, 90, 365].includes(days)) {
    return adminResponse(
      { error: "Invalid analytics period." },
      400
    );
  }

  const { data, error } = await auth.supabase.rpc(
    "admin_ai_analytics",
    { p_days: days }
  );

  if (error?.code === "42501") {
    return adminResponse(
      { error: "Administrator access required." },
      403
    );
  }

  if (error || !data) {
    console.error(
      "Admin AI analytics error:",
      error?.code || "NO_DATA"
    );

    return adminResponse(
      { error: "Unable to load AI analytics." },
      500
    );
  }

  return adminResponse({
    analytics: data,
    generated_at: new Date().toISOString(),
    timezone: "UTC",
    data_source: "client-reported",
    audience: "authenticated-customers",
    purchase_attribution: false,
  });
}
