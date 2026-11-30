export type CartProduct = {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  stock_quantity: number;
  quantity: number;
};

export type CartProductInput = Omit<CartProduct, "quantity">;

export type LiveProductData = {
  id: string;
  price: number;
  stock_quantity: number;
  name?: string;
};

const STORAGE_KEY = "plantwise-cart";

function clampQuantity(quantity: unknown, maxStock: number): number {
  const num = Number(quantity);
  if (!Number.isFinite(num) || num < 1) {
    return 1;
  }
  return Math.max(1, Math.min(Math.floor(num), maxStock));
}

function sanitizeCartItem(raw: unknown): CartProduct | null {
  if (!raw || typeof raw !== "object") return null;

  const item = raw as Record<string, unknown>;
  const id = typeof item.id === "string" ? item.id.trim() : "";
  const name = typeof item.name === "string" ? item.name : "";
  const image = typeof item.image === "string" ? item.image : "";
  const category = typeof item.category === "string" ? item.category : "";
  const price = Number(item.price);
  const stockQuantity = Math.floor(Number(item.stock_quantity));

  if (
    !id ||
    !Number.isFinite(price) ||
    price < 0 ||
    !Number.isFinite(stockQuantity) ||
    stockQuantity < 1
  ) {
    return null;
  }

  return {
    id,
    name,
    price,
    image,
    category,
    stock_quantity: stockQuantity,
    quantity: clampQuantity(item.quantity, stockQuantity),
  };
}

export function getCart(): CartProduct[] {
  if (typeof window === "undefined") return [];

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(parsed)) return [];

    return parsed
      .map(sanitizeCartItem)
      .filter((item): item is CartProduct => item !== null);
  } catch {
    return [];
  }
}

function saveCart(items: CartProduct[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("cart-updated"));
}

// Sync cart items with authoritative price & stock from Supabase
export function syncCartWithLiveProducts(
  liveProducts: Record<string, LiveProductData>
): CartProduct[] {
  const items = getCart();
  if (items.length === 0) return [];

  const synced: CartProduct[] = [];

  for (const item of items) {
    const live = liveProducts[item.id];
    if (!live) continue;

    const livePrice = Number(live.price);
    const liveStock = Math.floor(Number(live.stock_quantity));

    if (
      !Number.isFinite(livePrice) ||
      livePrice < 0 ||
      !Number.isFinite(liveStock) ||
      liveStock < 1
    ) {
      continue;
    }

    synced.push({
      ...item,
      name: live.name ?? item.name,
      price: livePrice,
      stock_quantity: liveStock,
      quantity: clampQuantity(item.quantity, liveStock),
    });
  }

  const currentSaved = localStorage.getItem(STORAGE_KEY) ?? "";
  const nextSaved = JSON.stringify(synced);

  if (currentSaved !== nextSaved) {
    saveCart(synced);
  }

  return synced;
}

// Add one or multiple products to the basket
export function addToCart(
  product: CartProductInput,
  quantity: number = 1
): boolean {
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    !Number.isFinite(product.stock_quantity) ||
    product.stock_quantity <= 0 ||
    !Number.isFinite(product.price) ||
    product.price < 0
  ) {
    return false;
  }

  const items = getCart();
  const existing = items.find((item) => item.id === product.id);
  const currentQuantity = existing?.quantity ?? 0;

  // Prevent adding more than available stock
  if (currentQuantity + quantity > product.stock_quantity) {
    return false;
  }

  if (existing) {
    existing.quantity += quantity;
    existing.stock_quantity = product.stock_quantity;
    existing.price = product.price;
  } else {
    items.push({
      ...product,
      quantity,
    });
  }

  saveCart(items);
  return true;
}

export function updateCartQuantity(id: string, quantity: number) {
  if (!Number.isFinite(quantity)) return;

  const items = getCart();
  const updated = items.map((item) =>
    item.id === id
      ? {
          ...item,
          quantity: clampQuantity(quantity, item.stock_quantity),
        }
      : item
  );

  saveCart(updated);
}

export function removeFromCart(id: string) {
  saveCart(getCart().filter((item) => item.id !== id));
}

export function getCartTotal(): number {
  return getCart().reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );
}

export function getCartCount(): number {
  return getCart().reduce((total, item) => total + item.quantity, 0);
}