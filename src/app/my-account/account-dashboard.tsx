"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  House,
  UserRound,
  Package,
  Heart,
  MapPin,
  Settings,
  ChevronRight
} from "lucide-react";
import { getWishlist } from "@/lib/wishlist";
import SignOutButton from "../sign-out-button";

type Props = {
  name: string;
  email: string;
};

export default function AccountDashboard({
  name,
  email,
}: Props) {
  const [activeTab, setActiveTab] = useState("overview");
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    const updateWishlist = () => {
      setWishlistCount(getWishlist().length);
    };

    updateWishlist();

    window.addEventListener("wishlist-updated", updateWishlist);
    window.addEventListener("storage", updateWishlist);

    return () => {
      window.removeEventListener("wishlist-updated", updateWishlist);
      window.removeEventListener("storage", updateWishlist);
    };
  }, []);

  const menu = [
    { id: "overview", label: "Account Overview", icon: House },
    { id: "profile", label: "My Profile", icon: UserRound },
    { id: "orders", label: "My Orders", icon: Package },
    { id: "addresses", label: "Delivery Addresses", icon: MapPin },
    { id: "settings", label: "Account Settings", icon: Settings },
  ];

  return (
    <section className="pw-account-page">
      <div className="pw-account-layout">

        <aside className="pw-account-sidebar">
          <div className="pw-account-user">
            <div className="pw-account-avatar"><UserRound /></div>
            <div>
              <h2>My Account</h2>
              <p>Welcome, {name}</p>
            </div>
          </div>

          <nav className="pw-account-nav">
            {menu.slice(0, 3).map((item) => (
              <button
                key={item.id}
                className={activeTab === item.id ? "active" : ""}
                onClick={() => setActiveTab(item.id)}
              >
                <span className="pw-account-icon"><item.icon /></span>
                {item.label}
              </button>
            ))}

            <Link href="/wishlist">
              <span className="pw-account-icon"><Heart /></span>
              My Wishlist
              <span className="pw-account-count">
                {wishlistCount}
              </span>
            </Link>

            {menu.slice(3).map((item) => (
              <button
                key={item.id}
                className={activeTab === item.id ? "active" : ""}
                onClick={() => setActiveTab(item.id)}
              >
                <span className="pw-account-icon"><item.icon /></span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="pw-account-logout">
            <SignOutButton accountStyle />
          </div>
        </aside>

        <div className="pw-account-content">

          {activeTab === "overview" && (
            <>
              <div className="pw-account-welcome">
                <h1>My Account</h1>
                <h2>Welcome back, {name}! 👋</h2>
                <p>
                  Manage your account, orders, wishlist
                  and delivery details.
                </p>
              </div>

              <div className="pw-account-shortcuts">
                <button onClick={() => setActiveTab("orders")}>
                  <Package className="pw-shortcut-icon" />
                  <strong>My Orders</strong>
                  <ChevronRight className="pw-shortcut-arrow" />
                  <small>View your order history</small>
                </button>

                <Link href="/wishlist">
                  <Heart className="pw-shortcut-icon" />
                  <strong>My Wishlist</strong>
                  <ChevronRight className="pw-shortcut-arrow" />
                  <small>{wishlistCount} saved items</small>
                </Link>

                <button onClick={() => setActiveTab("addresses")}>
                  <MapPin className="pw-shortcut-icon" />
                  <strong>Delivery Addresses</strong>
                  <ChevronRight className="pw-shortcut-arrow" />
                  <small>Manage your addresses</small>
                </button>

                <button onClick={() => setActiveTab("settings")}>
                  <Settings className="pw-shortcut-icon" />
                  <strong>Account Settings</strong>
                  <ChevronRight className="pw-shortcut-arrow" />
                  <small>Update your preferences</small>
                </button>
              </div>

              <div className="pw-account-orders">
                <div className="pw-account-section-heading">
                  <h2>Recent Orders</h2>
                  <button onClick={() => setActiveTab("orders")}>
                    View All Orders →
                  </button>
                </div>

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
              </div>
            </>
          )}

          {activeTab === "profile" && (
            <div className="pw-account-panel">
              <h1>My Profile</h1>
              <p>Manage your personal information.</p>
              <label>Display name</label>
              <input value={name} readOnly />
              <label>Email address</label>
              <input value={email} readOnly />
            </div>
          )}

          {activeTab === "orders" && (
            <div className="pw-account-panel">
              <h1>My Orders</h1>
              <p>Order history is not connected yet.</p>
            </div>
          )}

          {activeTab === "addresses" && (
            <div className="pw-account-panel">
              <h1>Delivery Addresses</h1>
              <p>Address management is not connected yet.</p>
            </div>
          )}

          {activeTab === "settings" && (
            <div className="pw-account-panel">
              <h1>Account Settings</h1>
              <p>Manage your account security.</p>
              <Link href="/forgot-password">
                Reset Password
              </Link>
            </div>
          )}

        </div>
      </div>
    </section>
  );
}