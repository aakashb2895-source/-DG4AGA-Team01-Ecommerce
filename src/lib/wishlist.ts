export type WishlistProduct = {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  stock_quantity?: number;
};

const STORAGE_KEY = "plantwise-wishlist";

let currentUserId: string | null = null;
let accountItems: WishlistProduct[] = [];
let ready = false;
let generation = 0;
let pending = false;

function notify() {
  window.dispatchEvent(new Event("wishlist-updated"));
}

function getGuestWishlist(): WishlistProduct[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getWishlist(): WishlistProduct[] {
  if (typeof window === "undefined" || !ready) return [];

  return currentUserId
    ? accountItems
    : getGuestWishlist();
}

export function getWishlistSnapshot(): string {
  return JSON.stringify(getWishlist());
}

export function isWishlistReady(): boolean {
  return ready;
}

export function isInWishlist(id: string): boolean {
  return getWishlist().some((item) => item.id === id);
}

export async function syncWishlist(
  userId: string | null
): Promise<void> {
  const version = ++generation;

  currentUserId = userId;
  accountItems = [];
  ready = false;
  notify();

  if (!userId) {
    ready = true;
    notify();
    return;
  }

  const response = await fetch("/api/wishlist", {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to load wishlist.");
  }

  const data = await response.json();

  if (version !== generation) return;

  accountItems = Array.isArray(data.items)
    ? data.items
    : [];

  ready = true;
  notify();
}

export async function toggleWishlist(
  product: WishlistProduct
): Promise<boolean> {
  if (!ready || pending) {
    throw new Error("Wishlist is not ready. Please try again.");
  }

  const items = getWishlist();
  const exists = items.some(
    (item) => item.id === product.id
  );

  const updated = exists
    ? items.filter((item) => item.id !== product.id)
    : [...items, product];

  if (!currentUserId) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    );

    notify();
    return !exists;
  }

  const version = generation;
  pending = true;

  try {
    const response = await fetch(
      exists
        ? `/api/wishlist?product_id=${encodeURIComponent(product.id)}`
        : "/api/wishlist",
      {
        method: exists ? "DELETE" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: exists
          ? undefined
          : JSON.stringify({
              product_id: product.id,
            }),
      }
    );

    if (!response.ok) {
      throw new Error("Unable to update wishlist.");
    }

    if (version === generation) {
      accountItems = updated;
      notify();
    }

    return !exists;
  } finally {
    pending = false;
  }
}
