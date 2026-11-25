"use client";

import { useState, useSyncExternalStore } from "react";

import {
  isInCompare,
  toggleCompare,
  subscribeToCompare,
  getCompareSnapshot,
  getCompareServerSnapshot,
  MAX_COMPARE_PRODUCTS,
  type CompareProduct,
} from "@/lib/compare";

export default function CompareCheckbox({
  product,
}: {
  product: CompareProduct;
}) {
  const [message, setMessage] = useState("");

  const snapshot = useSyncExternalStore(
    subscribeToCompare,
    getCompareSnapshot,
    getCompareServerSnapshot
  );

  const selected = snapshot
    ? isInCompare(product.id)
    : false;

  function handleChange() {
    try {
      const success = toggleCompare({
        id: product.id,
        name: product.name,
      });

      if (!success) {
        setMessage(
          `You can compare up to ${MAX_COMPARE_PRODUCTS} plants at a time.`
        );
        return;
      }

      setMessage("");
    } catch {
      setMessage("Unable to update comparison.");
    }
  }

  return (
    <div className="pw-compare-checkbox-wrapper">
      <label className="pw-compare-checkbox">
        <input
          type="checkbox"
          checked={selected}
          onChange={handleChange}
          aria-label={`Compare ${product.name}`}
        />

        <span>
          {selected
            ? "Added to Compare"
            : "Add to Compare"}
        </span>
      </label>

      {message && (
        <p className="pw-compare-checkbox-message" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
