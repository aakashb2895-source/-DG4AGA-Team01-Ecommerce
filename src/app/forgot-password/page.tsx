
"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.resetPasswordForEmail(
        email,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (error) {
        console.error("Password reset error:", error);
        setMessage(`Reset error: ${error.message}`);
      } else {
        setMessage(
          "If an account exists for this email, a password reset link will be sent."
        );
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section narrow">
      <h1>Forgot Password</h1>

      <form className="form" onSubmit={submit}>
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </label>

        <button
          className="button primary"
          type="submit"
          disabled={busy}
        >
          {busy ? "Sending..." : "Send Reset Link"}
        </button>

        {message && <p role="status">{message}</p>}
      </form>

      <p>
        Remember your password?{" "}
        <Link href="/login">Back to Login</Link>
      </p>
    </section>
  );
}
