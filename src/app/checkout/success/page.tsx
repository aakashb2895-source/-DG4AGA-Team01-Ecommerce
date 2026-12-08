import Link from "next/link";
import "../checkout.css";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, DELIVERY_ESTIMATE } from "@/lib/checkout";

export const dynamic = "force-dynamic";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order: orderId } = await searchParams;

  const supabase = await createClient();

  if (!supabase) {
    return <p>Order service is currently unavailable.</p>;
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (
    typeof orderId !== "string" ||
    !UUID_PATTERN.test(orderId)
  ) {
    notFound();
  }

  const { data: order, error } = await supabase
    .from("orders")
    .select(`
      id,
      order_number,
      created_at,
      status,
      subtotal,
      delivery_fee,
      total,
      delivery_address,
      order_items (
        product_id,
        product_name,
        quantity,
        unit_price
      )
    `)
    .eq("id", orderId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return (
      <section className="section pw-checkout pw-order-success">
        <h1>Unable to load order</h1>
        <p>Please check your order history.</p>
        <Link href="/my-account">My Account</Link>
      </section>
    );
  }

  if (!order) {
    notFound();
  }

  const address = order.delivery_address;

  return (
    <section className="section pw-checkout pw-order-success">
      <div className="order-success-container">
        <div className="order-success-heading">
          <span className="order-success-icon" aria-hidden="true">
            ✓
          </span>

          <h1>Order Confirmed!</h1>

          <p>
            Thank you for shopping with PlantWISE.
            Your fictional order has been placed successfully.
          </p>
        </div>

        <div className="cart-summary order-success-details">
          <h2>Order Details</h2>

          <p>
            <strong>Order reference:</strong>{" "}
            {order.order_number}
          </p>

          <p>
            <strong>Status:</strong> {order.status}
          </p>

          <p>
            <strong>Order date:</strong>{" "}
            {new Date(order.created_at).toLocaleDateString("en-GB")}
          </p>

          <p>
            <strong>Estimated delivery:</strong>{" "}
            {DELIVERY_ESTIMATE}
          </p>

          <hr />

          <h2>Delivery Address</h2>

          <p>{address.first_name} {address.last_name}</p>
          <p>{address.address_line_1}</p>

          {address.address_line_2 && (
            <p>{address.address_line_2}</p>
          )}

          <p>{address.city}, {address.postcode}</p>
          <p>{address.country}</p>

          <hr />

          <h2>Your Products</h2>

          {order.order_items.map((item) => (
            <div
              className="cart-summary-row"
              key={item.product_id}
            >
              <span>
                {item.product_name} × {item.quantity}
              </span>

              <strong>
                {formatCurrency(
                  Number(item.unit_price) * item.quantity
                )}
              </strong>
            </div>
          ))}

          <hr />

          <div className="cart-summary-row">
            <span>Subtotal</span>
            <strong>
              {formatCurrency(Number(order.subtotal))}
            </strong>
          </div>

          <div className="cart-summary-row">
            <span>Delivery</span>
            <strong>
              {Number(order.delivery_fee) === 0
                ? "FREE"
                : formatCurrency(Number(order.delivery_fee))}
            </strong>
          </div>

          <div className="cart-summary-row cart-grand-total">
            <strong>Order Total</strong>
            <strong>
              {formatCurrency(Number(order.total))}
            </strong>
          </div>

          <p className="cart-note">
            This is a fictional order. No real payment
            has been collected and no products will be shipped.
          </p>

          <Link href="/my-account" className="button primary">
            My Account
          </Link>

          <Link href="/products" className="continue-shopping">
            Continue Shopping
          </Link>
        </div>
      </div>
    </section>
  );
}
