
import type { SupabaseClient } from "@supabase/supabase-js";

export type ProductRatingData = {
  rating: number | null;
  review_count: number;
};

export async function getProductRatings(
  supabase: SupabaseClient,
  productIds: string[]
): Promise<Map<string, ProductRatingData>> {
  const ratings = new Map<string, ProductRatingData>();

  if (productIds.length === 0) {
    return ratings;
  }

  const totals = new Map<
    string,
    { sum: number; count: number }
  >();

  const pageSize = 500;
  const batchSize = 100;

  for (
    let start = 0;
    start < productIds.length;
    start += batchSize
  ) {
    const ids = productIds.slice(start, start + batchSize);
    let offset = 0;

    while (true) {
      const { data, error } = await supabase
        .from("product_reviews")
        .select("product_id,rating")
        .in("product_id", ids)
        .order("id")
        .range(offset, offset + pageSize - 1);

      if (error) {
        console.error(
          "Product ratings error:",
          error.message
        );

        return new Map();
      }

      const reviews = data ?? [];

      for (const review of reviews) {
        if (review.rating == null) continue;

        const rating = Number(review.rating);

        if (
          !Number.isFinite(rating) ||
          rating < 1 ||
          rating > 5
        ) {
          continue;
        }

        const current = totals.get(review.product_id) ?? {
          sum: 0,
          count: 0,
        };

        current.sum += rating;
        current.count += 1;

        totals.set(review.product_id, current);
      }

      if (reviews.length < pageSize) {
        break;
      }

      offset += pageSize;
    }
  }

  for (const id of productIds) {
    const total = totals.get(id);

    ratings.set(id, {
      rating: total
        ? Number((total.sum / total.count).toFixed(1))
        : null,
      review_count: total?.count ?? 0,
    });
  }

  return ratings;
}
