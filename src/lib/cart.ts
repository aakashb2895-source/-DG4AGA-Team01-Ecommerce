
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

const STORAGE_KEY = "plantwise-cart";

export function getCart(): CartProduct[] {
  if (typeof window === "undefined") return [];

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed)
      ? (parsed as CartProduct[])
      : [];
  } catch {
    return [];
  }
}

function saveCart(items: CartProduct[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("cart-updated"));
}

// Add one or multiple products to the basket
export function addToCart(
  product: CartProductInput,
  quantity: number = 1
): boolean {
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    product.stock_quantity <= 0
  ) {
    return false;
  }

  const items = getCart();
  const existing = items.find(
    (item) => item.id === product.id
  );

  const currentQuantity = existing?.quantity ?? 0;

  // Prevent adding more than available stock
  if (
    currentQuantity + quantity >
    product.stock_quantity
  ) {
    return false;
  }

  if (existing) {
    existing.quantity += quantity;
    existing.stock_quantity = product.stock_quantity;
  } else {
    items.push({
      ...product,
      quantity,
    });
  }

  saveCart(items);
  return true;
}

export function updateCartQuantity(
  id: string,
  quantity: number
) {
  const items = getCart();

  const updated = items.map((item) =>
    item.id === id
      ? {
          ...item,
          quantity: Math.max(
            1,
            Math.min(
              Math.floor(quantity),
              item.stock_quantity
            )
          ),
        }
      : item
  );

  saveCart(updated);
}

export function removeFromCart(id: string) {
  saveCart(
    getCart().filter((item) => item.id !== id)
  );
}

export function getCartTotal(): number {
  return getCart().reduce(
    (total, item) =>
      total + item.price * item.quantity,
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
