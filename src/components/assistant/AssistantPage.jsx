"use client";

import Link from "next/link";
import AssistantChat from "./AssistantChat";

const highlights = [
  {
    title: "Weekly grocery lists",
    description:
      "Share your budget, family size or favorite meals and get a ready-to-shop list.",
    icon: (
      <>
        <path d="M8 6h12M8 12h12M8 18h12" />
        <circle cx="3.5" cy="6" r="1" fill="currentColor" stroke="none" />
        <circle cx="3.5" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="3.5" cy="18" r="1" fill="currentColor" stroke="none" />
      </>
    ),
  },
  {
    title: "Meal prep made simple",
    description:
      "Get breakfast, lunch and dinner ideas built from fresh catalog ingredients.",
    icon: (
      <>
        <path d="M4 11h16a8 8 0 0 1-16 0Z" />
        <path d="M9 11V7.5a3 3 0 0 1 6 0V11" />
        <path d="M8 21h8" />
      </>
    ),
  },
  {
    title: "Units & portions",
    description:
      "Convert cups, grams, ounces and serving sizes without leaving the chat.",
    icon: (
      <>
        <path d="M7 4v16M7 4 4 7M7 4l3 3" />
        <path d="M17 20V4M17 20l-3-3M17 20l3-3" />
      </>
    ),
  },
  {
    title: "In-stock alternatives",
    description:
      "See what is out of stock today and swap it for a great pick from our stores.",
    icon: (
      <>
        <path d="M4 8h13l-3-3M20 16H7l3 3" />
        <path d="M17 8l3 3-3 3" />
      </>
    ),
  },
];

export default function AssistantPage() {
  return (
    <section className="relative overflow-x-clip bg-gradient-to-b from-emerald-50/80 via-white to-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-teal-100/60 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        {/*
          Mobile: heading -> chat -> highlights.
          md+: heading + highlights stacked on the left, chat pinned on the right.
        */}
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_384px] lg:gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] xl:gap-14">
          {/* Intro */}
          <div className="min-w-0 md:col-start-1 md:row-start-1">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              AI Grocery Assistant
            </span>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-balance text-slate-900 sm:text-3xl lg:text-4xl">
              Meet your{" "}
              <span className="text-emerald-600">Grocery &amp; Meal Advisor</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Ask GreenBasket AI about weekly shopping lists, quick meal prep,
              unit conversions or better-value swaps. It reads our live catalog,
              so every suggestion is something you can add to your basket
              today.
            </p>
          </div>

          {/* Full-page chat panel */}
          <div className="min-w-0 md:sticky md:top-24 md:col-start-2 md:row-span-2 md:row-start-1">
            <div className="mx-auto h-[min(40rem,calc(100dvh-8rem))] min-h-[28rem] w-full max-w-[440px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_60px_-20px_rgba(15,23,42,0.3)] md:max-h-[780px] md:min-h-[500px] md:max-w-none md:h-[min(42rem,calc(100dvh-9.5rem))]">
              <AssistantChat variant="page" />
            </div>
          </div>

          {/* What the assistant can do */}
          <div className="min-w-0 md:col-start-1 md:row-start-2">
            <ul className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
              {highlights.map((item) => (
                <li
                  key={item.title}
                  className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <svg
                      className="h-[18px] w-[18px]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {item.icon}
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-slate-900">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
              >
                Browse the shop
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              <p className="text-xs text-slate-500">
                Prices and stock are read live on every reply. Your chat is not
                stored by the AI service.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
