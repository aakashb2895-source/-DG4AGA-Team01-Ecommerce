import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProductImage } from "@/lib/product-images";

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
    .from("products")
    .select("id, name, image_url, category_id")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: "Unable to load catalogue" },
      { status: 500 }
    );
  }

  const { data: categories, error: categoryError } = await supabase
    .from("categories")
    .select("id, name");

  if (categoryError) {
    return NextResponse.json(
      { error: "Unable to load categories" },
      { status: 500 }
    );
  }

  const categoryMap = new Map(
    (categories ?? []).map(category => [
      String(category.id),
      category.name,
    ])
  );

  const products = (data ?? []).map(product => ({
    id: product.id,
    name: product.name,
    image_url: getProductImage(
      product.name,
      categoryMap.get(String(product.category_id)),
      product.image_url
    ),
  }));

  return NextResponse.json(
    { products },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}
