
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronUp, Sprout } from "lucide-react";

const categories = [
  {
    name: "Indoor Plants",
    image: "/images/Front%20page/Indoor%20Plants.webp",
  },
  {
    name: "Outdoor Plants",
    image:
      "/images/Front%20page/Creeping%20Phlox%20(Phlox%20subulata).webp",
  },
  {
    name: "Succulents and Cacti",
    image: "/images/Front%20page/Succulents%20and%20Cacti.webp",
  },
  {
    name: "Air Plants",
    image: "/images/Front%20page/Air%20Plants.webp",
  },
  {
    name: "Trees and Shrubs",
    image:
      "/images/Front%20page/Blue%20Spruce%20(Picea%20pungens).webp",
  },
  {
    name: "Herbs",
    image: "/images/Front%20page/Herbs.webp",
  },
  {
    name: "Vegetable Plants",
    image:
      "/images/Front%20page/Heirloom%20Tomato%20'Brandywine'%20(Solanum%20lycopersicum).webp",
  },
];

export default function ShopByCategory() {
  const [showAll, setShowAll] = useState(false);

  return (
    <section className="home-categories">
      <div className="home-categories-inner">
        <div className="home-categories-top">
          <h2>
  <img
    src="/images/Front%20page/plantwise-leaf.png"
    alt=""
    className="category-heading-logo"
  />
  Shop by Category
</h2>

          <button
            type="button"
            className="home-categories-view-all"
            onClick={() => setShowAll(!showAll)}
            aria-expanded={showAll}
          >
            {showAll ? "Show less" : "View all categories"}
            {showAll ? (
              <ChevronUp size={17} />
            ) : (
              <ArrowRight size={17} />
            )}
          </button>
        </div>

        <div className="home-category-grid">
          {(showAll ? categories : categories.slice(0, 5)).map(
            (category) => (
              <Link
                key={category.name}
                href={`/products?category=${encodeURIComponent(category.name)}`}
                className="home-category-card"
              >
                <div className="home-category-image">
                  <img src={category.image} alt={category.name} />
                </div>
                <span>{category.name}</span>
              </Link>
            )
          )}
        </div>
      </div>
    </section>
  );
}
