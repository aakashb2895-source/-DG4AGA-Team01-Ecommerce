
export const COMPARE_KEY = "plantwise-compare";
export const COMPARE_EVENT = "compare-updated";
export const MAX_COMPARE_PRODUCTS = 4;

export type CompareProduct = {
  id: string;
  name: string;
};

export function getCompareProducts(): CompareProduct[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const stored = localStorage.getItem(COMPARE_KEY);
    const products = stored ? JSON.parse(stored) : [];

    if (!Array.isArray(products)) {
      return [];
    }

    return products.filter(
      (product) =>
        product &&
        typeof product.id === "string" &&
        typeof product.name === "string"
    );
  } catch {
    return [];
  }
}

function saveCompareProducts(products: CompareProduct[]) {
  localStorage.setItem(
    COMPARE_KEY,
    JSON.stringify(products)
  );

  window.dispatchEvent(new Event(COMPARE_EVENT));
}

export function isInCompare(id: string): boolean {
  return getCompareProducts().some(
    (product) => product.id === id
  );
}

export function addToCompare(
  product: CompareProduct
): boolean {
  const products = getCompareProducts();

  if (products.some((item) => item.id === product.id)) {
    return true;
  }

  if (products.length >= MAX_COMPARE_PRODUCTS) {
    return false;
  }

  saveCompareProducts([...products, product]);

  return true;
}

export function removeFromCompare(id: string) {
  const products = getCompareProducts().filter(
    (product) => product.id !== id
  );

  saveCompareProducts(products);
}

export function toggleCompare(
  product: CompareProduct
): boolean {
  if (isInCompare(product.id)) {
    removeFromCompare(product.id);
    return true;
  }

  return addToCompare(product);
}

export function clearCompare() {
  saveCompareProducts([]);
}

export function subscribeToCompare(
  callback: () => void
) {
  window.addEventListener(COMPARE_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(COMPARE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function getCompareSnapshot() {
  return localStorage.getItem(COMPARE_KEY) ?? "";
}

export function getCompareServerSnapshot() {
  return "";
}
