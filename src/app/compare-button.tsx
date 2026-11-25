
"use client";

import { useState, useSyncExternalStore } from "react";
import { Scale, Check } from "lucide-react";

import {
  isInCompare,
  toggleCompare,
  subscribeToCompare,
  getCompareSnapshot,
  getCompareServerSnapshot,
  MAX_COMPARE_PRODUCTS,
  type CompareProduct,
} from "@/lib/compare";

export default function CompareButton({
  product,
}: {
  product: CompareProduct;
}) {
  const [message, setMessage] = useState("");

  const compareSnapshot = useSyncExternalStore(
    subscribeToCompare,
    getCompareSnapshot,
    getCompareServerSnapshot
  );

  const selected = compareSnapshot
    ? isInCompare(product.id)
    : false;

  function handleClick() {
    try {
      const success = toggleCompare(product);

      if (!success) {
        setMessage(
          `You can compare up to ${MAX_COMPARE_PRODUCTS} plants at a time.`
        );
        return;
      }

      setMessage("");
    } catch {
      setMessage("Unable to update your comparison list.");
    }
  }

  return (
    <div className="compare-button-wrapper">
      <button
        type="button"
        className={`compare-button ${
          selected ? "compare-selected" : ""
        }`}
        onClick={handleClick}
        aria-pressed={selected}
        aria-label={
          selected
            ? `Remove ${product.name} from comparison`
            : `Add ${product.name} to comparison`
        }
      >
        {selected ? (
          <Check size={19} aria-hidden="true" />
        ) : (
          <Scale size={19} aria-hidden="true" />
        )}

        <span>
          {selected
            ? "Added to Compare"
            : "Add to Compare"}
        </span>
      </button>

      {message && (
        <p className="compare-message" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
