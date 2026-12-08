export const STANDARD_DELIVERY_FEE = 3.99;
export const FREE_DELIVERY_THRESHOLD = 50;
export const DELIVERY_ESTIMATE = "3–5 working days";

export function calculateDelivery(subtotal: number): number {
  subtotal = Number(subtotal.toFixed(2));

  if (subtotal <= 0) return 0;

  return subtotal >= FREE_DELIVERY_THRESHOLD
    ? 0
    : STANDARD_DELIVERY_FEE;
}

export function calculateOrderTotal(subtotal: number): number {
  return Number(
    (subtotal + calculateDelivery(subtotal)).toFixed(2)
  );
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(amount);
}
