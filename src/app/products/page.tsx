
import Link from "next/link";
import ProductRating from "@/app/product-rating";
import { getProductRatings } from "@/lib/product-ratings";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { getProductImage } from "@/lib/product-images";
import WishlistButton from "@/app/wishlist-button";
import AddToCartButton from "@/app/add-to-cart-button";

const fallbackPlantImage =
  "https://gmdjwptcunpirlilxhlz.supabase.co/storage/v1/object/public/indoor%20plants/WhatsApp%20Image%202026-10-30%20at%2010.41.42%20AM.jpeg";

type ProductsPageProps = {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
  }>;
};

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const params = await searchParams;

  const searchTerm =
    typeof params.q === "string" ? params.q.trim() : "";

  const selectedCategory =
    typeof params.category === "string"
      ? params.category.trim()
      : "";

  const supabase = await createClient();

  let products: Product[] = [];
  let errorMessage = "";

  if (!supabase) {
    errorMessage = "Supabase is not connected.";
  } else {
    let query = supabase
      .from("products")
      .select(`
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
        category:categories!inner(name)
      `)
      .eq("is_active", true);

    // Filter products by plant name
    if (searchTerm) {
      query = query.ilike("name", `%${searchTerm}%`);
    }

    // Filter products by category
    if (selectedCategory) {
      query = query.eq("category.name", selectedCategory);
    }

    const { data, error } = await query.order("name");

    if (error) {
      console.log("Supabase products error:", error.message);
      errorMessage = "Unable to load products. Please try again.";
    } else {
      products = (data ?? []) as unknown as Product[];
    }
  }

  const ratings = supabase
    ? await getProductRatings(
        supabase,
        products.map((product) => product.id)
      )
    : new Map();

  const pageTitle = selectedCategory
    ? selectedCategory
    : searchTerm
      ? `Search results for "${searchTerm}"`
      : "All Plants";

  const hasFilters = Boolean(searchTerm || selectedCategory);

  return (
    <section className="section">
      <span className="eyebrow">PlantWISE catalogue</span>

      <h1>{pageTitle}</h1>

      {hasFilters && (
        <p>
          {products.length}{" "}
          {products.length === 1 ? "product" : "products"} found
        </p>
      )}

      {hasFilters && (
        <Link href="/products" className="clear-search">
          Clear filters — View all plants
        </Link>
      )}

      {errorMessage && (
        <p className="setup" role="alert">
          {errorMessage}
        </p>
      )}

      {!errorMessage && products.length === 0 && (
        <p className="setup">
          {selectedCategory
            ? "No plants found in this category."
            : searchTerm
              ? "No plants found. Try a different plant name."
              : "No products available at the moment."}
        </p>
      )}

      <div className="grid products">
        {products.map((product) => {
          const categoryName =
            product.category?.name ?? "Uncategorised";

          const productImage = getProductImage(
            product.name,
            product.category?.name,
            product.image_url || fallbackPlantImage
          );

          return (
            <article className="product" key={product.id}>
              <div className="product-image">
                <WishlistButton
                  product={{
                    id: product.id,
                    name: product.name,
                    price: Number(product.price),
                    category: categoryName,
                    image: productImage,
                  }}
                />

                <Link href={`/products/${product.id}`}>
                  <img
                    src={productImage}
                    alt={product.name}
                    className="product-photo"
                  />
                </Link>
              </div>

              <span>{categoryName}</span>

              <h2>
                <Link
                  href={`/products/${product.id}`}
                  className="product-name-link"
                >
                  {product.name}
                </Link>
              </h2>

              <ProductRating
                productId={product.id}
                rating={ratings.get(product.id)?.rating ?? null}
                reviewCount={ratings.get(product.id)?.review_count ?? null}
              />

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
                  category: categoryName,
                  stock_quantity: product.stock_quantity,
                  image: productImage,
                }}
              />
            </article>
          );
        })}
      </div>
    </section>
  );
}
