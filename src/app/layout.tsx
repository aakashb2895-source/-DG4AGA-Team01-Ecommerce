import type { Metadata } from "next";
import Link from "next/link";
import "./styles.css";

export const metadata: Metadata = {
  title: "PlantWISE",
  description: "Bringing nature closer to you with a wide range of beautiful plants for every home, office, and garden.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link className="brand" href="/">DG4AGA Starter</Link>
          <nav aria-label="Main navigation">
            <Link href="/">Home</Link>
            <Link href="/products">Products</Link>
            <Link href="/login">Sign in</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>
          <p>Your one-stop online store for affordable, quality plants and gardening essentials.</p>
        </footer>
      </body>
    </html>
  );
}
