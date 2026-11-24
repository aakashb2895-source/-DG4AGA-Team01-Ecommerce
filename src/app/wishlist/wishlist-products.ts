
import { createClient } from "@/lib/supabase/client";
import { getProductRatings } from "@/lib/product-ratings";

export type WishlistStockProduct = {
  id: string;
  name: string;
  price: number;
  stock_quantity: number;
  rating: number | null;
  review_count: number | null;
};

export async function getWishlistProducts(
  ids: string[]
): Promise<WishlistStockProduct[]> {
  if (ids.length === 0) return [];

  const supabase = createClient();

  if (!supabase) {
    throw new Error("Supabase is not connected");
  }

  const { data, error } = await supabase
    .from("products")
    .select("id,name,price,stock_quantity")
    .in("id", ids)
    .eq("is_active", true);

  if (error) {
    throw new Error(error.message);
  }

  const products = data ?? [];

  const ratings = await getProductRatings(
    supabase,
    products.map((product) => String(product.id))
  );

  return products.map((product) => ({
    id: String(product.id),
    name: product.name,
    price: Number(product.price),
    stock_quantity: Number(product.stock_quantity),
    rating:
      ratings.get(String(product.id))?.rating ?? null,
    review_count:
      ratings.get(String(product.id))?.review_count ?? null,
  }));
}

