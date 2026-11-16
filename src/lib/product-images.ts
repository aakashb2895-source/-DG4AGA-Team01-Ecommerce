
import "server-only";

import fs from "node:fs";
import path from "node:path";

const imageRoot = path.join(process.cwd(), "public", "images");

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

type ImageEntry = {
  name: string;
  category: string;
  url: string;
};

function getImages(): ImageEntry[] {
  const images: ImageEntry[] = [];

  if (!fs.existsSync(imageRoot)) {
    return images;
  }

  for (const category of fs.readdirSync(imageRoot)) {
    if (category.toLowerCase() === "front page") continue;

    const categoryPath = path.join(imageRoot, category);

    if (!fs.statSync(categoryPath).isDirectory()) continue;

    for (const filename of fs.readdirSync(categoryPath)) {
      if (!filename.toLowerCase().endsWith(".webp")) continue;

      const plantName = filename.replace(/\.webp$/i, "");

      images.push({
        name: normalize(plantName),
        category: normalize(category),
        url: `/images/${encodeURIComponent(category)}/${encodeURIComponent(filename)}`,
      });
    }
  }

  return images;
}

const images = getImages();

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

  const nameMatch = images.find((image) => image.name === name);

  return exactMatch?.url ?? nameMatch?.url ?? existingImage ?? "";
}
