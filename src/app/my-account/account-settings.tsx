"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Settings, ShieldCheck, Mail, Bell } from "lucide-react";
import Link from "next/link";

const defaultPreferences = {
  notify_orders: true,
  notify_promotions: false,
  notify_plant_tips: false,
};

type Preferences = typeof defaultPreferences;

export default function AccountSettings({ email }: { email: string }) {
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences);

  const [loading, setLoading] = useState(true);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  function feedback(text: string, error = false) {
    setMessage(text);
    setFailed(error);
  }

  useEffect(() => {
    let active = true;

    async function loadPreferences() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) throw new Error("Please sign in again.");

        const { data, error } = await supabase
          .from("profiles")
          .select("notify_orders, notify_promotions, notify_plant_tips")
          .eq("id", user.id)
          .single();

        if (error || !data) {
          throw new Error("Unable to load preferences.");
        }

        if (active) {
          setPreferences(data);
          setPreferencesReady(true);
        }
      } catch {
        if (active) {
          feedback("Unable to load notification preferences.", true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPreferences();

    return () => {
      active = false;
    };
  }, []);

  async function verifyPassword(password: string) {
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();

    if (!user?.email) {
      throw new Error("Please sign in again.");
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: user.email,
      password,
    });

    if (error || data.user?.id !== user.id) {
      throw new Error("Current password could not be verified.");
    }

    return supabase;
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    if (newPassword.length < 8) {
      feedback("Password must be at least 8 characters.", true);
      return;
    }

    if (newPassword !== confirmPassword) {
      feedback("Passwords do not match.", true);
      return;
    }

    if (newPassword === currentPassword) {
      feedback("Choose a different password.", true);
      return;
    }

    setBusy("password");
    feedback("");

    try {
      const supabase = await verifyPassword(currentPassword);

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw new Error(error.message);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      feedback("Password updated successfully.");
    } catch (error) {
      feedback(
        error instanceof Error ? error.message : "Unable to update password.",
        true
      );
    } finally {
      setBusy("");
    }
  }

  async function changeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    const targetEmail = newEmail.trim();

    if (targetEmail.toLowerCase() === email.toLowerCase()) {
      feedback("Please enter a different email address.", true);
      return;
    }

    setBusy("email");
    feedback("");

    try {
      const supabase = await verifyPassword(emailPassword);

      const { error } = await supabase.auth.updateUser(
        { email: targetEmail },
        {
          emailRedirectTo:
            `${window.location.origin}/auth/callback?next=/my-account`,
        }
      );

      if (error) throw new Error(error.message);

      setNewEmail("");
      setEmailPassword("");

      feedback(
        "Email change requested. Check your inboxes for any required confirmation links."
      );

      router.refresh();
    } catch (error) {
      feedback(
        error instanceof Error ? error.message : "Unable to change email.",
        true
      );
    } finally {
      setBusy("");
    }
  }

  async function savePreferences() {
    if (busy || !preferencesReady) return;

    setBusy("preferences");
    feedback("");

    try {
      const supabase = createClient();

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) throw new Error("Please sign in again.");

      const { error } = await supabase
        .from("profiles")
        .update(preferences)
        .eq("id", user.id)
        .select("id")
        .single();

      if (error) throw new Error(error.message);

      feedback("Notification preferences saved successfully.");
    } catch {
      feedback("Unable to save notification preferences.", true);
    } finally {
      setBusy("");
    }
  }

  const notificationOptions: {
    key: keyof Preferences;
    label: string;
  }[] = [
    { key: "notify_orders", label: "Order updates" },
    { key: "notify_promotions", label: "Special offers and promotions" },
    { key: "notify_plant_tips", label: "Plant care tips and recommendations" },
  ];

  return (
    <div className="pw-settings-panel">

      <div className="pw-settings-heading">
        <Settings size={30} />
        <div>
          <h1>Account Settings</h1>
          <p>Manage your account preferences and security.</p>
        </div>
      </div>

      {message && (
        <p
          role={failed ? "alert" : "status"}
          className={failed ? "pw-address-error" : "pw-address-success"}
        >
          {message}
        </p>
      )}

      <section className="pw-settings-card">
        <h2><ShieldCheck /> Password &amp; Security</h2>
        <p>Keep your account safe by updating your password.</p>

        <form onSubmit={changePassword}>
          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </label>

          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
            />
          </label>

          <label>
            Confirm new password
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
            />
          </label>

          <small>Use at least 8 characters.</small>

          <button disabled={!!busy} type="submit">
            {busy === "password" ? "Updating..." : "Update Password"}
          </button>

          <Link href="/forgot-password">
            Forgotten your password?
          </Link>
        </form>
      </section>

      <section className="pw-settings-card">
        <h2><Mail /> Email Address</h2>
        <p>Manage the email address associated with your account.</p>

        <form onSubmit={changeEmail}>
          <label>
            Current email address
            <input type="email" value={email} readOnly />
          </label>

          <label>
            New email address
            <input
              type="email"
              autoComplete="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              value={emailPassword}
              onChange={(e) => setEmailPassword(e.target.value)}
              required
            />
          </label>

          <button disabled={!!busy} type="submit">
            {busy === "email" ? "Updating..." : "Change Email Address"}
          </button>
        </form>
      </section>

      <section className="pw-settings-card">
        <h2><Bell /> Notification Preferences</h2>
        <p>Choose which notifications you would like to receive.</p>

        {loading ? (
          <p>Loading preferences...</p>
        ) : (
          <>
            {notificationOptions.map((option) => (
              <label
                className="pw-settings-toggle-row"
                key={option.key}
              >
                <span>{option.label}</span>

                <input
                  type="checkbox"
                  role="switch"
                  className="pw-settings-toggle"
                  checked={preferences[option.key]}
                  disabled={!!busy || !preferencesReady}
                  onChange={(e) =>
                    setPreferences((previous) => ({
                      ...previous,
                      [option.key]: e.target.checked,
                    }))
                  }
                />
              </label>
            ))}

            <button
              disabled={!!busy || !preferencesReady}
              onClick={savePreferences}
              type="button"
            >
              {busy === "preferences" ? "Saving..." : "Save Preferences"}
            </button>
          </>
        )}
      </section>

    </div>
  );
}
