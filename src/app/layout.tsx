import type { Metadata } from "next";
import Link from "next/link";
import "./styles.css";

export const metadata: Metadata = {
  title: "PlantWISE",
  description: 
    "Our e-commerce website sells a wide variety of indoor and outdoor plants to plant lovers, homeowners, and beginners looking to create greener, healthier living space.",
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
            <Link href="/login">Sign in</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>
          <p>Bringing quality indoor and outdoor plants closer to plant lovers and homeowners.</p>
        </footer>
      </body>
    </html>
  );
}
