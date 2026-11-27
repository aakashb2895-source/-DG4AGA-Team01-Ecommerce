"use client";

import { useState } from "react";
import SignOutButton from "./sign-out-button";

type MyAccountMenuProps = {
  email?: string;
};

export default function MyAccountMenu({ email }: MyAccountMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className="account-menu"
      onKeyDown={(event) => {
        if (event.key === "Escape") setIsOpen(false);
      }}
    >
      <button
        type="button"
        className="account-menu-trigger"
        aria-expanded={isOpen}
        aria-controls="account-menu-panel"
        onClick={() => setIsOpen((open) => !open)}
      >
        <svg
          width="23"
          height="23"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="7" r="4" />
          <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
        </svg>
        <span>My Account</span>
      </button>

      {isOpen && (
        <div
          id="account-menu-panel"
          className="account-menu-panel"
        >
          <p className="account-menu-email">
            {email ?? "Signed in"}
          </p>
          <SignOutButton />
        </div>
      )}
    </div>
  );
}
