import WishlistHeader from "./wishlist-header";
import WishlistSync from "./wishlist-sync";

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUserRole } from "@/lib/auth/server";
import MyAccountMenu from "./my-account-menu";
import SignOutButton from "./sign-out-button";
import ProductSearch from "./product-search";
import CartHeader from "./cart-header";
import CompareHeader from "./compare-header";

import "./styles.css";
import "./mobile-responsive.css";

export const metadata: Metadata = {
  title: "PlantWISE",
  description:
    "Discover beautiful plants for your home, office and garden with PlantWISE.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();

  const {
    data: { user },
  } = supabase
    ? await supabase.auth.getUser()
    : { data: { user: null } };

  const account = user ? await getCurrentUserRole() : null;
  const isAdmin = account?.role === "admin";

  return (
    <html lang="en">
      <body>
        {!isAdmin && <WishlistSync userId={user?.id ?? null} />}
        <header className="plantwise-header">
          <div className="plantwise-header-inner">

            {/* PlantWISE Logo */}
            <Link
              href="/"
              className="plantwise-logo"
              aria-label="PlantWISE Home"
            >
              <Image
                src="/images/Front%20page/plantwise-leaf.png"
                alt=""
                width={36}
                height={36}
                className="plantwise-logo-icon"
              />
              <span>PlantWISE</span>
            </Link>

            {/* Search */}
            <ProductSearch />

            {/* Navigation */}
            <nav
              className="plantwise-navigation"
              aria-label="Main navigation"
            >
              <Link href="/products">
                Products
              </Link>

              <Link href="/ai-search">
                AI Search
              </Link>

              {isAdmin && (
                <Link
                  href="/admin"
                  className="admin-dashboard-link"
                >
                  Admin Dashboard
                </Link>
              )}

              {isAdmin ? (
                <div className="admin-account-controls">
                  <span className="admin-role-label">
                    Administrator
                  </span>
                  <SignOutButton />
                </div>
              ) : user ? (
                <MyAccountMenu email={user.email} />
              ) : (
                <Link
                  href="/login"
                  aria-label="Sign in or register"
                  className="account-link"
                >
                  <svg
                    width="23"
                    height="23"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="7" r="4" />
                    <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                  </svg>
                  <span>Sign in / Register</span>
                </Link>
              )}

             {!isAdmin && (
                <>
                  <WishlistHeader />
                  <CompareHeader />
                  <CartHeader />
                </>
              )}
            </nav>
          </div>
        </header>

        <main>{children}</main>

        <footer></footer>
      </body>
    </html>
  );
}


