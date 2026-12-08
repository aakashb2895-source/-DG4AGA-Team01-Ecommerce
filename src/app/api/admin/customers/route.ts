import {
  requireAdminApi,
  adminResponse,
} from "@/lib/admin/auth";

import { uuidPattern } from "@/lib/admin/products";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const customerId = url.searchParams.get("id");
  const page = Number(url.searchParams.get("page") || "1");
  const pageSize = 30;

  if (!Number.isInteger(page) || page < 1 || page > 100000) {
    return adminResponse({ error: "Invalid page." }, 400);
  }

  const offset = (page - 1) * pageSize;

  const fields = `
    id,
    display_name,
    first_name,
    last_name,
    created_at
  `;

  if (customerId) {
    if (!uuidPattern.test(customerId)) {
      return adminResponse(
        { error: "Invalid customer ID." },
        400
      );
    }

    const { data: customer, error } = await auth.supabase
      .from("profiles")
      .select(fields)
      .eq("id", customerId)
      .eq("role", "customer")
      .maybeSingle();

    if (error) {
      return adminResponse(
        { error: "Unable to load customer." },
        500
      );
    }

    if (!customer) {
      return adminResponse(
        { error: "Customer not found." },
        404
      );
    }

    const {
      data: orders,
      error: ordersError,
      count,
    } = await auth.supabase
      .from("orders")
      .select(`
        id,
        order_number,
        total,
        status,
        created_at
      `, { count: "exact" })
      .eq("user_id", customerId)
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + pageSize - 1);

    if (ordersError) {
      return adminResponse(
        { error: "Unable to load purchase history." },
        500
      );
    }

    return adminResponse({
      customer,
      orders,
      total: count,
      page,
      pageSize,
    });
  }

  const { data, error, count } = await auth.supabase
    .from("profiles")
    .select(fields, { count: "exact" })
    .eq("role", "customer")
    .order("created_at", { ascending: false })
    .order("id")
    .range(offset, offset + pageSize - 1);

  if (error) {
    return adminResponse(
      { error: "Unable to load customers." },
      500
    );
  }

  return adminResponse({
    customers: data,
    total: count,
    page,
    pageSize,
  });
}
