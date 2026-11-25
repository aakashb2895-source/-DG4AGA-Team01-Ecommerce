import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProductImage } from "@/lib/product-images";
import { getProductRatings } from "@/lib/product-ratings";
import type { Product } from "@/lib/types";

import ProductRating from "@/app/product-rating";
import WishlistButton from "@/app/wishlist-button";
import AddToCartButton from "@/app/add-to-cart-button";
import CompareCheckbox from "@/app/compare-checkbox";
import StockStatus from "@/app/stock-status";

import "./products.css";

function normalise(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function matches(
  first: string | null | undefined,
  second: string | null | undefined
) {
  return Boolean(normalise(first)) &&
    normalise(first) === normalise(second);
}

function lightSimilarity(
  first: string | null,
  second: string | null
) {
  const words = (value: string | null) =>
    new Set(
      normalise(value)
        .split(/[^a-z]+/)
        .filter((word) => word.length > 2)
    );

  const a = words(first);
  const b = words(second);

  const union = new Set([...a, ...b]);

  if (union.size === 0) return 0;

  const intersection = [...a].filter(
    (word) => b.has(word)
  ).length;

  return intersection / union.size;
}

export default async function RelatedPlants({
  currentProduct,
}: {
  currentProduct: Product;
}) {
  const supabase = await createClient();

  if (!supabase) return null;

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
    .neq("id", currentProduct.id)
    .order("name");

  if (error || !data?.length) {
    return null;
  }

  const candidates = data as unknown as Product[];

  const ratings = await getProductRatings(
    supabase,
    candidates.map((plant) => plant.id)
  );

  function calculateScore(plant: Product) {
    let score = 0;

    // Category is the highest priority
    if (
      matches(
        plant.category?.name,
        currentProduct.category?.name
      )
    ) {
      score += 100;
    }

    // Similar care level
    if (
      matches(
        plant.care_level,
        currentProduct.care_level
      )
    ) {
      score += 30;
    }

    // Similar lighting requirements
    score += 25 * lightSimilarity(
      plant.light_requirements,
      currentProduct.light_requirements
    );

    // Similar price
    const priceDifference = Math.abs(
      Number(plant.price) -
      Number(currentProduct.price)
    );

    score += Math.max(0, 20 - priceDifference * 2);

    // Customer rating
    score += ratings.get(plant.id)?.rating ?? 0;

    return score;
  }

  const relatedPlants = candidates
    .map((plant) => ({
      plant,
      score: calculateScore(plant),
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.plant.name.localeCompare(b.plant.name)
    )
    .slice(0, 4)
    .map((item) => item.plant);

  return (
    <section
      className="pw-related-plants"
      aria-labelledby="related-plants-heading"
    >
      <div className="pw-related-heading">
        <div>
          <h2 id="related-plants-heading">
            You May Also Like
          </h2>

          <p>
            Discover similar plants you might love.
          </p>
        </div>

        <Link href="/products">
          View All Plants →
        </Link>
      </div>

      <div className="pw-catalogue-products grid">
        {relatedPlants.map((plant) => {
          const product = {
            id: plant.id,
            name: plant.name,
            category:
              plant.category?.name ?? "Uncategorised",
            price: Number(plant.price),
            stock_quantity: Number(plant.stock_quantity),
            image: getProductImage(
              plant.name,
              plant.category?.name,
              plant.image_url || ""
            ),
          };

          const rating = ratings.get(plant.id);

          return (
            <article
              key={product.id}
              className="pw-catalogue-card"
            >
              <div className="pw-catalogue-image">
                <Link href={`/products/${product.id}`}>
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                  />
                </Link>

                <WishlistButton product={product} />
              </div>

              <div className="pw-catalogue-card-info">
                <span className="pw-catalogue-category">
                  {product.category}
                </span>

                <h2>
                  <Link href={`/products/${product.id}`}>
                    {product.name}
                  </Link>
                </h2>

                <ProductRating
                  productId={product.id}
                  rating={rating?.rating ?? null}
                  reviewCount={rating?.review_count ?? null}
                />

                <div className="pw-price-stock-row">
                  <strong className="pw-catalogue-price">
                    £{product.price.toFixed(2)}
                  </strong>

                  <StockStatus
                    quantity={product.stock_quantity}
                  />
                </div>

                <AddToCartButton product={product} />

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
    </section>
  );
}
