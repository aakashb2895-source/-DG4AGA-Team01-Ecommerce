
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProductImage } from "@/lib/product-images";

export async function POST(request) {
  try {
    const { names } = await request.json();

    if (
      !Array.isArray(names) ||
      names.length === 0 ||
      names.length > 10 ||
      !names.every((name) => typeof name === "string")
    ) {
      return NextResponse.json(
        { error: "Invalid plant names." },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase is not connected." },
        { status: 503 }
      );
    }

    const { data, error } = await supabase
      .from("products")
      .select(
        "id,name,price,stock_quantity,image_url,category:categories(name)"
      )
      .eq("is_active", true)
      .in("name", names);

    if (error) {
      console.error("AI product lookup:", error.message);

      return NextResponse.json(
        { error: "Unable to load catalogue products." },
        { status: 500 }
      );
    }

    const products = (data || []).map((product) => ({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      stock_quantity: product.stock_quantity,
      category: product.category?.name ?? "Uncategorised",
      image: getProductImage(
        product.name,
        product.category?.name,
        product.image_url || ""
      ),
    }));

    return NextResponse.json({ products });
  } catch {
    return NextResponse.json(
      { error: "Unable to process the request." },
      { status: 400 }
    );
  }
}
