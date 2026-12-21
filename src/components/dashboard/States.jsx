"use client";

import { BanIcon } from "@/components/dashboard/icons";

// Shared heading row for the staff dashboard pages.
export const PageHeader = ({ title, subtitle, children }) => (
  <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      )}
    </div>
    {children && (
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {children}
      </div>
    )}
  </header>
);

// Friendly error card with an optional retry button and extra actions.
export const ErrorState = ({
  title = "Something went wrong",
  message,
  onRetry,
  children,
}) => (
  <section
    role="alert"
    className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 px-6 py-10 text-center"
  >
    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-rose-600 shadow-sm">
      <BanIcon />
    </span>
    <h2 className="mt-3 text-base font-bold text-rose-800 sm:text-lg">
      {title}
    </h2>
    <p className="mt-1 max-w-md text-sm text-rose-600">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
      >
        Try Again
      </button>
    )}
    {children && <div className="mt-4">{children}</div>}
  </section>
);

// Centered empty state card used when a list has no rows yet.
export const EmptyState = ({ icon, title, description, children }) => (
  <section className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-sm sm:py-16">
    <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
      {icon}
    </span>
    <h2 className="mt-4 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
      {title}
    </h2>
    {description && (
      <p className="mt-2 max-w-sm text-sm text-slate-500">{description}</p>
    )}
    {children && <div className="mt-6">{children}</div>}
  </section>
);

// Simple pulsing placeholder for the data tables.
export const TableSkeleton = ({ rows = 5 }) => (
  <section className="mt-6 animate-pulse overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <div className="flex items-center gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="h-3 flex-1 rounded-full bg-slate-200" />
      ))}
    </div>
    <div className="divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div
          key={rowIndex}
          className="flex items-center gap-4 px-5 py-4 sm:px-6"
        >
          <div className="h-12 w-12 shrink-0 rounded-xl bg-slate-200" />
          <div className="h-4 flex-1 rounded-full bg-slate-100" />
          <div className="hidden h-4 w-20 rounded-full bg-slate-100 sm:block" />
          <div className="hidden h-4 w-16 rounded-full bg-slate-100 md:block" />
          <div className="h-4 w-20 rounded-full bg-slate-200" />
        </div>
      ))}
    </div>
  </section>
);

// Small pulsing placeholders for the 8-card stats grids.
export const StatCardsSkeleton = ({ count = 8 }) => (
  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {Array.from({ length: count }).map((_, index) => (
      <div
        key={index}
        className="flex animate-pulse items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="h-11 w-11 shrink-0 rounded-2xl bg-slate-200 sm:h-14 sm:w-14" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-3 w-20 max-w-full rounded-full bg-slate-200" />
          <div className="h-6 w-12 rounded-full bg-slate-200" />
        </div>
      </div>
    ))}
  </div>
);
