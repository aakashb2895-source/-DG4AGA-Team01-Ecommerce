"use client";

import { useState } from "react";
import Link from "next/link";
import { Package, ChevronRight, ArrowLeft } from "lucide-react";
import {
  type Order,
  type OrderStatus,
  formatOrderPrice,
  formatOrderDate,
} from "./order-types";

type OrdersProps = {
  orders: Order[];
  loading?: boolean;
  error?: string;
};

const filters = [
  "All Orders",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;

type Filter = (typeof filters)[number];

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`pw-order-status ${status.toLowerCase()}`}>
      {status}
    </span>
  );
}

function EmptyOrders() {
  return (
    <div className="pw-account-empty">
      <img
        src="/images/Front%20page/My%20Account%20Box.png"
        alt=""
        className="pw-account-empty-icon"
      />
      <h3>You haven’t placed any orders yet.</h3>
      <p>Start shopping for your favourite plants!</p>
      <Link href="/products">Shop Plants</Link>
    </div>
  );
}

function OrderDetails({
  order,
  onBack,
}: {
  order: Order;
  onBack: () => void;
}) {
  return (
    <div className="pw-order-details">
      <button
        className="pw-order-back"
        onClick={onBack}
      >
        <ArrowLeft size={17} />
        Back to Orders
      </button>

      <div className="pw-order-heading">
        <Package size={30} />
        <div>
          <h1>Order Details</h1>
          <p>Order #{order.orderNumber}</p>
        </div>
      </div>

      <article className="pw-order-card">
        <div className="pw-order-card-top">
          <div>
            <strong>Order #{order.orderNumber}</strong>
            <p>{formatOrderDate(order.createdAt)}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        {order.items.map((item, index) => (
          <div
            className="pw-order-item"
            key={`${item.productId}-${index}`}
          >
            {item.image && (
              <img src={item.image} alt={item.name} />
            )}

            <div className="pw-order-item-info">
              <Link href={`/products/${item.productId}`}>
                {item.name}
              </Link>
              <p>Quantity: {item.quantity}</p>
            </div>

            <strong>
              {formatOrderPrice(item.unitPrice * item.quantity)}
            </strong>
          </div>
        ))}

        <div className="pw-order-total">
          <span>Order total</span>
          <strong>{formatOrderPrice(order.total)}</strong>
        </div>
      </article>
    </div>
  );
}

export function MyOrders({
  orders,
  loading = false,
  error = "",
}: OrdersProps) {
  const [filter, setFilter] = useState<Filter>("All Orders");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const sortedOrders = [...orders].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  );

  const filteredOrders = sortedOrders.filter(
    (order) => filter === "All Orders" || order.status === filter
  );

  const selectedOrder = orders.find(
    (order) => order.id === selectedId
  );

  if (!loading && !error && selectedOrder) {
    return (
      <OrderDetails
        order={selectedOrder}
        onBack={() => setSelectedId(null)}
      />
    );
  }

  return (
    <div className="pw-orders-panel">
      <div className="pw-order-heading">
        <Package size={30} />
        <div>
          <h1>My Orders</h1>
          <p>View and track your plant orders.</p>
        </div>
      </div>

      <div className="pw-order-filters">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={filter === item}
            className={filter === item ? "active" : ""}
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {loading ? (
        <p role="status">Loading your orders...</p>
      ) : error ? (
        <p role="alert" className="pw-address-error">
          {error}
        </p>
      ) : orders.length === 0 ? (
        <EmptyOrders />
      ) : filteredOrders.length === 0 ? (
        <div className="pw-order-no-results">
          <Package size={32} />
          <h3>No matching orders</h3>
          <p>Try selecting another order status.</p>
          <button onClick={() => setFilter("All Orders")}>
            View All Orders
          </button>
        </div>
      ) : (
        <div className="pw-order-list">
          {filteredOrders.map((order) => (
            <article className="pw-order-card" key={order.id}>
              <div className="pw-order-card-top">
                <div>
                  <strong>Order #{order.orderNumber}</strong>
                  <p>{formatOrderDate(order.createdAt)}</p>
                </div>
                <StatusBadge status={order.status} />
              </div>

              {order.items.map((item, index) => (
                <div
                  className="pw-order-item"
                  key={`${item.productId}-${index}`}
                >
                  {item.image && (
                    <img src={item.image} alt={item.name} />
                  )}
                  <div className="pw-order-item-info">
                    <Link href={`/products/${item.productId}`}>
                      {item.name}
                    </Link>
                    <p>Quantity: {item.quantity}</p>
                  </div>
                  <strong>
                    {formatOrderPrice(item.unitPrice * item.quantity)}
                  </strong>
                </div>
              ))}

              <div className="pw-order-total">
                <span>Order total</span>
                <strong>{formatOrderPrice(order.total)}</strong>
              </div>

              <button
                className="pw-order-primary"
                onClick={() => setSelectedId(order.id)}
              >
                View Order Details
                <ChevronRight size={16} />
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function RecentOrders({
  orders,
  loading = false,
  error = "",
  onViewAll,
}: OrdersProps & {
  onViewAll: () => void;
}) {
  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 3);

  return (
    <div className="pw-account-orders">
      <div className="pw-account-section-heading">
        <h2>Recent Orders</h2>
        <button onClick={onViewAll}>
          View All Orders →
        </button>
      </div>

      {loading ? (
        <p role="status">Loading recent orders...</p>
      ) : error ? (
        <p role="alert" className="pw-address-error">
          {error}
        </p>
      ) : recentOrders.length === 0 ? (
        <EmptyOrders />
      ) : (
        <div className="pw-recent-order-list">
          {recentOrders.map((order) => (
            <button
              key={order.id}
              className="pw-recent-order"
              onClick={onViewAll}
            >
              <Package size={24} />

              <div className="pw-recent-order-info">
                <strong>Order #{order.orderNumber}</strong>
                <small>{formatOrderDate(order.createdAt)}</small>
              </div>

              <div className="pw-recent-order-price">
                <strong>{formatOrderPrice(order.total)}</strong>
                <StatusBadge status={order.status} />
              </div>

              <ChevronRight size={17} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
