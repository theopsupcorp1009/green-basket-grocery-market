"use client";

import { useState } from "react";
import Link from "next/link";

const credentials = [
  {
    label: "Admin",
    email: "admin@greenbasket.io",
    password: "Admin@123",
  },
  {
    label: "Store Manager",
    email: "manager@greenbasket.io",
    password: "Manager@123",
  },
  {
    label: "Customer",
    email: "alex@greenbasket.io",
    password: "Green@123",
  },
];

const GoogleIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#FFC107"
      d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"
    />
    <path
      fill="#FF3D00"
      d="m6.3 14.7 6.6 4.8C14.7 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.1-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.3-.4-3.5z"
    />
  </svg>
);

const SignInPage = () => {
  const [showCredentials, setShowCredentials] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignIn = (e) => {
    e.preventDefault();

  };

  const fillCredentials = (credential) => {
    setEmail(credential.email);
    setPassword(credential.password);
  };

  const handleSignUpWithGoogle = () => {};

  return (
    <div className="w-full bg-slate-50 px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <h1 className="text-center text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Sign In to GreenBasket
        </h1>

        <form onSubmit={handleSignIn} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@greenbasket.io"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="password"
                className="text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-sm font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Forgot Password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
          >
            Login
          </button>

          <button
            type="button"
            onClick={handleSignUpWithGoogle}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <GoogleIcon />
            Continue with Google
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Don&apos;t have an account?{" "}
          <Link
            href="/sign-up"
            className="font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Register here
          </Link>
        </p>

        {/* Testing Credentials */}
        <div className="mt-5 border-t border-slate-200 pt-1">
          <button
            type="button"
            onClick={() => setShowCredentials(!showCredentials)}
            className="flex w-full items-center justify-between gap-2 py-3 text-left"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <svg
                className="h-4 w-4 text-emerald-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="7.5" cy="15.5" r="4.5" />
                <path d="m11 12 9-9M17 6l3 3M14 9l2 2" />
              </svg>
              Submission Credentials (Testing)
            </span>
            <svg
              className={`h-4 w-4 text-slate-500 transition-transform ${
                showCredentials ? "" : "rotate-180"
              }`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 15 6-6 6 6" />
            </svg>
          </button>

          {showCredentials && (
            <div className="rounded-xl border border-slate-200 p-4">
              <ul className="space-y-3">
                {credentials.map((credential) => (
                  <li
                    key={credential.label}
                    className="flex items-center justify-between gap-3 text-xs text-slate-600 sm:text-[13px]"
                  >
                    <span>
                      <span className="font-bold text-slate-700">
                        {credential.label}:
                      </span>{" "}
                      {credential.email} / {credential.password}
                    </span>
                    <button
                      type="button"
                      onClick={() => fillCredentials(credential)}
                      className="shrink-0 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                    >
                      Fill
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SignInPage;
