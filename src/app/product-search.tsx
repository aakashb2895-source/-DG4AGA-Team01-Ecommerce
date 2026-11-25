
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ProductSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const search = query.trim();

    if (!search) return;

    router.push(`/products?q=${encodeURIComponent(search)}`);
  }

  return (
    <form
      className="header-search"
      role="search"
      onSubmit={handleSearch}
    >
      <input
        type="search"
        aria-label="Search plants"
        placeholder="Search for plants..."
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <button type="submit">Search</button>
    </form>
  );
}



