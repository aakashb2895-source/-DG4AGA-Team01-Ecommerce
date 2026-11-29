"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { UserRound, Lock } from "lucide-react";

type Profile = {
  first_name: string;
  last_name: string;
  phone: string;
  created_at: string;
};

type Props = {
  profile: Profile;
  email: string;
};

export default function ProfileForm({
  profile,
  email,
}: Props) {
  const router = useRouter();

  const [firstName, setFirstName] = useState(profile.first_name);
  const [lastName, setLastName] = useState(profile.last_name);
  const [phone, setPhone] = useState(profile.phone);
  const [saved, setSaved] = useState(profile);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setFailed(false);

    if (!firstName.trim() || !lastName.trim()) {
      setFailed(true);
      setMessage("Please enter your first and last name.");
      return;
    }

    if (phone.trim() && !/^\+?[0-9 ()-]{7,25}$/.test(phone.trim())) {
      setFailed(true);
      setMessage("Please enter a valid phone number.");
      return;
    }

    setBusy(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please sign in again.");
      }

      const updates = {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone.trim(),
        display_name: firstName.trim(),
      };

      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", user.id)
        .select("id")
        .single();

      if (error) {
        throw new Error("Unable to save your profile.");
      }

      setSaved({
        ...saved,
        first_name: updates.first_name,
        last_name: updates.last_name,
        phone: updates.phone,
      });

      setMessage("Your profile has been updated successfully.");
      router.refresh();

    } catch (error) {
      setFailed(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  function handleCancel() {
    setFirstName(saved.first_name);
    setLastName(saved.last_name);
    setPhone(saved.phone);
    setMessage("");
    setFailed(false);
  }

  return (
    <div className="pw-account-panel pw-profile-panel">

      <div className="pw-profile-heading">
        <div className="pw-account-avatar">
          <UserRound aria-hidden="true" />
        </div>

        <div>
          <h1>My Profile</h1>
          <p>Manage your personal information.</p>
        </div>
      </div>

      <form onSubmit={handleSave}>

        <div className="pw-profile-grid">

          <div>
            <label htmlFor="firstName">First Name</label>
            <input
              id="firstName"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Enter first name"
              maxLength={80}
              autoComplete="given-name"
              required
            />
          </div>

          <div>
            <label htmlFor="lastName">Last Name</label>
            <input
              id="lastName"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Enter last name"
              maxLength={80}
              autoComplete="family-name"
              required
            />
          </div>

        </div>

        <label htmlFor="profileEmail">Email Address</label>

        <div className="pw-profile-locked">
          <input
            id="profileEmail"
            value={email}
            readOnly
          />
          <Lock size={19} aria-hidden="true" />
        </div>

        <label htmlFor="phone">Phone Number</label>

        <input
          id="phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Enter phone number"
          maxLength={25}
          autoComplete="tel"
        />

        <label htmlFor="memberSince">Member Since</label>

        <input
          id="memberSince"
          value={
            profile.created_at
              ? new Date(profile.created_at).toLocaleDateString(
                  "en-GB",
                  { month: "long", year: "numeric" }
                )
              : "Unavailable"
          }
          readOnly
        />

        <div className="pw-profile-actions">
          <button type="submit" disabled={busy}>
            {busy ? "Saving..." : "Save Changes"}
          </button>

          <button
            type="button"
            onClick={handleCancel}
            disabled={busy}
          >
            Cancel
          </button>
        </div>

        {message && (
          <p
            role={failed ? "alert" : "status"}
            className={
              failed
                ? "pw-profile-error"
                : "pw-profile-success"
            }
          >
            {message}
          </p>
        )}

      </form>
    </div>
  );
}
