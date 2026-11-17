
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { getProductImage } from "@/lib/product-images";
import WishlistButton from "@/app/wishlist-button";
import AddToCartButton from "@/app/add-to-cart-button";

const fallbackPlantImage =
  "https://gmdjwptcunpirlilxhlz.supabase.co/storage/v1/object/public/indoor%20plants/WhatsApp%20Image%202026-10-30%20at%2010.41.42%20AM.jpeg";

type ProductsPageProps = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const params = await searchParams;

  const searchTerm =
    typeof params.q === "string" ? params.q.trim() : "";

  const supabase = await createClient();

  let products: Product[] = [];
  let errorMessage = "";

  if (!supabase) {
    errorMessage = "Supabase is not connected.";
  } else {
    let query = supabase
      .from("products")
      .select(
        "id,name,description,price,stock_quantity,image_url,category:categories(name)"
      )
      .eq("is_active", true);

    if (searchTerm) {
      query = query.ilike("name", `%${searchTerm}%`);
    }

    const { data, error } = await query.order("name");

    if (error) {
      console.log("Supabase products error:", error.message);
      errorMessage = "Unable to load products. Please try again.";
    } else {
      products = (data ?? []) as unknown as Product[];
    }
  }

  return (
    <section className="section">
      <span className="eyebrow">PlantWISE catalogue</span>

      <h1>
        {searchTerm
          ? `Search results for "${searchTerm}"`
          : "All Plants"}
      </h1>

      {searchTerm && (
        <p>
          {products.length}{" "}
          {products.length === 1 ? "product" : "products"} found
        </p>
      )}

      {searchTerm && (
        <Link href="/products" className="clear-search">
          Clear search — View all plants
        </Link>
      )}

      {errorMessage && (
        <p className="setup" role="alert">
          {errorMessage}
        </p>
      )}

      {!errorMessage && products.length === 0 && (
        <p className="setup">
          {searchTerm
            ? "No plants found. Try a different plant name."
            : "No products available at the moment."}
        </p>
      )}

      <div className="grid products">
        {products.map((product) => (
          <article className="product" key={product.id}>
            <div className="product-image">

<WishlistButton
  product={{
    id: product.id,
    name: product.name,
    price: Number(product.price),
    category: product.category?.name ?? "Uncategorised",
    image: getProductImage(
      product.name,
      product.category?.name,
      product.image_url || fallbackPlantImage
    ),
  }}
/>

              <img
                src={getProductImage(
                  product.name,
                  product.category?.name,
                  product.image_url || fallbackPlantImage
                )}
                alt={product.name}
                className="product-photo"
              />
            </div>

            <span>
              {product.category?.name ?? "Uncategorised"}
            </span>

            <h2>{product.name}</h2>
            <p>{product.description}</p>

            <div className="product-meta">
              <strong>
                £{Number(product.price).toFixed(2)}
              </strong>

              <small>
                {product.stock_quantity > 0
                  ? `${product.stock_quantity} in stock`
                  : "Out of stock"}
              </small>
            </div>

<AddToCartButton
  product={{
    id: product.id,
    name: product.name,
    price: Number(product.price),
    category: product.category?.name ?? "Uncategorised",
    stock_quantity: product.stock_quantity,
    image: getProductImage(
      product.name,
      product.category?.name,
      product.image_url || fallbackPlantImage
    ),
  }}
/>

          </article>
        ))}
      </div>
    </section>
  );
}

