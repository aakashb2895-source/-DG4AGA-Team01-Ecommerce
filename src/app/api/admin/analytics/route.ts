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
    "admin_store_analytics",
    { p_days: days }
  );

  if (error?.code === "42501") {
    return adminResponse(
      { error: "Administrator access required." },
      403
    );
  }

  if (error) {
    console.error(
      "Admin analytics error:",
      error.code
    );

    return adminResponse(
      { error: "Unable to load store analytics." },
      500
    );
  }

  return adminResponse({
    analytics: data,
    generated_at: new Date().toISOString(),
    currency: "GBP",
    payment_mode: "fictional",
    timezone: "UTC",
  });
}
