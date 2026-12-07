

"use client";

import Link from "next/link";
import { FormEvent, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "./login.module.css";

function subscribeToLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function getCheckoutRedirect() {
  return new URLSearchParams(window.location.search).get("next") === "/checkout";
}

export default function LoginPage() {
  const router = useRouter();
  const returnToCheckout = useSyncExternalStore(
    subscribeToLocation,
    getCheckoutRedirect,
    () => false
  );
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setMessage("");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setMessage(
          "Unable to sign in. Please check your credentials and try again."
        );
        return;
      }

      setMessage("Signed in successfully.");
      router.replace(
        returnToCheckout
          ? "/auth/redirect?next=/checkout"
          : "/auth/redirect"
      );
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error &&
          error.message === "Supabase environment variables are missing."
          ? "Sign in is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY for this environment."
          : "Unable to sign in. Please try again later."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.loginPage}>
      <div className={styles.loginCard}>

        <div className={styles.brand}>
          <img
            src="/images/Front%20page/plantwise-leaf.png"
            alt=""
            width={65}
            height={65}
            style={{
              objectFit: "contain",
              flexShrink: 0
            }}
          />
          <span>PlantWISE</span>
        </div>

        <h1 className={styles.heading}>Sign in</h1>

        <p className={styles.subtitle}>
          Welcome back to your green world.
        </p>

        <form className={styles.form} onSubmit={submit}>

          <label htmlFor="email">Email address</label>

          <div className={styles.inputGroup}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>

            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email"
              autoComplete="email"
              required
            />
          </div>

          <label htmlFor="password">Password</label>

          <div className={styles.inputGroup}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <rect x="5" y="10" width="14" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>

            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              minLength={8}
              required
            />

            <button
              type="button"
              className={styles.eyeButton}
              onClick={() => setShowPassword(!showPassword)}
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
                {showPassword && <path d="M3 3l18 18" />}
              </svg>
            </button>
          </div>

          <button
            className={styles.signInButton}
            type="submit"
            disabled={busy}
          >
            {busy ? "Signing in..." : "Sign in"}
          </button>

          {message && (
            <p role="status" className={styles.message}>
              {message}
            </p>
          )}
        </form>

        <div className={styles.forgotPassword}>
          <Link href="/forgot-password">
            Forgot Password?
          </Link>
        </div>

        <div className={styles.divider}>
          <span>OR</span>
        </div>

        <p className={styles.register}>
          Don&apos;t have an account?{" "}
          <Link href={returnToCheckout ? "/register?next=/checkout" : "/register"}>Create Account</Link>
        </p>

      </div>
    </section>
  );
}
