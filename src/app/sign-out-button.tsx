
"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton({ accountStyle = false }: { accountStyle?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSignOut() {
    setBusy(true);
    setErrorMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        setErrorMessage("Unable to sign out. Please try again.");
        return;
      }

      router.push("/login");
      router.refresh();
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="account-menu-sign-out"
        onClick={handleSignOut}
        disabled={busy}
      >
        {accountStyle && <LogOut size={26} strokeWidth={2} aria-hidden="true" />}
        {busy ? "Signing out..." : accountStyle ? "Log Out" : "Sign out"}
      </button>
      {errorMessage && <span role="alert">{errorMessage}</span>}
    </>
  );
}
