
import Link from "next/link";
import ProductRating from "@/app/product-rating";
import CompareCheckbox from "@/app/compare-checkbox";
import StockStatus from "@/app/stock-status";
import { getProductRatings } from "@/lib/product-ratings";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { getProductImage } from "@/lib/product-images";
import WishlistButton from "@/app/wishlist-button";
import AddToCartButton from "@/app/add-to-cart-button";
import { ArrowRight } from "lucide-react";

const fallbackPlantImage =
  "https://gmdjwptcunpirlilxhlz.supabase.co/storage/v1/object/public/indoor%20plants/WhatsApp%20Image%202026-10-30%20at%2010.41.42%20AM.jpeg";

export default async function TrendingPlants() {
  const supabase = await createClient();

  let products: Product[] = [];

  if (supabase) {
    const { data, error } = await supabase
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
        category:categories(name)
      `)
      .eq("is_active", true)
      .gt("stock_quantity", 0)
      .order("name")
      .limit(5);

    if (error) {
      console.error("Trending plants error:", error.message);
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

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="home-trending">
      <div className="home-trending-inner">
        <div className="home-trending-top">
          <h2>
            <img
              src="/images/Front%20page/plantwise-leaf.png"
              alt=""
              className="home-trending-logo"
            />
            Trending Plants
          </h2>

          <Link
            href="/products"
            className="home-trending-view-all"
          >
            View all plants
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>

        <div className="home-trending-grid">
          {products.map((product) => {
            const categoryName =
              product.category?.name ?? "Uncategorised";

            const image = getProductImage(
              product.name,
              product.category?.name,
              product.image_url || fallbackPlantImage
            );

            return (
              <article
                className="home-trending-card"
                key={product.id}
              >
                <div className="home-trending-image">
                  <WishlistButton
                    product={{
                      id: product.id,
                      name: product.name,
                      price: Number(product.price),
                      category: categoryName,
                      image,
                    }}
                  />

                  <Link
                    href={`/products/${product.id}`}
                    className="home-trending-product-link"
                  >
                    <img
                      src={image}
                      alt={product.name}
                      loading="lazy"
                    />
                  </Link>
                </div>

                <div className="home-trending-info">
                  <span className="home-trending-category">
                    {categoryName}
                  </span>

                  <h3>
                    <Link href={`/products/${product.id}`}>
                      {product.name}
                    </Link>
                  </h3>

                  <ProductRating
                    productId={product.id}
                    rating={ratings.get(product.id)?.rating ?? null}
                    reviewCount={ratings.get(product.id)?.review_count ?? null}
                  />

                  <div className="pw-price-stock-row">
                    <strong className="home-trending-price">
                      £{Number(product.price).toFixed(2)}
                    </strong>

                    <StockStatus
                      quantity={product.stock_quantity}
                    />
                  </div>

                  <AddToCartButton
                    product={{
                      id: product.id,
                      name: product.name,
                      price: Number(product.price),
                      category: categoryName,
                      stock_quantity: product.stock_quantity,
                      image,
                    }}
                  />
              <CompareCheckbox
                product={{
                  id: product.id,
                  name: product.name,
                }}
              />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
