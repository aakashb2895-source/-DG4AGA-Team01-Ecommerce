
import { createClient } from "@/lib/supabase/client";

export type WishlistStockProduct = {
  id: string;
  name: string;
  price: number;
  stock_quantity: number;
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

  return (data ?? []).map((product) => ({
    id: String(product.id),
    name: product.name,
    price: Number(product.price),
    stock_quantity: Number(product.stock_quantity),
  }));
}
