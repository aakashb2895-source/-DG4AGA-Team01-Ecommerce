
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { getProductImage } from "@/lib/product-images";

const fallbackPlantImage =
  "https://gmdjwptcunpirlilxhlz.supabase.co/storage/v1/object/public/indoor%20plants/WhatsApp%20Image%202026-10-30%20at%2010.41.42%20AM.jpeg";

const demoProducts: Product[] = [
  {
    id: "demo-1",
    name: "Example product",
    description: "A beautiful indoor plant for your home.",
    price: 12,
    stock_quantity: 8,
    image_url: fallbackPlantImage,
    category: { name: "Indoor Plants" },
  },
  {
    id: "demo-2",
    name: "Second example",
    description: "Bring greenery into your living space.",
    price: 24,
    stock_quantity: 2,
    image_url: fallbackPlantImage,
    category: { name: "Indoor Plants" },
  },
];

export default async function ProductsPage() {
  const supabase = await createClient();

  let products: Product[] = demoProducts;
  let setupMode = true;

  if (supabase) {
    const { data, error } = await supabase
      .from("products")
      .select(
        "id,name,description,price,stock_quantity,image_url,category:categories(name)"
      )
      .eq("is_active", true)
      .order("name");

    if (error) {
      console.error("Supabase products error:", {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
    } else if (data) {
      console.log("Products loaded:", data.length);

      products = data as unknown as Product[];
      setupMode = false;
    }
  } else {
    console.error(
      "Supabase client not created. Check environment variables."
    );
  }

  return (
    <section className="section">
      <span className="eyebrow">Sample catalogue</span>

      <h1>Products</h1>

      {setupMode && (
        <p className="setup">
          Setup mode: connect Supabase to replace this temporary data.
        </p>
      )}

      <div className="grid products">
        {products.map((product) => (
          <article className="product" key={product.id}>
            <div className="product-image">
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
          </article>
        ))}
      </div>

      <p className="task-note">
        <strong>Team task:</strong> implement justified search,
        category and price filtering. Do not copy an unverified solution.
      </p>
    </section>
  );
}
