"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { AuthFormSkeleton } from "@/components/common/Skeletons";

const CheckCircleIcon = ({ active }) => (
  <svg
    className={`h-3.5 w-3.5 ${active ? "text-emerald-600" : "text-slate-300"}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12.5 2.5 2.5 4.5-5" />
  </svg>
);

const KeyIcon = () => (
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
    <circle cx="7.5" cy="15.5" r="4.5" />
    <path d="m10.8 12.2 8.2-8.2M16 7l2.5 2.5M19 4l2 2" />
  </svg>
);

const ResetPasswordContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const linkError = searchParams.get("error") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const passwordChecks = {
    length: newPassword.length >= 6,
    uppercase: /[A-Z]/.test(newPassword),
    lowercase: /[a-z]/.test(newPassword),
  };
  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  const inputClass = (field) => {
    const borderClass = errors[field]
      ? "border-rose-400 focus:border-rose-400 focus:ring-rose-500/20"
      : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20";

    return `w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${borderClass}`;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = {};

    if (!newPassword) {
      nextErrors.newPassword = "New password is required.";
    } else if (!passwordChecks.length) {
      nextErrors.newPassword = "Password must be at least 6 characters long.";
    } else if (!passwordChecks.uppercase || !passwordChecks.lowercase) {
      nextErrors.newPassword =
        "Password must include at least one uppercase and one lowercase letter.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your new password.";
    } else if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      toast.warning("Please fix the highlighted fields.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await authClient.resetPassword({
        newPassword,
        token,
      });

      if (error) {
        toast.error(
          error.message ||
            "This reset link is invalid or has expired. Please request a new one."
        );
        return;
      }

      toast.success("Password updated successfully. You can sign in now.");
      setTimeout(() => {
        router.push("/sign-in");
      }, 1000);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const linkInvalid = !token || linkError === "INVALID_TOKEN";

  return (
    <div className="w-full bg-slate-50 px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        {linkInvalid ? (
          <div className="text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <KeyIcon />
            </span>
            <h1 className="mt-5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Reset link is invalid or expired
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Password reset links can only be used once and expire after 1
              hour. Request a fresh link to continue.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/forgot-password"
                className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
              >
                Request a New Link
              </Link>
              <Link
                href="/sign-in"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-center text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Choose a New Password
            </h1>
            <p className="mt-2 text-center text-sm leading-relaxed text-slate-500">
              Pick a strong password you haven&apos;t used before. You&apos;ll
              use it the next time you sign in.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="new-password"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    setErrors((prev) => ({ ...prev, newPassword: "" }));
                  }}
                  placeholder="Min 6 chars, 1 uppercase, 1 lowercase"
                  autoComplete="new-password"
                  aria-invalid={errors.newPassword ? "true" : "false"}
                  className={inputClass("newPassword")}
                />

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span
                    className={`flex items-center gap-1.5 ${
                      passwordChecks.length
                        ? "font-medium text-emerald-600"
                        : "text-slate-500"
                    }`}
                  >
                    <CheckCircleIcon active={passwordChecks.length} />
                    At least 6 chars
                  </span>
                  <span
                    className={`flex items-center gap-1.5 ${
                      passwordChecks.uppercase
                        ? "font-medium text-emerald-600"
                        : "text-slate-500"
                    }`}
                  >
                    <CheckCircleIcon active={passwordChecks.uppercase} />
                    1 uppercase
                  </span>
                  <span
                    className={`flex items-center gap-1.5 ${
                      passwordChecks.lowercase
                        ? "font-medium text-emerald-600"
                        : "text-slate-500"
                    }`}
                  >
                    <CheckCircleIcon active={passwordChecks.lowercase} />
                    1 lowercase
                  </span>
                </div>

                {errors.newPassword && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.newPassword}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setErrors((prev) => ({ ...prev, confirmPassword: "" }));
                  }}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                  aria-invalid={errors.confirmPassword ? "true" : "false"}
                  className={inputClass("confirmPassword")}
                />
                {confirmPassword.length > 0 && !errors.confirmPassword && (
                  <p
                    className={`mt-1 text-xs ${
                      passwordsMatch ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {passwordsMatch
                      ? "Passwords match."
                      : "Passwords do not match yet."}
                  </p>
                )}
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.confirmPassword}
                  </p>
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
                {loading ? "Updating Password..." : "Update Password"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Need a new link?{" "}
              <Link
                href="/forgot-password"
                className="font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Request another reset email
              </Link>
            </p>
          </>
        )}
      </div>

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

const ResetPasswordPage = () => (
  <Suspense fallback={<AuthFormSkeleton fields={2} showSocial={false} />}>
    <ResetPasswordContent />
  </Suspense>
);

export default ResetPasswordPage;
