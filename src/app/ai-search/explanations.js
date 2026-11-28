import {
  extractFilters,
  matchesFilters,
} from "./search-rules.js";

export function buildExplanations(product, query) {
  const filters = extractFilters(query);
  const reasons = [];

  if (!matchesFilters(product, filters)) {
    return reasons;
  }

  const add = (label, value) => {
    if (
      value !== null &&
      value !== undefined &&
      String(value).trim() !== ""
    ) {
      reasons.push({
        label,
        value: String(value),
      });
    }
  };

  if (filters.price) {
    add(
      "Matches your budget",
      `£${Number(product.price).toFixed(2)}`
    );
  }

  if (filters.categories?.length) {
    add("Requested category", product.category);
  }

  if (filters.origin) {
    add("Requested origin", product.origin);
  }

  if (filters.size) {
    add("Requested size", product.size);
  }

  if (filters.careLevel) {
    add("Suitable care level", product.care_level);
  }

  if (filters.care?.length) {
    add("Care requirements", product.care);
  }

  if (filters.light?.length) {
    add(
      "Matches lighting requirements",
      product.light_requirements
    );
  }

  if (filters.watering?.length) {
    add(
      "Matches watering requirements",
      product.watering
    );
  }

  if (filters.soil?.length) {
    add("Soil requirements", product.soil_type);
  }

  if (
    filters.rating !== null &&
    filters.rating !== undefined
  ) {
    add("Matches requested rating", product.rating);
  }

  if (filters.availability) {
    add(
      "Stock availability",
      Number(product.stock_quantity) > 0
        ? "In stock"
        : "Out of stock"
    );
  }

  if (filters.flowerColour) {
    add(
      "Flower characteristics",
      product.short_description
    );
  }

  if (reasons.length === 0) {
    add("Plant category", product.category);
    add("Care level", product.care_level);
    add("Light requirements", product.light_requirements);
    add("Watering requirements", product.watering);
  }

  return reasons;
}
