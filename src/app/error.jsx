"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  primaryActionClass,
  secondaryActionClass,
} from "@/components/common/NotFoundView";

// Root error boundary: catches unexpected errors in pages and nested layouts
// (the root layout with Navbar/Footer stays mounted around this screen).
export default function Error({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section
      role="alert"
      className="relative flex min-h-[70vh] w-full flex-col items-center justify-center overflow-hidden bg-slate-50 px-4 py-14 text-center sm:px-6 sm:py-20"
    >
      <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-rose-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-amber-100/50 blur-3xl" />

      <div className="relative flex w-full max-w-xl flex-col items-center">
        <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-white text-rose-600 shadow-lg shadow-rose-100 ring-1 ring-rose-100">
          <span className="absolute -inset-3 rounded-[32px] bg-rose-100/60 blur-xl" />
          <svg
            className="relative h-11 w-11"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10.3 3.9 2.6 17.1A1.9 1.9 0 0 0 4.3 20h15.4a1.9 1.9 0 0 0 1.7-2.9L13.7 3.9a1.9 1.9 0 0 0-3.4 0Z" />
            <path d="M12 9v4M12 17h.01" />
          </svg>
        </div>

        <span className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-rose-100 bg-rose-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-700 sm:text-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Something went wrong
        </span>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          We hit a snag while loading this page.
        </h1>

        <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-500 sm:text-base">
          An unexpected error interrupted your visit. Your cart and account
          are safe — try again, or head back to familiar ground.
        </p>

        {error?.digest && (
          <p className="mt-3 rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] text-slate-500">
            Reference: {error.digest}
          </p>
        )}

        <div className="mt-7 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={() => retry()}
            className={primaryActionClass}
          >
            Try Again
          </button>
          <Link href="/" className={secondaryActionClass}>
            Back to Home
          </Link>
          <Link href="/dashboard" className={secondaryActionClass}>
            Go to Dashboard
          </Link>
        </div>
      </div>
    </section>
  );
}
