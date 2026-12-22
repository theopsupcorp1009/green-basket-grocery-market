"use client";

import { useState } from "react";
import Link from "next/link";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { isValidEmail } from "@/lib/validation";

const ArrowLeftIcon = () => (
  <svg
    className="h-4 w-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

const MailIcon = () => (
  <svg
    className="h-7 w-7"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-10 6L2 7" />
  </svg>
);

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const inputClass = error
    ? "w-full rounded-xl border border-rose-400 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
    : "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20";

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError("Email address is required.");
      toast.warning("Please enter your email address.");
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setError("Please enter a valid email address.");
      toast.warning("Please enter a valid email address.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const { error: resetError } = await authClient.requestPasswordReset({
        email: trimmedEmail.toLowerCase(),
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (resetError) {
        toast.error(
          resetError.message ||
            "Could not send the reset link right now. Please try again."
        );
        return;
      }

      setSentTo(trimmedEmail);
      toast.success("Password reset instructions sent. Check your inbox.");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-slate-50 px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        {sentTo ? (
          <div className="text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <MailIcon />
            </span>
            <h1 className="mt-5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Check your inbox
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              If an account exists for{" "}
              <span className="font-semibold text-slate-700">{sentTo}</span>,
              we&apos;ve sent a link to reset your password. The link expires in
              1 hour.
            </p>

            {process.env.NODE_ENV !== "production" && (
              <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs leading-relaxed text-slate-500">
                <span className="font-semibold text-slate-700">Local demo:</span>{" "}
                email delivery isn&apos;t configured yet, so the reset link is
                printed in the Next.js server console instead.
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => {
                  setSentTo("");
                  setEmail("");
                }}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700"
              >
                Use a different email
              </button>
              <Link
                href="/sign-in"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-center text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Forgot Your Password?
            </h1>
            <p className="mt-2 text-center text-sm leading-relaxed text-slate-500">
              Enter the email linked to your GreenBasket account and we&apos;ll
              send you a secure link to choose a new password.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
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
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                  placeholder="you@greenbasket.io"
                  autoComplete="email"
                  aria-invalid={error ? "true" : "false"}
                  className={inputClass}
                />
                {error && (
                  <p className="mt-1 text-xs text-rose-600">{error}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                )}
                {loading ? "Sending Reset Link..." : "Send Reset Link"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Remembered your password?{" "}
              <Link
                href="/sign-in"
                className="font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Sign in here
              </Link>
            </p>

            <p className="mt-3 text-center">
              <Link
                href="/sign-in"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-emerald-700"
              >
                <ArrowLeftIcon />
                Back to Sign In
              </Link>
            </p>
          </>
        )}
      </div>

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default ForgotPasswordPage;
