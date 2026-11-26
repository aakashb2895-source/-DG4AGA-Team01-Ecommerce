
import { createClient } from "@/lib/supabase/server";
import { getProductRatings } from "@/lib/product-ratings";
import { getProductImage } from "@/lib/product-images";
import type { Product } from "@/lib/types";

import ProductsCatalogue, {
  type CatalogueProduct,
} from "./products-catalogue";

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
    typeof params.q === "string"
      ? params.q.trim()
      : "";

  const selectedCategory =
    typeof params.category === "string"
      ? params.category.trim()
      : "";

  const supabase = await createClient();

  if (!supabase) {
    return (
      <section className="section">
        <p role="alert">
          Supabase is not configured in this environment. Set
          {" "}NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
          {" "}to connect to the team&apos;s existing project.
        </p>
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
      category:categories!inner(name)
    `)
    .eq("is_active", true)
    .order("name");

  if (error) {
    console.error(
      "Supabase products error:",
      error.message
    );

    return (
      <section className="section">
        <p role="alert">
          Unable to load products. Please try again.
        </p>
      </section>
    );
  }

  const products =
    (data ?? []) as unknown as Product[];

  const ratings = await getProductRatings(
    supabase,
    products.map((product) => product.id)
  );

  const catalogue: CatalogueProduct[] =
    products.map((product) => ({
      id: product.id,
      name: product.name,
      category:
        product.category?.name ?? "Uncategorised",

      image: getProductImage(
        product.name,
        product.category?.name,
        product.image_url || fallbackPlantImage
      ),

      care_level: product.care_level ?? null,
      price: Number(product.price),

      stock_quantity:
        Number(product.stock_quantity),

      rating:
        ratings.get(product.id)?.rating ?? null,

      review_count:
        ratings.get(product.id)?.review_count ?? null,
    }));

  return (
    <ProductsCatalogue
      key={JSON.stringify([
        searchTerm,
        selectedCategory,
      ])}
      products={catalogue}
      initialSearch={searchTerm}
      initialCategory={selectedCategory}
    />
  );
}
