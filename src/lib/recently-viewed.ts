const STORAGE_KEY = "plantwise-recently-viewed";
const MAX_PRODUCTS = 8;

export function getRecentlyViewed(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    return Array.isArray(stored)
      ? stored.filter(
          (id): id is string => typeof id === "string"
        )
      : [];
  } catch {
    return [];
  }
}

export function addRecentlyViewed(productId: string) {
  try {
    const current = getRecentlyViewed();

    const updated = [
      productId,
      ...current.filter((id) => id !== productId),
    ].slice(0, MAX_PRODUCTS);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    );

    window.dispatchEvent(
      new Event("recently-viewed-updated")
    );
  } catch {
    // Storage may be unavailable.
  }
}

export function clearRecentlyViewed() {
  try {
    localStorage.removeItem(STORAGE_KEY);

    window.dispatchEvent(
      new Event("recently-viewed-updated")
    );
  } catch {
    // Storage may be unavailable.
  }
}
