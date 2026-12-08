"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProfileForm from "./profile-form";
import AccountSettings from "./account-settings";
import { MyOrders, RecentOrders } from "./orders";
import type { Order } from "./order-types";
import DeliveryAddresses from "./delivery-addresses";
import MyPlantCollection from "./my-plant-collection";
import {
  House,
  UserRound,
  Package,
  Heart,
  MapPin,
  Settings,
  ChevronRight,
  Sprout,
  Menu,
  X
} from "lucide-react";
import { getWishlist } from "@/lib/wishlist";
import SignOutButton from "../sign-out-button";

type Props = {
  name: string;
  email: string;
  profile: {
    first_name: string;
    last_name: string;
    phone: string;
    created_at: string;
  };
};

export default function AccountDashboard({
  name,
  email,
  profile,
}: Props) {
  const [activeTab, setActiveTab] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);

  function selectTab(tab: string) {
    setActiveTab(tab);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [menuOpen]);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      try {
        const response = await fetch("/api/orders", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load your orders.");
        }

        const data = await response.json();

        if (!Array.isArray(data.orders)) {
          throw new Error("Invalid order data.");
        }

        if (!controller.signal.aborted) {
          setOrders(data.orders);
        }
      } catch {
        if (!controller.signal.aborted) {
          setOrdersError(
            "Unable to load your orders. Please refresh."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setOrdersLoading(false);
        }
      }
    }

    void loadOrders();

    return () => controller.abort();
  }, []);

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

        <button
          type="button"
          className="pw-account-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="pw-account-sidebar"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Menu size={22} />
          Account Menu
        </button>

        {menuOpen && (
          <button
            type="button"
            className="pw-account-menu-overlay"
            aria-label="Close account menu"
            onClick={() => setMenuOpen(false)}
          />
        )}

        <aside
          id="pw-account-sidebar"
          className={`pw-account-sidebar ${menuOpen ? "is-open" : ""}`}
        >
          <button
            type="button"
            className="pw-account-menu-close"
            aria-label="Close account menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={24} />
          </button>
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
                onClick={() => selectTab(item.id)}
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

            <button
              className={activeTab === "plants" ? "active" : ""}
              onClick={() => selectTab("plants")}
            >
              <span className="pw-account-icon"><Sprout /></span>
              My Plant Collection
            </button>

            {menu.slice(3).map((item) => (
              <button
                key={item.id}
                className={activeTab === item.id ? "active" : ""}
                onClick={() => selectTab(item.id)}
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
                  plant collection and delivery details.
                </p>
              </div>

              <div className="pw-account-shortcuts">
                <button onClick={() => selectTab("orders")}>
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

                <button onClick={() => selectTab("plants")}>
                  <Sprout className="pw-shortcut-icon" />
                  <strong>My Plant Collection</strong>
                  <ChevronRight className="pw-shortcut-arrow" />
                  <small>Manage and care for your plants</small>
                </button>

                <button onClick={() => selectTab("addresses")}>
                  <MapPin className="pw-shortcut-icon" />
                  <strong>Delivery Addresses</strong>
                  <ChevronRight className="pw-shortcut-arrow" />
                  <small>Manage your addresses</small>
                </button>

                <button onClick={() => selectTab("settings")}>
                  <Settings className="pw-shortcut-icon" />
                  <strong>Account Settings</strong>
                  <ChevronRight className="pw-shortcut-arrow" />
                  <small>Update your preferences</small>
                </button>
              </div>

              <RecentOrders
                orders={orders}
                loading={ordersLoading}
                error={ordersError}
                onViewAll={() => selectTab("orders")}
              />
            </>
          )}

          {activeTab === "profile" && (
            <ProfileForm profile={profile} email={email} />
          )}

          {activeTab === "orders" && (
            <MyOrders
              orders={orders}
              loading={ordersLoading}
              error={ordersError}
            />
          )}

          {activeTab === "addresses" && (
            <DeliveryAddresses />
          )}

          {activeTab === "settings" && (
            <AccountSettings email={email} />
          )}

          {activeTab === "plants" && (
            <MyPlantCollection />
          )}

        </div>
      </div>
    </section>
  );
}