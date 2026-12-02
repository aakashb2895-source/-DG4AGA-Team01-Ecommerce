import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  if (!supabase) {
    return json({ error: "Order service unavailable" }, 503);
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return json({ error: "Please sign in before checkout" }, 401);
  }

  const body = await request.json().catch(() => null);

  if (
    !body ||
    typeof body.address_id !== "string" ||
    !UUID_PATTERN.test(body.address_id) ||
    typeof body.request_id !== "string" ||
    !UUID_PATTERN.test(body.request_id) ||
    !Array.isArray(body.items) ||
    body.items.length === 0 ||
    body.items.length > 100 ||
    typeof body.expected_total !== "number" ||
    !Number.isFinite(body.expected_total) ||
    body.expected_total < 0
  ) {
    return json({ error: "Invalid checkout details" }, 400);
  }

  const validItems = body.items.every(
    (item: unknown) => {
      if (!item || typeof item !== "object") return false;

      const product = item as Record<string, unknown>;

      return (
        typeof product.product_id === "string" &&
        UUID_PATTERN.test(product.product_id) &&
        typeof product.quantity === "number" &&
        Number.isInteger(product.quantity) &&
        product.quantity > 0 &&
        product.quantity <= 2147483647 &&
        typeof product.unit_price === "number" &&
        Number.isFinite(product.unit_price) &&
        product.unit_price >= 0
      );
    }
  );

  if (!validItems) {
    return json({ error: "Invalid basket items" }, 400);
  }

  const { data: orderId, error } = await supabase.rpc(
    "place_order",
    {
      p_address_id: body.address_id,
      p_items: body.items,
      p_request_id: body.request_id,
      p_expected_total: body.expected_total,
    }
  );

  if (error) {
    const knownErrors = [
      "Authentication required",
      "Customer account required",
      "Invalid delivery address",
      "Product unavailable",
      "Insufficient stock",
      "Product price has changed",
      "Order total has changed",
      "Duplicate product",
    ];

    if (knownErrors.includes(error.message)) {
      const status =
        error.message === "Authentication required" ? 401 :
        error.message === "Customer account required" ? 403 : 409;

      return json({ error: error.message }, status);
    }

    return json(
      { error: "Unable to place order. Please try again." },
      500
    );
  }

  return json({ order_id: orderId }, 201);
}

export async function GET() {
  const supabase = await createClient();

  if (!supabase) {
    return json({ error: "Order service unavailable" }, 503);
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { data, error } = await supabase
    .from("orders")
    .select(`
      id,
      order_number,
      created_at,
      status,
      total,
      order_items (
        product_id,
        product_name,
        image_url,
        quantity,
        unit_price
      )
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return json({ error: "Unable to load orders" }, 500);
  }

  const orders = (data ?? []).map((order) => ({
    id: order.id,
    orderNumber: order.order_number,
    createdAt: order.created_at,
    status: order.status,
    total: Number(order.total),
    items: order.order_items.map((item) => ({
      productId: item.product_id,
      name: item.product_name,
      image: item.image_url ?? "",
      quantity: item.quantity,
      unitPrice: Number(item.unit_price),
    })),
  }));

  return json({ orders });
}
