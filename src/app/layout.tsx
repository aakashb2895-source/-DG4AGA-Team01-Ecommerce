
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "./sign-out-button";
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
        <header className="site-header">
          <Link className="brand" href="/">
            PlantWISE
          </Link>

          <nav aria-label="Main navigation">
            <Link href="/">Home</Link>
            <Link href="/products">Products</Link>
            <Link href="/ai-search">AI Search</Link>

            {user ? (
              <SignOutButton />
            ) : (
              <Link href="/login">Sign in</Link>
            )}
          </nav>
        </header>

        <main>{children}</main>

        <footer></footer>
      </body>
    </html>
  );
}
