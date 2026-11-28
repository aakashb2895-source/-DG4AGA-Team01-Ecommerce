import "server-only";

import images from "./product-image-manifest.json";

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function getProductImage(
  productName: string,
  categoryName?: string | null,
  existingImage?: string | null
): string {
  const name = normalize(productName);
  const category = normalize(categoryName ?? "");

  const exactMatch = images.find(
    (image) => image.name === name && image.category === category
  );

  const nameMatch = images.find(
    (image) => image.name === name
  );

  return exactMatch?.url ?? nameMatch?.url ?? existingImage ?? "";
}
