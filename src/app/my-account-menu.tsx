import Link from "next/link";

type MyAccountMenuProps = {
  email?: string;
};

export default function MyAccountMenu(
  _props: MyAccountMenuProps
) {
  return (
    <Link
      href="/my-account"
      aria-label="My Account"
      className="account-link"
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
    </Link>
  );
}