import {
  requireAdminApi,
  adminResponse,
} from "@/lib/admin/auth";

import { uuidPattern } from "@/lib/admin/products";

export const dynamic = "force-dynamic";

const statuses = [
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export async function GET(request: Request) {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const page = Number(url.searchParams.get("page") || "1");
  const pageSize = 30;

  if (!Number.isInteger(page) || page < 1 || page > 100000) {
    return adminResponse({ error: "Invalid page." }, 400);
  }

  if (status && !statuses.includes(status)) {
    return adminResponse({ error: "Invalid status." }, 400);
  }

  const offset = (page - 1) * pageSize;

  let query = auth.supabase
    .from("orders")
    .select(`
      id,
      user_id,
      order_number,
      delivery_address,
      subtotal,
      delivery_fee,
      total,
      status,
      payment_method,
      created_at,
      status_updated_at,
      order_items (
        id,
        product_id,
        product_name,
        quantity,
        unit_price
      )
    `, { count: "exact" });

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range(offset, offset + pageSize - 1);

  if (error) {
    return adminResponse(
      { error: "Unable to load orders." },
      500
    );
  }

  return adminResponse({
    orders: data,
    total: count,
    page,
    pageSize,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);

  if (
    typeof body?.id !== "string" ||
    !uuidPattern.test(body.id) ||
    typeof body?.status !== "string" ||
    !statuses.includes(body.status)
  ) {
    return adminResponse(
      { error: "Invalid order details." },
      400
    );
  }

  const { data, error } = await auth.supabase.rpc(
    "admin_update_order_status",
    {
      p_order_id: body.id,
      p_new_status: body.status,
    }
  );

  if (error?.code === "42501") {
    return adminResponse(
      { error: "Administrator access required." },
      403
    );
  }

  if (error?.code === "P0002") {
    return adminResponse(
      { error: "Order not found." },
      404
    );
  }

  if (error?.code === "22023") {
    return adminResponse(
      { error: "Invalid order status transition." },
      409
    );
  }

  if (error) {
    return adminResponse(
      { error: "Unable to update order." },
      500
    );
  }

  return adminResponse({ order: data });
}
