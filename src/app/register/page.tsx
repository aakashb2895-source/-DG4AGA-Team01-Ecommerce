
"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setMessage("");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      setBusy(false);
      return;
    }

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      setBusy(false);
      return;
    }

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
        },
      });

      if (error) {
        setMessage(error.message);
      } else if (data.session) {
        setMessage("Account created successfully. You can now sign in.");
      } else {
        setMessage(
          "Registration submitted. Check your email for a confirmation link if required."
        );
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to register. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section narrow">
      <span className="eyebrow">Account Registration</span>
      <h1>Create Account</h1>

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

        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>

        <label>
          Confirm Password
          <input
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>

        <button
          className="button primary"
          type="submit"
          disabled={busy}
        >
          {busy ? "Creating account..." : "Register"}
        </button>

        {message && (
          <p role="status" className="form-message">
            {message}
          </p>
        )}
      </form>

      <p>
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </section>
  );
}
