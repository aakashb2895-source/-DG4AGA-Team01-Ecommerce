import type { Metadata } from "next";
import Link from "next/link";
import "./styles.css";

export const metadata: Metadata = {
  title: "PlantWISE",

};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link className="brand" href="/">PlantWISE</Link>
          <nav aria-label="Main navigation">
            <Link href="/">Home</Link>
            <Link href="/products">Products</Link>
            <Link href="/ai-search">AI Search</Link>
            <Link href="/login">Sign in</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>

        </footer>
      </body>
    </html>
  );
}
