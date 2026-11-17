
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "./sign-out-button";
import ProductSearch from "./product-search";
import "./styles.css";

export const metadata: Metadata = {
  title: "PlantWISE",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();

  const {
    data: { user },
  } = supabase
    ? await supabase.auth.getUser()
    : { data: { user: null } };

  return (
    <html lang="en">
      <body>
        <header className="plantwise-header">
          <div className="plantwise-header-inner">
            <Link className="plantwise-logo" href="/">
              <span aria-hidden="true">🌿</span>
              PlantWISE
            </Link>

            <ProductSearch />

            <nav
              className="plantwise-navigation"
              aria-label="Main navigation"
            >
              <Link href="/products">Products</Link>
              <Link href="/ai-search">AI Search</Link>

              
{user ? (
  <SignOutButton />
) : (
  <Link href="/login" className="account-link">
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

              <Link href="/wishlist">♡ Wishlist</Link>
              <Link href="/cart">🛒 Cart</Link>
            </nav>
          </div>
        </header>

        <main>{children}</main>

        <footer></footer>
      </body>
    </html>
  );
}

