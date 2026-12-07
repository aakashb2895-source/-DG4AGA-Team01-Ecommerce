
"use client";

import Link from "next/link";
import { type FormEvent, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "../login/login.module.css";

function subscribeToLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function getCheckoutRedirect() {
  return new URLSearchParams(window.location.search).get("next") === "/checkout";
}

export default function RegisterPage() {
  const router = useRouter();
  const returnToCheckout = useSyncExternalStore(
    subscribeToLocation,
    getCheckoutRedirect,
    () => false
  );
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "success">(
    "success"
  );
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setMessage("");
    setMessageType("success");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      setMessageType("error");
      setBusy(false);
      return;
    }

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      setMessageType("error");
      setBusy(false);
      return;
    }

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${returnToCheckout ? "/checkout" : "/"}`,
        },
      });

      if (error) {
        setMessage(error.message);
        setMessageType("error");
      } else if (data.session) {
        router.refresh();
        router.replace(returnToCheckout ? "/auth/redirect?next=/checkout" : "/");
      } else {
        setMessage(
          "If this email can be registered, check your inbox for a verification link. If you already have an account, sign in instead."
        );
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to register. Please try again."
      );
      setMessageType("error");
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

        <h1 className={styles.heading}>Create account</h1>
        <p className={styles.subtitle}>
          Join our green community.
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
              placeholder="Create a password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            <button
              type="button"
              className={styles.eyeButton}
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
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

          <label htmlFor="confirmPassword">Confirm password</label>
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
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm your password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            <button
              type="button"
              className={styles.eyeButton}
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={
                showConfirmPassword ? "Hide password" : "Show password"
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
                {showConfirmPassword && <path d="M3 3l18 18" />}
              </svg>
            </button>
          </div>

          <button
            className={styles.signInButton}
            type="submit"
            disabled={busy}
          >
            {busy ? "Creating account..." : "Create account"}
          </button>

          {message && (
            <p
              role={messageType === "error" ? "alert" : "status"}
              className={`${styles.message} ${
                messageType === "error"
                  ? styles.messageError
                  : styles.messageSuccess
              }`}
            >
              {message}
            </p>
          )}
        </form>

        <div className={styles.divider}>
          <span>OR</span>
        </div>

        <p className={styles.register}>
          Already have an account? <Link href={returnToCheckout ? "/login?next=/checkout" : "/login"}>Sign in</Link>
        </p>
      </div>
    </section>
  );
}
