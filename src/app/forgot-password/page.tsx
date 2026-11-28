
"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import styles from "../login/login.module.css";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "success">(
    "success"
  );
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setMessageType("success");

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
        setMessageType("error");
      } else {
        setMessage(
          "If an account exists for this email, a password reset link will be sent."
        );
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
      setMessageType("error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.loginPage}>
      <div className={styles.loginCard}>
        <div className={styles.brand}>
          <svg
            width="42"
            height="42"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 4C10 3 4 8 4 14a6 6 0 0 0 6 6c6 0 11-6 10-16Z" />
            <path d="M4 20 15 9" />
          </svg>
          <span>PlantWISE</span>
        </div>

        <h1 className={styles.heading}>Forgot password?</h1>
        <p className={styles.subtitle}>
          Enter your email and we&apos;ll send you a link to reset your password.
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

          <button
            className={styles.signInButton}
            type="submit"
            disabled={busy}
          >
            {busy ? "Sending..." : "Send reset link"}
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
          Remember your password? <Link href="/login">Back to sign in</Link>
        </p>
      </div>
    </section>
  );
}
