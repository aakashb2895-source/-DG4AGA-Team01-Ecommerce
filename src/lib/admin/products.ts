export const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const productFields = `
  id,
  category_id,
  name,
  description,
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
  is_active,
  created_at,
  updated_at
`;

export function validateProduct(input: unknown) {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid product details.");
  }

  const body = input as Record<string, unknown>;

  const name =
    typeof body.name === "string"
      ? body.name.trim()
      : "";

  if (name.length < 2 || name.length > 120) {
    throw new Error("Product name must contain 2–120 characters.");
  }

  if (
    typeof body.category_id !== "string" ||
    !uuidPattern.test(body.category_id)
  ) {
    throw new Error("Select a valid category.");
  }

  const price = body.price;
  const stock = body.stock_quantity;

  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 99999999.99 ||
    Math.abs(price * 100 - Math.round(price * 100)) > 0.000001
  ) {
    throw new Error("Enter a valid price with up to two decimal places.");
  }

  if (
    typeof stock !== "number" ||
    !Number.isInteger(stock) ||
    stock < 0 ||
    stock > 2147483647
  ) {
    throw new Error("Enter a valid stock quantity.");
  }

  if (typeof body.is_active !== "boolean") {
    throw new Error("Invalid product availability.");
  }

  const optionalText = (key: string, max = 1000) => {
    const value = body[key];

    if (value === null || value === undefined) return null;

    if (typeof value !== "string") {
      throw new Error(`Invalid ${key}.`);
    }

    const text = value.trim();

    if (text.length > max) {
      throw new Error(`${key} exceeds ${max} characters.`);
    }

    return text || null;
  };

  const description = optionalText("description");

  if (description && description.length < 10) {
    throw new Error("Description must contain at least 10 characters.");
  }

  const imageUrl = optionalText("image_url", 2000);

  if (imageUrl) {
    let validImage = false;

    if (imageUrl.startsWith("/images/")) {
      try {
        const decoded = decodeURIComponent(imageUrl);
        const segments = decoded.slice("/images/".length).split("/");

        validImage =
          segments.every(
            (segment) =>
              segment.length > 0 &&
              segment !== "." &&
              segment !== ".." &&
              /^[a-zA-Z0-9_. -]+$/.test(segment)
          ) &&
          /\.(webp|png|jpe?g|gif|avif)$/i.test(decoded);
      } catch {
        validImage = false;
      }
    } else {
      try {
        const url = new URL(imageUrl);

        validImage =
          url.protocol === "https:" &&
          Boolean(url.hostname) &&
          !url.username &&
          !url.password;
      } catch {
        validImage = false;
      }
    }

    if (!validImage) {
      throw new Error(
        "Enter a valid HTTPS or local product image URL."
      );
    }
  }

  return {
    name,
    category_id: body.category_id,
    price,
    stock_quantity: stock,
    is_active: body.is_active,
    description,
    short_description: optionalText("short_description"),
    origin: optionalText("origin"),
    size: optionalText("size"),
    care: optionalText("care"),
    light_requirements: optionalText("light_requirements"),
    watering: optionalText("watering"),
    soil_type: optionalText("soil_type"),
    care_level: optionalText("care_level"),
    image_url: imageUrl,
  };
}
