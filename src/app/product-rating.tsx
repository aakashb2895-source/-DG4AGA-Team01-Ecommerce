
import Link from "next/link";

type ProductRatingProps = {
  productId: string;
  rating: number | null;
  reviewCount: number | null;
  clickable?: boolean;
};

export default function ProductRating({
  productId,
  rating,
  reviewCount,
  clickable = true,
}: ProductRatingProps) {
  const value = Math.max(
    0,
    Math.min(5, Number(rating) || 0)
  );

  const countText =
    reviewCount === null
      ? "Reviews unavailable"
      : reviewCount === 0
        ? "No reviews yet"
        : `(${reviewCount})`;

  const accessibleLabel =
    reviewCount === null
      ? "Reviews unavailable"
      : reviewCount === 0
        ? "No reviews yet"
        : `${value.toFixed(1)} out of 5 stars, ${reviewCount} reviews`;

  return (
    <div className="product-rating">
      <span
        className="product-rating-stars"
        aria-hidden="true"
      >
        <span className="product-rating-stars-empty">
          ★★★★★
        </span>

        <span
          className="product-rating-stars-filled"
          style={{ width: `${(value / 5) * 100}%` }}
        >
          ★★★★★
        </span>
      </span>

      {rating !== null && (
        <span className="product-rating-value">
          {value.toFixed(1)}
        </span>
      )}

      {clickable ? (
        <Link
          href={`/products/${productId}#customer-reviews`}
          className="product-rating-count"
          aria-label={accessibleLabel}
        >
          {countText}
        </Link>
      ) : (
        <span
          className="product-rating-count"
          aria-label={accessibleLabel}
        >
          {countText}
        </span>
      )}
    </div>
  );
}


