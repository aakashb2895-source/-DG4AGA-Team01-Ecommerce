
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { getProductImage } from "@/lib/product-images";
import WishlistButton from "@/app/wishlist-button";
import ProductQuantity from "@/app/product-quantity";

type ProductDetailsProps = {
  params: Promise<{ id: string }>;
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
    .select(
      "id,name,description,price,stock_quantity,image_url,category:categories(name)"
    )
    .eq("id", id)
    .eq("is_active", true)
    .single();

  if (error || !data) {
    console.error("Product details error:", error?.message);
    notFound();
  }

  const product = data as unknown as Product;
  const categoryName =
    product.category?.name ?? "Uncategorised";

  const image = getProductImage(
    product.name,
    product.category?.name,
    product.image_url || ""
  );

  return (
    <section className="product-details-section">
      <div className="product-details-container">
        <nav className="product-breadcrumb">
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

            <strong className="product-details-price">
              £{Number(product.price).toFixed(2)}
            </strong>

            <p className="product-details-stock">
              {product.stock_quantity > 0
                ? `In stock (${product.stock_quantity} available)`
                : "Out of stock"}
            </p>

            <div className="product-details-description">
              <h2>About this plant</h2>
              <p>
                {product.description ||
                  "No description available."}
              </p>
            </div>

            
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
      </div>
    </section>
  );
}

