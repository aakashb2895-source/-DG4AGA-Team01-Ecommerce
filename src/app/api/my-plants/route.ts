import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProductImage } from "@/lib/product-images";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

async function getContext() {
  const supabase = await createClient();

  if (!supabase) return null;

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  return { supabase, user };
}

function validatePlant(body: unknown) {
  if (!body || typeof body !== "object") return null;

  const input = body as Record<string, unknown>;

  if (
    typeof input.plant_name !== "string" ||
    !input.plant_name.trim() ||
    input.plant_name.trim().length > 150
  ) {
    return null;
  }

  const plant: Record<string, string | number | null> = {
    plant_name: input.plant_name.trim(),
  };

  const fields = {
    nickname: 150,
    location: 200,
    notes: 3000,
  };

  for (const [field, limit] of Object.entries(fields)) {
    const value = input[field];

    if (value == null || value === "") {
      plant[field] = null;
      continue;
    }

    if (
      typeof value !== "string" ||
      value.trim().length > limit
    ) {
      return null;
    }

    plant[field] = value.trim() || null;
  }

  const productId = input.product_id;

  if (
    productId != null &&
    productId !== "" &&
    (
      typeof productId !== "string" ||
      !UUID_PATTERN.test(productId)
    )
  ) {
    return null;
  }

  plant.product_id =
    typeof productId === "string" && productId
      ? productId
      : null;

  const interval = input.watering_interval_days;

  if (interval == null || interval === "") {
    plant.watering_interval_days = null;
  } else {
    if (
      typeof interval !== "number" ||
      !Number.isInteger(interval) ||
      interval < 1 ||
      interval > 365
    ) {
      return null;
    }

    plant.watering_interval_days = interval;
  }

  const date = input.acquired_date;

  if (date == null || date === "") {
    plant.acquired_date = null;
  } else {
    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return null;
    }

    const parsed = new Date(date);

    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    ) {
      return null;
    }

    plant.acquired_date = date;
  }

  return plant;
}

export async function GET() {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const { data, error } = await supabase
    .from("user_plants")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return json({ error: "Unable to load plants" }, 500);
  }

  const plants = data ?? [];

  const productIds = [...new Set(
    plants
      .map(plant => plant.product_id)
      .filter(Boolean)
  )];

  if (productIds.length === 0) {
    return json({ plants });
  }

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, name, image_url, category_id")
    .in("id", productIds);

  if (productsError) {
    return json({ error: "Unable to load plant images" }, 500);
  }

  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("id, name");

  if (categoriesError) {
    return json({ error: "Unable to load categories" }, 500);
  }

  const categoryMap = new Map(
    (categories ?? []).map(category => [
      String(category.id),
      category.name,
    ])
  );

  const productMap = new Map(
    (products ?? []).map(product => [
      String(product.id),
      product,
    ])
  );

  const collection = plants.map(plant => {
    const product = productMap.get(String(plant.product_id));

    if (!product) return plant;

    return {
      ...plant,
      image_url: getProductImage(
        product.name,
        categoryMap.get(String(product.category_id)),
        product.image_url || plant.image_url
      ),
    };
  });

  return json({ plants: collection });
}

export async function POST(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const body = await request.json().catch(() => null);
  const plant = validatePlant(body);

  if (!plant) {
    return json({ error: "Invalid plant details" }, 400);
  }

  let imageUrl: string | null = null;

  if (plant.product_id) {
    const { data: product, error } = await supabase
      .from("products")
      .select("id, name, image_url, category_id")
      .eq("id", plant.product_id)
      .maybeSingle();

    if (error) {
      return json({ error: "Unable to check product" }, 500);
    }

    if (!product) {
      return json({ error: "Product not found" }, 404);
    }

    plant.plant_name = product.name;
    const { data: category, error: categoryError } = await supabase
      .from("categories")
      .select("name")
      .eq("id", product.category_id)
      .maybeSingle();

    if (categoryError) {
      return json({ error: "Unable to load category" }, 500);
    }

    imageUrl = getProductImage(
      product.name,
      category?.name,
      product.image_url
    ) || null;
  }

  const { data, error } = await supabase
    .from("user_plants")
    .insert({
      ...plant,
      user_id: user.id,
      image_url: imageUrl,
    })
    .select("*")
    .single();

  if (error) {
    return json({ error: "Unable to add plant" }, 500);
  }

  return json({ plant: data }, 201);
}

export async function PATCH(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const body = await request.json().catch(() => null);
  const id = body?.id;

  if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
    return json({ error: "Invalid plant ID" }, 400);
  }

  const plant = validatePlant(body);

  if (!plant) {
    return json({ error: "Invalid plant details" }, 400);
  }

  // Catalogue association cannot be changed during editing.
  delete plant.product_id;

  const { data, error } = await supabase
    .from("user_plants")
    .update(plant)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .maybeSingle();

  if (error) {
    return json({ error: "Unable to update plant" }, 500);
  }

  if (!data) {
    return json({ error: "Plant not found" }, 404);
  }

  return json({ plant: data });
}

export async function DELETE(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;
  const id = request.nextUrl.searchParams.get("id");

  if (!id || !UUID_PATTERN.test(id)) {
    return json({ error: "Invalid plant ID" }, 400);
  }

  // Verify plant ownership before accessing journal photos.
  const { data: plant, error: plantError } = await supabase
    .from("user_plants")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (plantError) {
    return json({ error: "Unable to check plant" }, 500);
  }

  if (!plant) {
    return json({ error: "Plant not found" }, 404);
  }

  // Load journal photos associated with this plant.
  const { data: entries, error: journalError } = await supabase
    .from("plant_journal")
    .select("id, image_url")
    .eq("plant_id", id);

  if (journalError) {
    return json({ error: "Unable to check journal photos" }, 500);
  }

  const photoPaths = (entries ?? [])
    .filter(entry =>
      typeof entry.image_url === "string" &&
      entry.image_url.startsWith(`${user.id}/${entry.id}/`)
    )
    .map(entry => String(entry.image_url));

  // Remove private photos before deleting the plant.
  if (photoPaths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from("plant-journal")
      .remove(photoPaths);

    if (storageError) {
      return json({
        error: "Unable to remove plant journal photos"
      }, 500);
    }
  }

  const { data, error } = await supabase
    .from("user_plants")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return json({ error: "Unable to delete plant" }, 500);
  }

  if (!data) {
    return json({ error: "Plant not found" }, 404);
  }

  return json({ success: true });
}
