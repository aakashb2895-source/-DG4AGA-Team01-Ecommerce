import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProductImage } from "@/lib/product-images";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.json(
      { error: "Service unavailable" },
      { status: 503 }
    );
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorised" },
      { status: 401 }
    );
  }

  const { data, error } = await supabase
    .from("wishlists")
    .select("product_id, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Unable to load wishlist" },
      { status: 500 }
    );
  }

  const ids = (data ?? []).map((item) => item.product_id);

  const headers = {
    "Cache-Control": "private, no-store",
  };

  if (ids.length === 0) {
    return NextResponse.json(
      { items: [] },
      { headers }
    );
  }

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id,name,price,image_url,category_id,stock_quantity")
    .in("id", ids)
    .eq("is_active", true);

  if (productsError) {
    return NextResponse.json(
      { error: "Unable to load products" },
      { status: 500 }
    );
  }

  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("id,name");

  if (categoriesError) {
    return NextResponse.json(
      { error: "Unable to load categories" },
      { status: 500 }
    );
  }

  const categoryMap = new Map(
    (categories ?? []).map((category) => [
      String(category.id),
      category.name,
    ])
  );

  const productMap = new Map(
    (products ?? []).map((product) => [
      String(product.id),
      {
        id: String(product.id),
        name: product.name,
        price: Number(product.price),
        image: getProductImage(
          product.name,
          categoryMap.get(String(product.category_id)),
          product.image_url || ""
        ),
        category: categoryMap.get(
          String(product.category_id)
        ) ?? "Plants",
        stock_quantity: Number(product.stock_quantity),
      },
    ])
  );

  const items = ids
    .map((id) => productMap.get(String(id)))
    .filter((item) => item !== undefined);

  return NextResponse.json(
    { items },
    { headers }
  );
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.json(
      { error: "Service unavailable" },
      { status: 503 }
    );
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorised" },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const productId = body?.product_id;

  if (
    typeof productId !== "string" ||
    !UUID_PATTERN.test(productId)
  ) {
    return NextResponse.json(
      { error: "Invalid product ID" },
      { status: 400 }
    );
  }

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id")
    .eq("id", productId)
    .eq("is_active", true)
    .maybeSingle();

  if (productError) {
    return NextResponse.json(
      { error: "Unable to check product" },
      { status: 500 }
    );
  }

  if (!product) {
    return NextResponse.json(
      { error: "Product not found" },
      { status: 404 }
    );
  }

  const { error } = await supabase
    .from("wishlists")
    .insert({
      user_id: user.id,
      product_id: productId,
    });

  if (error && error.code !== "23505") {
    return NextResponse.json(
      { error: "Unable to save product" },
      { status: 500 }
    );
  }

  return NextResponse.json({ saved: true });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.json(
      { error: "Service unavailable" },
      { status: 503 }
    );
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorised" },
      { status: 401 }
    );
  }

  const productId = request.nextUrl.searchParams.get("product_id");

  if (!productId || !UUID_PATTERN.test(productId)) {
    return NextResponse.json(
      { error: "Invalid product ID" },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("wishlists")
    .delete()
    .eq("user_id", user.id)
    .eq("product_id", productId);

  if (error) {
    return NextResponse.json(
      { error: "Unable to remove product" },
      { status: 500 }
    );
  }

  return NextResponse.json({ saved: false });
}
