
"use client";

import Link from "next/link";
import { Scale } from "lucide-react";
import { useSyncExternalStore } from "react";

import {
  getCompareProducts,
  subscribeToCompare,
  getCompareSnapshot,
  getCompareServerSnapshot,
} from "@/lib/compare";

export default function CompareHeader() {
  const snapshot = useSyncExternalStore(
    subscribeToCompare,
    getCompareSnapshot,
    getCompareServerSnapshot
  );

  const count = snapshot
    ? getCompareProducts().length
    : 0;

  return (
    <Link
      href="/compare"
      className="header-compare-link"
      aria-label={`Compare Plants, ${count} selected`}
    >
      <span className="header-cart-icon">
        <Scale
          size={25}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span className="header-cart-count">
          {count}
        </span>
      </span>

      <span>Compare</span>
    </Link>
  );
}

