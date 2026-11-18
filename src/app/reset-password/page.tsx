

"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.getUser();

        if (!active) return;

        if (error || !data.user) {
          setHasSession(false);
        } else {
          setHasSession(true);
        }
      } catch {
        if (active) {
          setHasSession(false);
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!hasSession) {
      setMessage("Your session has expired. Please request a new reset link.");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        setMessage(
          "Unable to reset password. Please request a new reset link."
        );
      } else {
        setMessage("Password updated successfully. You can now sign in.");
        setPassword("");
        setConfirmPassword("");
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (checkingSession) {
    return (
      <section className="section narrow">
        <h1>Reset Password</h1>
        <p>Checking your session...</p>
      </section>
    );
  }

  if (!hasSession) {
    return (
      <section className="section narrow">
        <h1>Reset Password</h1>
        <p>
          Your reset link is invalid or has expired. Please request a new one.
        </p>
        <p>
          <Link href="/forgot-password">Request a new reset link</Link>
        </p>
        <p>
          <Link href="/login">Back to Login</Link>
        </p>
      </section>
    );
  }

  return (
    <section className="section narrow">
      <h1>Reset Password</h1>

      <form className="form" onSubmit={submit}>
        <label>
          New Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </label>

        <label>
          Confirm Password
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            required
          />
        </label>

        <button
          className="button primary"
          type="submit"
          disabled={busy}
        >
          {busy ? "Updating..." : "Reset Password"}
        </button>

        {message && <p role="status">{message}</p>}
      </form>

      <p>
        <Link href="/login">Back to Login</Link>
      </p>
    </section>
  );
}
