
"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Filter,
  X,
  LayoutGrid,
  List,
} from "lucide-react";

import ProductRating from "@/app/product-rating";
import CompareCheckbox from "@/app/compare-checkbox";
import StockStatus from "@/app/stock-status";
import WishlistButton from "@/app/wishlist-button";
import AddToCartButton from "@/app/add-to-cart-button";

import RecentlyViewedPlants from "./recently-viewed-plants";
import "./products.css";

export type CatalogueProduct = {
  id: string;
  name: string;
  category: string;
  image: string;
  care_level: string | null;
  price: number;
  stock_quantity: number;
  rating: number | null;
  review_count: number | null;
};

type CatalogueProps = {
  products: CatalogueProduct[];
  initialSearch: string;
  initialCategory: string;
};

const categories = [
  "Indoor Plants",
  "Trees and Shrubs",
  "Outdoor Plants",
  "Succulents and Cacti",
  "Air Plants",
  "Herbs",
  "Vegetable Plants",
];

export default function ProductsCatalogue({
  products,
  initialSearch,
  initialCategory,
}: CatalogueProps) {
  const [search, setSearchState] = useState(initialSearch);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const filterPanelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!filtersOpen) return;

    const media = window.matchMedia("(max-width: 700px)");

    if (!media.matches) return;

    const filterButton = filterButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    filterPanelRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setFiltersOpen(false);
      }

      if (event.key === "Tab") {
        const elements = Array.from(
          filterPanelRef.current?.querySelectorAll<HTMLElement>(
            'button, input, summary, select, a[href]'
          ) ?? []
        ).filter(el =>
          el.getClientRects().length > 0 &&
          !el.hasAttribute("disabled")
        );

        const first = elements[0];
        const last = elements[elements.length - 1];

        if (!first || !last) return;

        if (event.shiftKey &&
            (document.activeElement === first ||
             document.activeElement === filterPanelRef.current)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey &&
                   document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    function handleResize() {
      if (!media.matches) setFiltersOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    media.addEventListener("change", handleResize);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      media.removeEventListener("change", handleResize);
      if (media.matches) filterButton?.focus();
    };
  }, [filtersOpen]);

  const [selectedCategories, setSelectedCategoriesState] =
    useState<string[]>(
      initialCategory ? [initialCategory] : []
    );

  const [selectedRatings, setSelectedRatingsState] =
    useState<number[]>([]);

  function matchesRating(
    value: number | null,
    stars: number
  ) {
    if (value === null) return false;

    return stars === 5
      ? value === 5
      : value >= stars && value < stars + 1;
  }

  function toggleRating(rating: number) {
    setSelectedRatings((current) =>
      current.includes(rating)
        ? current.filter((item) => item !== rating)
        : [...current, rating]
    );
  }

  const priceLimit = Math.max(
    50,
    Math.ceil(
      Math.max(0, ...products.map((product) => product.price))
    )
  );

  const [minPrice, setMinPriceState] = useState(0);
  const [maxPrice, setMaxPriceState] = useState(priceLimit);

  const [selectedPrices, setSelectedPricesState] =
    useState<string[]>([]);

  const priceRanges = [
    { id: "under5", label: "Up to £5" },
    { id: "5to10", label: "£5 to £10" },
    { id: "10to15", label: "£10 to £15" },
    { id: "over15", label: "£15 & above" },
  ];

  function matchesPrice(price: number, range: string) {
    switch (range) {
      case "under5":
        return price <= 5;

      case "5to10":
        return price > 5 && price <= 10;

      case "10to15":
        return price > 10 && price <= 15;

      case "over15":
        return price > 15;

      default:
        return false;
    }
  }

  function togglePrice(range: string) {
    setSelectedPrices((current) =>
      current.includes(range)
        ? current.filter((item) => item !== range)
        : [...current, range]
    );
  }

  const [selectedAvailability, setSelectedAvailabilityState] =
    useState<string[]>([]);

  const availabilityOptions = [
    { id: "in-stock", label: "In Stock" },
    { id: "out-of-stock", label: "Out of Stock" },
  ];

  function matchesAvailability(
    quantity: number,
    availability: string
  ) {
    return availability === "in-stock"
      ? quantity > 0
      : quantity <= 0;
  }

  function toggleAvailability(availability: string) {
    setSelectedAvailability((current) =>
      current.includes(availability)
        ? current.filter((item) => item !== availability)
        : [...current, availability]
    );
  }

  const [selectedCareLevels, setSelectedCareLevelsState] =
    useState<string[]>([]);

  const careLevels = ["Easy", "Moderate", "Advanced"];

  function matchesCareLevel(
    value: string | null,
    level: string
  ) {
    return value?.trim().toLowerCase() ===
      level.toLowerCase();
  }

  function toggleCareLevel(level: string) {
    setSelectedCareLevels((current) =>
      current.includes(level)
        ? current.filter((item) => item !== level)
        : [...current, level]
    );
  }

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 24;

  const [sort, setSortState] = useState("popular");

  function setSearch(value: Parameters<typeof setSearchState>[0]) {
    setCurrentPage(1);
    setSearchState(value);
  }

  function setSelectedCategories(value: Parameters<typeof setSelectedCategoriesState>[0]) {
    setCurrentPage(1);
    setSelectedCategoriesState(value);
  }

  function setSelectedRatings(value: Parameters<typeof setSelectedRatingsState>[0]) {
    setCurrentPage(1);
    setSelectedRatingsState(value);
  }

  function setSelectedPrices(value: Parameters<typeof setSelectedPricesState>[0]) {
    setCurrentPage(1);
    setSelectedPricesState(value);
  }

  function setSelectedAvailability(value: Parameters<typeof setSelectedAvailabilityState>[0]) {
    setCurrentPage(1);
    setSelectedAvailabilityState(value);
  }

  function setSelectedCareLevels(value: Parameters<typeof setSelectedCareLevelsState>[0]) {
    setCurrentPage(1);
    setSelectedCareLevelsState(value);
  }

  function setMinPrice(value: Parameters<typeof setMinPriceState>[0]) {
    setCurrentPage(1);
    setMinPriceState(value);
  }

  function setMaxPrice(value: Parameters<typeof setMaxPriceState>[0]) {
    setCurrentPage(1);
    setMaxPriceState(value);
  }

  function setSort(value: Parameters<typeof setSortState>[0]) {
    setCurrentPage(1);
    setSortState(value);
  }


  const [view, setView] =
    useState<"grid" | "list">("grid");

  function toggleCategory(category: string) {
    setSelectedCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category]
    );
  }

  function clearAll() {
    setSelectedCategories([]);
    setSelectedRatings([]);
    setSelectedPrices([]);
    setSelectedAvailability([]);
    setSelectedCareLevels([]);
    setMinPrice(0);
    setMaxPrice(priceLimit);
    setSearch("");
    setCurrentPage(1);
    setSort("popular");
    setView("grid");
  }

  const searchedProducts = products.filter((product) =>
    product.name
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  type FilterGroup =
    | "category"
    | "rating"
    | "price"
    | "availability"
    | "care-level";

  function applyFilters(exclude?: FilterGroup) {
    return searchedProducts.filter((product) => {
      const categoryMatch =
        exclude === "category" ||
        selectedCategories.length === 0 ||
        selectedCategories.includes(product.category);

      const ratingMatch =
        exclude === "rating" ||
        selectedRatings.length === 0 ||
        selectedRatings.some((rating) =>
          matchesRating(product.rating, rating)
        );

      const priceMatch =
        product.price >= minPrice &&
        product.price <= maxPrice &&
        (
          exclude === "price" ||
          selectedPrices.length === 0 ||
          selectedPrices.some((range) =>
            matchesPrice(product.price, range)
          )
        );

      const availabilityMatch =
        exclude === "availability" ||
        selectedAvailability.length === 0 ||
        selectedAvailability.some((availability) =>
          matchesAvailability(
            product.stock_quantity,
            availability
          )
        );

      const careLevelMatch =
        exclude === "care-level" ||
        selectedCareLevels.length === 0 ||
        selectedCareLevels.some((level) =>
          matchesCareLevel(product.care_level, level)
        );

      return (
        careLevelMatch &&
        categoryMatch &&
        ratingMatch &&
        priceMatch &&
        availabilityMatch
      );
    });
  }

  const categoryCountProducts = applyFilters("category");
  const ratingCountProducts = applyFilters("rating");
  const priceCountProducts = applyFilters("price");
  const availabilityCountProducts = applyFilters("availability");

  const careLevelCountProducts =
    applyFilters("care-level");

  const filteredProducts = applyFilters()
    .sort((a, b) => {
      switch (sort) {
        case "price-asc":
          return a.price - b.price;

        case "price-desc":
          return b.price - a.price;

        case "rating":
          return (b.rating ?? 0) - (a.rating ?? 0);

        case "name-asc":
          return a.name.localeCompare(b.name);

        case "name-desc":
          return b.name.localeCompare(a.name);

        default:
          return (
            (b.review_count ?? 0) -
            (a.review_count ?? 0)
          );
      }
    });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / pageSize)
  );

  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;

  const visibleProducts = filteredProducts.slice(
    startIndex,
    startIndex + pageSize
  );



  const activeFilters = [
    ...selectedCategories.map((category) => ({
      id: `category-${category}`,
      label: category,
      remove: () => toggleCategory(category),
    })),

    ...selectedRatings.map((rating) => ({
      id: `rating-${rating}`,
      label: `${rating} Stars`,
      remove: () => toggleRating(rating),
    })),

    ...selectedPrices.map((range) => ({
      id: `price-${range}`,
      label:
        priceRanges.find((item) => item.id === range)?.label
        ?? range,
      remove: () => togglePrice(range),
    })),

    ...(
      minPrice !== 0 || maxPrice !== priceLimit
        ? [{
            id: "price-slider",
            label: `£${minPrice.toFixed(2)} – £${maxPrice.toFixed(2)}`,
            remove: () => {
              setMinPrice(0);
              setMaxPrice(priceLimit);
            },
          }]
        : []
    ),

    ...selectedAvailability.map((availability) => ({
      id: `availability-${availability}`,
      label:
        availabilityOptions.find(
          (item) => item.id === availability
        )?.label ?? availability,
      remove: () => toggleAvailability(availability),
    })),

    ...selectedCareLevels.map((level) => ({
      id: `care-${level}`,
      label: level,
      remove: () => toggleCareLevel(level),
    })),

    ...(
      search
        ? [{
            id: "search",
            label: `Search: ${search}`,
            remove: () => setSearch(""),
          }]
        : []
    ),
  ];

  function changePage(page: number) {
    setCurrentPage(page);

    document
      .querySelector(".pw-catalogue-toolbar")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }

  return (
    <section className="pw-catalogue">

      {/* FILTER SIDEBAR */}

      {filtersOpen && (
        <div
          className="pw-filter-backdrop"
          onClick={() => setFiltersOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="catalogue-filter-panel"
        ref={filterPanelRef}
        className={`pw-catalogue-sidebar ${filtersOpen ? "is-open" : ""}`}
        role={filtersOpen ? "dialog" : undefined}
        aria-modal={filtersOpen ? true : undefined}
        aria-label="Product filters"
        tabIndex={-1}
      >

        <div className="pw-filter-heading">
          <h2>
            <Filter size={22} />
            Filter by
          </h2>

          <button
            type="button"
            onClick={clearAll}
            className="pw-clear-filters"
          >
            Clear All
          </button>

          <button
            type="button"
            className="pw-mobile-filter-close"
            onClick={() => setFiltersOpen(false)}
            aria-label="Close filters"
          >
            <X size={23} />
          </button>
        </div>

        <details
          className="pw-filter-section"
          open
        >
          <summary>Category</summary>

          <div className="pw-filter-options">
            {categories.map((category) => {
              const count = categoryCountProducts.filter(
                (product) =>
                  product.category === category
              ).length;

              return (
                <label
                  key={category}
                  className="pw-filter-option"
                >
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(
                      category
                    )}
                    onChange={() =>
                      toggleCategory(category)
                    }
                  />

                  <span>
                    {category} ({count})
                  </span>
                </label>
              );
            })}
          </div>
        </details>

        {/* CUSTOMER REVIEWS FILTER */}

        <details className="pw-filter-section" open>
          <summary>Customer Reviews</summary>

          <div className="pw-filter-options">
            {[5, 4, 3, 2, 1].map((rating) => {
              const count = ratingCountProducts.filter(
                (product) =>
                  product.rating !== null &&
                  matchesRating(product.rating, rating)
              ).length;

              return (
                <label
                  key={rating}
                  className="pw-filter-option pw-rating-option"
                >
                  <input
                    type="checkbox"
                    checked={selectedRatings.includes(rating)}
                    onChange={() => toggleRating(rating)}
                    aria-label={`${rating} star rating group`}
                  />

                  <span
                    className="pw-filter-stars"
                    aria-hidden="true"
                  >
                    {"★".repeat(rating)}
                    {"☆".repeat(5 - rating)}
                  </span>

                  <span className="pw-filter-rating-count">
                    ({count})
                  </span>
                </label>
              );
            })}
          </div>
        </details>

        {/* PRICE FILTER */}

        <details className="pw-filter-section" open>
          <summary>Price</summary>

          <div className="pw-price-filter">

            <strong className="pw-price-range-label">
              £{minPrice} – £{maxPrice}
            </strong>

            <div className="pw-dual-range">

              <div className="pw-range-track" />

              <div
                className="pw-range-selected"
                style={{
                  left: `${minPrice / priceLimit * 100}%`,
                  width: `${(maxPrice - minPrice) / priceLimit * 100}%`,
                }}
              />

              <input
                type="range"
                min={0}
                max={priceLimit}
                step={0.01}
                value={minPrice}
                aria-label="Minimum price"
                onChange={(event) =>
                  setMinPrice(
                    Math.min(
                      Number(event.target.value),
                      maxPrice
                    )
                  )
                }
              />

              <input
                type="range"
                min={0}
                max={priceLimit}
                step={0.01}
                value={maxPrice}
                aria-label="Maximum price"
                onChange={(event) =>
                  setMaxPrice(
                    Math.max(
                      Number(event.target.value),
                      minPrice
                    )
                  )
                }
              />

            </div>

            <div className="pw-filter-options">
              {priceRanges.map((range) => {
                const count = priceCountProducts.filter(
                  (product) =>
                    product.price >= minPrice &&
                    product.price <= maxPrice &&
                    matchesPrice(product.price, range.id)
                ).length;

                return (
                  <label
                    key={range.id}
                    className="pw-filter-option"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPrices.includes(range.id)}
                      onChange={() => togglePrice(range.id)}
                    />

                    <span>
                      {range.label} ({count})
                    </span>
                  </label>
                );
              })}
            </div>

          </div>
        </details>

        {/* AVAILABILITY FILTER */}

        <details className="pw-filter-section" open>
          <summary>Availability</summary>

          <div className="pw-filter-options">
            {availabilityOptions.map((option) => {
              const count = availabilityCountProducts.filter(
                (product) =>
                  matchesAvailability(
                    product.stock_quantity,
                    option.id
                  )
              ).length;

              return (
                <label
                  key={option.id}
                  className="pw-filter-option pw-availability-option"
                >
                  <input
                    type="checkbox"
                    checked={selectedAvailability.includes(
                      option.id
                    )}
                    onChange={() =>
                      toggleAvailability(option.id)
                    }
                  />

                  <span>
                    {option.label} ({count})
                  </span>
                </label>
              );
            })}
          </div>
        </details>

        {/* CARE LEVEL FILTER */}

        <details className="pw-filter-section" open>
          <summary>Care Level</summary>

          <div className="pw-filter-options">
            {careLevels.map((level) => {
              const count = careLevelCountProducts.filter(
                (product) =>
                  matchesCareLevel(product.care_level, level)
              ).length;

              return (
                <label
                  key={level}
                  className="pw-filter-option"
                >
                  <input
                    type="checkbox"
                    checked={selectedCareLevels.includes(level)}
                    onChange={() => toggleCareLevel(level)}
                  />

                  <span>
                    {level} ({count})
                  </span>
                </label>
              );
            })}
          </div>
        </details>

      </aside>

      {/* MAIN CATALOGUE */}

      <div className="pw-catalogue-main">

        <nav
          className="pw-catalogue-breadcrumb"
          aria-label="Breadcrumb"
        >
          <Link href="/">Home</Link>
          <span>›</span>
          <span>Products</span>
        </nav>

        <div className="pw-catalogue-toolbar">

          <div>
            <h1>
              {search
                ? `Search results for "${search}"`
                : "All Plants"}
            </h1>

            <p aria-live="polite">
              Showing {filteredProducts.length === 0
                ? 0
                : startIndex + 1}–{Math.min(
                  startIndex + pageSize,
                  filteredProducts.length
                )} of {filteredProducts.length} products
            </p>
          </div>

          <div className="pw-catalogue-controls">

            <button
              ref={filterButtonRef}
              type="button"
              className="pw-mobile-filter-toggle"
              onClick={() => setFiltersOpen(true)}
              aria-expanded={filtersOpen}
              aria-controls="catalogue-filter-panel"
            >
              <Filter size={18} />
              Filter by
              {activeFilters.length > 0 && (
                <span className="pw-mobile-filter-count">
                  {activeFilters.length}
                </span>
              )}
            </button>

            <label htmlFor="catalogue-sort">
              Sort by:
            </label>

            <select
              id="catalogue-sort"
              value={sort}
              onChange={(event) =>
                setSort(event.target.value)
              }
            >
              <option value="popular">
                Most Popular
              </option>

              <option value="price-asc">
                Price: Low to High
              </option>

              <option value="price-desc">
                Price: High to Low
              </option>

              <option value="rating">
                Highest Rated
              </option>

              <option value="name-asc">
                Name: A–Z
              </option>

              <option value="name-desc">
                Name: Z–A
              </option>
            </select>

            <button
              type="button"
              className={`pw-view-button ${
                view === "grid" ? "active" : ""
              }`}
              onClick={() => setView("grid")}
              aria-label="Grid view"
              aria-pressed={view === "grid"}
            >
              <LayoutGrid size={21} />
            </button>

            <button
              type="button"
              className={`pw-view-button ${
                view === "list" ? "active" : ""
              }`}
              onClick={() => setView("list")}
              aria-label="List view"
              aria-pressed={view === "list"}
            >
              <List size={22} />
            </button>

          </div>
        </div>

        {/* ACTIVE FILTER TAGS */}

        {activeFilters.length > 0 && (
          <div
            className="pw-active-filters"
            aria-label="Active filters"
          >
            {activeFilters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className="pw-active-filter-tag"
                onClick={filter.remove}
                aria-label={`Remove ${filter.label} filter`}
              >
                <span>{filter.label}</span>
                <span
                  className="pw-filter-tag-remove"
                  aria-hidden="true"
                >
                  ×
                </span>
              </button>
            ))}

            <button
              type="button"
              className="pw-active-filter-clear"
              onClick={clearAll}
            >
              Clear All
            </button>
          </div>
        )}

        {filteredProducts.length === 0 ? (
          <div className="pw-catalogue-empty">
            <h2>No plants found</h2>
            <p>Try changing your filters.</p>

            <button
              type="button"
              onClick={clearAll}
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div
            className={`pw-catalogue-products ${view}`}
          >
            {visibleProducts.map((product) => (
              <article
                key={product.id}
                className="pw-catalogue-card"
              >
                <div className="pw-catalogue-image">

                  <Link href={`/products/${product.id}`}>
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                    />
                  </Link>

                  <WishlistButton product={product} />

                </div>

                <div className="pw-catalogue-card-info">

                  <span className="pw-catalogue-category">
                    {product.category}
                  </span>

                  <h2>
                    <Link
                      href={`/products/${product.id}`}
                    >
                      {product.name}
                    </Link>
                  </h2>

                  <ProductRating
                    productId={product.id}
                    rating={product.rating}
                    reviewCount={product.review_count}
                  />

                  <div className="pw-price-stock-row">
                    <strong className="pw-catalogue-price">
                      £{product.price.toFixed(2)}
                    </strong>

                    <StockStatus
                      quantity={product.stock_quantity}
                    />
                  </div>

                  <AddToCartButton product={product} />
              <CompareCheckbox
                product={{
                  id: product.id,
                  name: product.name,
                }}
              />

                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav
            className="pw-pagination"
            aria-label="Product pages"
          >
            <button
              type="button"
              disabled={activePage === 1}
              onClick={() => changePage(activePage - 1)}
              aria-label="Previous page"
            >
              ‹
            </button>

            {Array.from(
              { length: totalPages },
              (_, index) => index + 1
            ).map((page) => (
              <button
                type="button"
                key={page}
                className={
                  activePage === page ? "active" : ""
                }
                aria-current={
                  activePage === page ? "page" : undefined
                }
                onClick={() => changePage(page)}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={activePage === totalPages}
              onClick={() => changePage(activePage + 1)}
              aria-label="Next page"
            >
              ›
            </button>
          </nav>
        )}

        <RecentlyViewedPlants products={products} />

      </div>
    </section>
  );
}
