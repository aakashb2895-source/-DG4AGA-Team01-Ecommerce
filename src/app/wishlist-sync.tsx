"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { syncWishlist } from "@/lib/wishlist";

export default function WishlistSync({
  userId,
}: {
  userId: string | null;
}) {
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    function update(id: string | null) {
      setError("");

      void syncWishlist(id).catch(() => {
        if (active) {
          setError(
            "Unable to load wishlist. Please refresh the page."
          );
        }
      });
    }

    update(userId);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (
          event === "SIGNED_OUT" ||
          event === "SIGNED_IN"
        ) {
          update(session?.user.id ?? null);
        }
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [userId]);

  return error ? (
    <p role="alert" className="pw-wishlist-feedback">
      {error}
    </p>
  ) : null;
}
