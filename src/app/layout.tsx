import type { Metadata } from "next";
import Link from "next/link";
import "./styles.css";

export const metadata: Metadata = {
  title: "DG4AGA Starter Store",
  description: "Our e-commerce website sells a wide variety of indoor and outdoor plants to plant lovers, homeowners, and beginners looking to create greener, healthier living spaces.",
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
          <p>Replace this identity, content and design with your team’s justified solution.</p>
        </footer>
      </body>
    </html>
  );
}
