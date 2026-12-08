import {
  requireAdminApi,
  adminResponse,
} from "@/lib/admin/auth";

import {
  productFields,
  validateProduct,
  uuidPattern,
} from "@/lib/admin/products";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const page = Number(url.searchParams.get("page") || "1");
  const pageSize = 50;

  if (!Number.isInteger(page) || page < 1 || page > 100000) {
    return adminResponse({ error: "Invalid page." }, 400);
  }

  const offset = (page - 1) * pageSize;

  const { data, error, count } = await auth.supabase
    .from("products")
    .select(productFields, { count: "exact" })
    .order("name")
    .order("id")
    .range(offset, offset + pageSize - 1);

  if (error) {
    return adminResponse(
      { error: "Unable to load products." },
      500
    );
  }

  return adminResponse({
    products: data,
    total: count,
    page,
    pageSize,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);

  let product;

  try {
    product = validateProduct(body);
  } catch (error) {
    return adminResponse({
      error: error instanceof Error
        ? error.message
        : "Invalid product.",
    }, 400);
  }

  const { data, error } = await auth.supabase
    .from("products")
    .insert(product)
    .select(productFields)
    .single();

  if (error?.code === "23503") {
    return adminResponse(
      { error: "Category does not exist." },
      400
    );
  }

  if (error) {
    return adminResponse(
      { error: "Unable to create product." },
      500
    );
  }

  return adminResponse({ product: data }, 201);
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);

  if (
    typeof body?.id !== "string" ||
    !uuidPattern.test(body.id) ||
    typeof body?.expected_updated_at !== "string" ||
    !Number.isFinite(Date.parse(body.expected_updated_at)) ||
    !Number.isInteger(body?.expected_stock_quantity) ||
    body.expected_stock_quantity < 0
  ) {
    return adminResponse(
      { error: "Invalid product ID or version." },
      400
    );
  }

  let product;

  try {
    product = validateProduct(body);
  } catch (error) {
    return adminResponse({
      error: error instanceof Error
        ? error.message
        : "Invalid product.",
    }, 400);
  }

  const { data, error } = await auth.supabase
    .from("products")
    .update(product)
    .eq("id", body.id)
    .eq("updated_at", body.expected_updated_at)
    .eq("stock_quantity", body.expected_stock_quantity)
    .select(productFields)
    .maybeSingle();

  if (error?.code === "23503") {
    return adminResponse(
      { error: "Category does not exist." },
      400
    );
  }

  if (error) {
    return adminResponse(
      { error: "Unable to update product." },
      500
    );
  }

  if (!data) {
    return adminResponse({
      error: "Product changed or no longer exists. Refresh and try again.",
    }, 409);
  }

  return adminResponse({ product: data });
}
