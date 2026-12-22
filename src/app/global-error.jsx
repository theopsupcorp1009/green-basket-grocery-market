"use client";

import "./globals.css";

// Last-resort boundary for errors thrown inside the root layout itself.
// It replaces the whole document, so it renders its own <html> and <body>.
export default function GlobalError({ error, retry }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-slate-50 p-4 font-sans text-slate-900 antialiased sm:p-6">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <svg
              className="h-8 w-8"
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

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">
            GreenBasket couldn&apos;t load.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            An unexpected error interrupted the app. Please try again — if it
            keeps happening, reload the page.
          </p>

          {error?.digest && (
            <p className="mt-3 rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] text-slate-500">
              Reference: {error.digest}
            </p>
          )}

          <button
            type="button"
            onClick={() => retry()}
            className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
          >
            Try Again
          </button>
          {/* Plain anchor on purpose: this boundary replaces the root layout, so a full reload is safest. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            className="mt-3 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700"
          >
            Back to Home
          </a>
        </div>
      </body>
    </html>
  );
}
