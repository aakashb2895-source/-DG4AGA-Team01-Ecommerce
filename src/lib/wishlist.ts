
export type WishlistProduct = {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  stock_quantity?: number;
};

const STORAGE_KEY = "plantwise-wishlist";

export function getWishlist(): WishlistProduct[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed)
      ? (parsed as WishlistProduct[])
      : [];
  } catch {
    return [];
  }
}

export function isInWishlist(id: string): boolean {
  return getWishlist().some((item) => item.id === id);
}

export function toggleWishlist(product: WishlistProduct): boolean {
  const items = getWishlist();
  const exists = items.some((item) => item.id === product.id);

  const updated = exists
    ? items.filter((item) => item.id !== product.id)
    : [...items, product];

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event("wishlist-updated"));

  return !exists;
}

