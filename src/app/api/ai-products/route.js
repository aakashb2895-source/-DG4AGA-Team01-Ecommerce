
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProductImage } from "@/lib/product-images";

const productFields = `
  id,
  name,
  short_description,
  origin,
  size,
  care,
  light_requirements,
  watering,
  soil_type,
  care_level,
  price,
  stock_quantity,
  image_url,
  category:categories(name)
`;

async function getRatings(supabase, productIds) {
  const ratings = new Map();

  if (productIds.length === 0) {
    return ratings;
  }

  const pageSize = 500;
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("product_reviews")
      .select("product_id,rating")
      .in("product_id", productIds)
      .order("id")
      .range(offset, offset + pageSize - 1);

    if (error) {
      console.error("Product ratings error:", error.message);
      return null;
    }

    for (const review of data || []) {
      const current = ratings.get(review.product_id) || {
        sum: 0,
        count: 0,
      };

      current.sum += Number(review.rating || 0);
      current.count += 1;

      ratings.set(review.product_id, current);
    }

    if (!data || data.length < pageSize) {
      break;
    }

    offset += pageSize;
  }

  return ratings;
}

function formatProduct(product, ratings) {
  const reviewData = ratings?.get(product.id);

  const averageRating = reviewData?.count
    ? Number(
        (reviewData.sum / reviewData.count).toFixed(1)
      )
    : null;

  const description = [
    product.short_description,
    product.origin && `Origin: ${product.origin}`,
    product.size && `Size: ${product.size}`,
    product.care && `Care: ${product.care}`,
    product.light_requirements &&
      `Light Requirements: ${product.light_requirements}`,
    product.watering &&
      `Watering: ${product.watering}`,
    product.soil_type &&
      `Soil Type: ${product.soil_type}`,
    product.care_level &&
      `Care Level: ${product.care_level}`,
  ]
    .filter(Boolean)
    .map((text) => text.trim().replace(/\.+$/, ""))
    .join(". ");

  return {
    id: product.id,
    name: product.name,
    short_description: product.short_description,
    origin: product.origin,
    size: product.size,
    care: product.care,
    light_requirements: product.light_requirements,
    watering: product.watering,
    soil_type: product.soil_type,
    care_level: product.care_level,
    description,
    price: Number(product.price),
    stock_quantity: product.stock_quantity,
    in_stock: product.stock_quantity > 0,
    rating: averageRating,
    review_count: ratings === null
      ? null
      : reviewData?.count || 0,
    category: product.category?.name ?? "Uncategorised",
    image: getProductImage(
      product.name,
      product.category?.name,
      product.image_url || ""
    ),
  };
}

export async function GET() {
  try {
    const supabase = await createClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase is not connected." },
        { status: 503 }
      );
    }

    const { data, error } = await supabase
      .from("products")
      .select(productFields)
      .eq("is_active", true)
      .order("name");

    if (error) {
      console.error("AI catalogue error:", error.message);

      return NextResponse.json(
        { error: "Unable to load catalogue products." },
        { status: 500 }
      );
    }

    const productIds = (data || []).map(
      (product) => product.id
    );

    const ratings = await getRatings(
      supabase,
      productIds
    );

    const products = (data || []).map(
      (product) => formatProduct(product, ratings)
    );

    return NextResponse.json(
      {
        products,
        total: products.length,
        ratings_available: ratings !== null,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("AI catalogue error:", error);

    return NextResponse.json(
      { error: "Unable to load catalogue products." },
      { status: 500 }
    );
  }
}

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
      .select(productFields)
      .eq("is_active", true)
      .in("name", names);

    if (error) {
      console.error("AI product lookup:", error.message);

      return NextResponse.json(
        { error: "Unable to load catalogue products." },
        { status: 500 }
      );
    }

    const productIds = (data || []).map(
      (product) => product.id
    );

    const ratings = await getRatings(
      supabase,
      productIds
    );

    const products = (data || []).map(
      (product) => formatProduct(product, ratings)
    );

    return NextResponse.json({
      products,
      ratings_available: ratings !== null,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process the request." },
      { status: 400 }
    );
  }
}


