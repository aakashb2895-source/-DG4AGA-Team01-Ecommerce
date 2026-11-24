
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { getProductImage } from "@/lib/product-images";
import WishlistButton from "@/app/wishlist-button";
import ProductQuantity from "@/app/product-quantity";
import CompareButton from "@/app/compare-button";

type ProductDetailsProps = {
  params: Promise<{ id: string }>;
};

type ProductReview = {
  id: string;
  customer_name: string;
  rating: number;
  review_title: string;
  feedback: string;
  created_at: string;
};

export default async function ProductDetailsPage({
  params,
}: ProductDetailsProps) {
  const { id } = await params;
  const supabase = await createClient();

  if (!supabase) {
    return (
      <section className="section">
        <p role="alert">Unable to connect to Supabase.</p>
      </section>
    );
  }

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
    .eq("id", id)
    .eq("is_active", true)
    .single();

  if (error || !data) {
    console.error("Product details error:", error?.message);
    notFound();
  }

  const { data: reviewsData, error: reviewsError } = await supabase
    .from("product_reviews")
    .select("id, customer_name, rating, review_title, feedback, created_at")
    .eq("product_id", id)
    .order("created_at", { ascending: false });

  if (reviewsError) {
    console.error("Product reviews error:", reviewsError.message);
  }

  const reviews: ProductReview[] =
    (reviewsData ?? []) as ProductReview[];

  const totalReviews = reviews.length;

  const averageRating =
    totalReviews > 0
      ? (
          reviews.reduce(
            (sum, review) => sum + Number(review.rating || 0),
            0
          ) / totalReviews
        ).toFixed(1)
      : null;

  const product = data as unknown as Product;
  const categoryName = product.category?.name ?? "Uncategorised";

  const image = getProductImage(
    product.name,
    product.category?.name,
    product.image_url || ""
  );

  const plantAttributes = [
    { label: "Origin", value: product.origin },
    { label: "Size", value: product.size },
    { label: "Care", value: product.care },
    { label: "Light Requirements", value: product.light_requirements },
    { label: "Watering", value: product.watering },
    { label: "Soil Type", value: product.soil_type },
    { label: "Care Level", value: product.care_level },
  ];

  const renderStars = (rating: number) => {
    const safeRating = Math.max(
      0,
      Math.min(5, Math.round(rating))
    );

    return "★".repeat(safeRating) + "☆".repeat(5 - safeRating);
  };

  return (
    <section className="product-details-section">
      <div className="product-details-container">
        <nav className="product-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/products">All Plants</Link>
          <span>/</span>
          <span>{product.name}</span>
        </nav>

        <div className="product-details-grid">
          <div className="product-details-image">
            <img src={image} alt={product.name} />

            <WishlistButton
              product={{
                id: product.id,
                name: product.name,
                price: Number(product.price),
                category: categoryName,
                image,
              }}
            />
          </div>

          <div className="product-details-info">
            <span className="product-details-category">
              {categoryName}
            </span>

            <h1>{product.name}</h1>

            <div
              className="product-rating-summary"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                margin: "8px 0 12px",
                fontSize: "0.95rem",
              }}
            >
              {reviewsError ? (
                <span>Reviews temporarily unavailable</span>
              ) : averageRating ? (
                <>
                  <span
                    style={{
                      color: "#d97706",
                      fontSize: "1.1rem",
                    }}
                    aria-hidden="true"
                  >
                    {renderStars(Number(averageRating))}
                  </span>

                  <strong>{averageRating} / 5</strong>

                  <span style={{ color: "#6b7280" }}>
                    ({totalReviews}{" "}
                    {totalReviews === 1 ? "review" : "reviews"})
                  </span>
                </>
              ) : (
                <span style={{ color: "#6b7280" }}>
                  No reviews yet
                </span>
              )}
            </div>

            <strong className="product-details-price">
              £{Number(product.price).toFixed(2)}
            </strong>

            <p className="product-details-stock">
              {product.stock_quantity > 0
                ? `In stock (${product.stock_quantity} available)`
                : "Out of stock"}
            </p>

            {/* Plant Description */}
            <div className="product-details-description">
              <h2>About this plant</h2>

              <p>
                {product.short_description?.trim() ||
                  "No description available."}
              </p>
            </div>

            {/* Plant Characteristics */}
            <div className="plant-characteristics">
              <h2>Plant Characteristics</h2>

              <dl className="plant-characteristics-list">
                {plantAttributes.map((attribute) => (
                  <div
                    className="plant-characteristic-row"
                    key={attribute.label}
                  >
                    <dt>{attribute.label}:</dt>

                    <dd>
                      {attribute.value?.trim() ||
                        "Information unavailable"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Compare Plants */}
            <div className="product-compare-actions">
              <CompareButton
                product={{
                  id: product.id,
                  name: product.name,
                }}
              />

              <Link
                href="/compare"
                className="view-compare-link"
              >
                Compare Plants →
              </Link>
            </div>

            {/* Purchase Actions */}
            <div className="product-details-actions">
              <ProductQuantity
                product={{
                  id: product.id,
                  name: product.name,
                  price: Number(product.price),
                  category: categoryName,
                  stock_quantity: product.stock_quantity,
                  image,
                }}
              />
            </div>

            <Link
              href="/products"
              className="product-back-link"
            >
              ← Continue shopping
            </Link>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <div
          className="product-reviews-section"
          style={{
            marginTop: "48px",
            paddingTop: "32px",
            borderTop: "1px solid #e5e7eb",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "24px",
            }}
          >
            <div>
              <h2 style={{ margin: 0 }}>
                Customer Reviews
              </h2>

              {reviewsError ? (
                <p role="alert">
                  Unable to load customer reviews.
                </p>
              ) : averageRating ? (
                <p
                  style={{
                    margin: "6px 0 0",
                    color: "#4b5563",
                  }}
                >
                  <span
                    style={{
                      color: "#d97706",
                      marginRight: "6px",
                    }}
                    aria-hidden="true"
                  >
                    {renderStars(Number(averageRating))}
                  </span>

                  <strong>
                    {averageRating} out of 5
                  </strong>

                  {" · Based on "}
                  {totalReviews}{" "}
                  {totalReviews === 1 ? "review" : "reviews"}
                </p>
              ) : (
                <p
                  style={{
                    margin: "6px 0 0",
                    color: "#6b7280",
                  }}
                >
                  There are no reviews for this plant yet.
                </p>
              )}
            </div>
          </div>

          {reviews.length > 0 && (
            <div
              style={{
                display: "grid",
                gap: "16px",
              }}
            >
              {reviews.map((review) => (
                <article
                  key={review.id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: "10px",
                    padding: "16px 20px",
                    backgroundColor: "#ffffff",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "8px",
                      marginBottom: "6px",
                    }}
                  >
                    <strong>
                      {review.customer_name}
                    </strong>

                    <span
                      style={{
                        color: "#6b7280",
                        fontSize: "0.85rem",
                      }}
                    >
                      {review.created_at
                        ? new Date(
                            review.created_at
                          ).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : ""}
                    </span>
                  </div>

                  <div
                    style={{
                      color: "#d97706",
                      fontSize: "1rem",
                      marginBottom: "6px",
                    }}
                    aria-label={`Rated ${review.rating} out of 5`}
                  >
                    {renderStars(Number(review.rating))}
                  </div>

                  {review.review_title && (
                    <h3
                      style={{
                        margin: "0 0 6px",
                        fontSize: "1rem",
                        fontWeight: 600,
                      }}
                    >
                      {review.review_title}
                    </h3>
                  )}

                  <p
                    style={{
                      margin: 0,
                      color: "#374151",
                      lineHeight: 1.5,
                    }}
                  >
                    {review.feedback}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

