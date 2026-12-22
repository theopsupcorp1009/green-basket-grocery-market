"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  primaryActionClass,
  secondaryActionClass,
} from "@/components/common/NotFoundView";

// Dashboard-scoped error boundary: keeps the sidebar and Navbar visible while
// showing a friendly recovery card in the content area.
export default function DashboardError({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section
      role="alert"
      className="mt-2 flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 px-5 py-12 text-center sm:px-8"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-rose-600 shadow-sm">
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
          <path d="M10.3 3.9 2.6 17.1A1.9 1.9 0 0 0 4.3 20h15.4a1.9 1.9 0 0 0 1.7-2.9L13.7 3.9a1.9 1.9 0 0 0-3.4 0Z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
      </span>

      <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-700 sm:text-xs">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        Something went wrong
      </span>

      <h1 className="mt-3 text-xl font-extrabold tracking-tight text-rose-900 sm:text-2xl">
        This section couldn&apos;t load.
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-rose-700/80">
        An unexpected error interrupted this dashboard view. Try again — if the
        problem continues, head back to your dashboard home.
      </p>

      {error?.digest && (
        <p className="mt-3 rounded-full bg-white px-3 py-1 font-mono text-[11px] text-rose-500">
          Reference: {error.digest}
        </p>
      )}

      <div className="mt-6 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
        <button
          type="button"
          onClick={() => retry()}
          className={primaryActionClass}
        >
          Try Again
        </button>
        <Link href="/dashboard" className={secondaryActionClass}>
          Back to Dashboard
        </Link>
      </div>
    </section>
  );
}
