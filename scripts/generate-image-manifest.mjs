import fs from "node:fs";
import path from "node:path";

const imageRoot = path.join(process.cwd(), "public", "images");
const output = path.join(
  process.cwd(),
  "src",
  "lib",
  "product-image-manifest.json"
);

function normalize(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

const images = [];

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

if (images.length === 0) {
  throw new Error("No product images found.");
}

fs.writeFileSync(output, JSON.stringify(images, null, 2) + "\n");

console.log(`Generated manifest with ${images.length} product images.`);
