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
  const safeMaxStock = Math.floor(Number(maxStock));
  if (!Number.isFinite(safeMaxStock) || safeMaxStock < 1) {
    return 0;
  }

  const num = Number(quantity);
  if (!Number.isFinite(num) || num < 1) {
    return 1;
  }

  return Math.max(1, Math.min(Math.floor(num), safeMaxStock));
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

  const quantity = clampQuantity(item.quantity, stockQuantity);
  if (quantity < 1) return null;

  return {
    id,
    name,
    price,
    image,
    category,
    stock_quantity: stockQuantity,
    quantity,
  };
}

// Merge duplicate product IDs so combined quantity never exceeds stock
function mergeDuplicateItems(items: CartProduct[]): CartProduct[] {
  const merged = new Map<string, CartProduct>();

  for (const item of items) {
    const existing = merged.get(item.id);
    if (existing) {
      const stockLimit = Math.min(existing.stock_quantity, item.stock_quantity);
      existing.stock_quantity = stockLimit;
      existing.quantity = clampQuantity(
        existing.quantity + item.quantity,
        stockLimit
      );
    } else {
      merged.set(item.id, { ...item });
    }
  }

  return Array.from(merged.values()).filter((item) => item.quantity >= 1);
}

export function getCart(): CartProduct[] {
  if (typeof window === "undefined") return [];

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(parsed)) return [];

    const sanitized = parsed
      .map(sanitizeCartItem)
      .filter((item): item is CartProduct => item !== null);

    return mergeDuplicateItems(sanitized);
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
  if (typeof window === "undefined") return [];

  const items = getCart();
  if (items.length === 0) return [];

  const syncedMap = new Map<string, CartProduct>();

  for (const item of items) {
    const live = liveProducts[item.id];
    if (!live) continue;

    const livePrice = Number(live.price);
    const liveStock = Math.floor(Number(live.stock_quantity));

    // Reject invalid prices and out-of-stock (0) products
    if (
      !Number.isFinite(livePrice) ||
      livePrice < 0 ||
      !Number.isFinite(liveStock) ||
      liveStock < 1
    ) {
      continue;
    }

    const existing = syncedMap.get(item.id);
    const combinedQuantity = (existing?.quantity ?? 0) + item.quantity;
    const clampedQty = clampQuantity(combinedQuantity, liveStock);

    if (clampedQty < 1) continue;

    syncedMap.set(item.id, {
      ...item,
      name: live.name ?? item.name,
      price: livePrice,
      stock_quantity: liveStock,
      quantity: clampedQty,
    });
  }

  const synced = Array.from(syncedMap.values());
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
  const safeStock = Math.floor(Number(product.stock_quantity));
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    !Number.isFinite(safeStock) ||
    safeStock < 1 ||
    !Number.isFinite(product.price) ||
    product.price < 0
  ) {
    return false;
  }

  const items = getCart();
  const existing = items.find((item) => item.id === product.id);
  const currentQuantity = existing?.quantity ?? 0;

  // Prevent adding more than available stock
  if (currentQuantity + quantity > safeStock) {
    return false;
  }

  if (existing) {
    existing.quantity += quantity;
    existing.stock_quantity = safeStock;
    existing.price = product.price;
  } else {
    items.push({
      ...product,
      stock_quantity: safeStock,
      quantity,
    });
  }

  saveCart(items);
  return true;
}

export function updateCartQuantity(id: string, quantity: number) {
  if (!Number.isFinite(quantity)) return;

  const items = getCart();
  const updated = items
    .map((item) =>
      item.id === id
        ? {
            ...item,
            quantity: clampQuantity(quantity, item.stock_quantity),
          }
        : item
    )
    .filter((item) => item.stock_quantity >= 1 && item.quantity >= 1);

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
  return getCart().reduce(
    (total, item) => total + item.quantity,
    0
  );
}


export function clearCart() {
  saveCart([]);
}
