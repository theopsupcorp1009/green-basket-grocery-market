"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { globalToastOptions } from "@/lib/toast";
import { isValidEmail } from "@/lib/validation";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Shop Marketplace", href: "/shop" },
  { label: "AI Grocery Assistant", href: "#ai-assistant" },
  { label: "Error Page Preview", href: "/404" },
];

const supportItems = [
  "SSLCommerz & Stripe Gateway",
  "Cash on Delivery",
  "Order Tracking & Refunds",
];

const Footer = () => {
  const [email, setEmail] = useState("");

  const handleJoinDeals = (event) => {
    event.preventDefault();

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      toast.error(
        "Please enter your email address to join weekly deals.",
        globalToastOptions
      );
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      toast.error("Please enter a valid email address.", globalToastOptions);
      return;
    }

    toast.success(
      "You're subscribed! Weekly deals are on their way.",
      globalToastOptions
    );
    setEmail("");
  };

  return (
    <footer className="w-full bg-slate-900 text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="hidden md:block">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 9h14l-1.3 9.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8L5 9Z" />
                  <path d="M9 9l1.5-5M15 9l-1.5-5" />
                  <path d="M9.5 13v3M14.5 13v3" />
                </svg>
              </span>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Green<span className="text-emerald-400">Basket</span>
              </span>
            </Link>

            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              Smart Grocery Marketplace &amp; Delivery System connecting
              customers with trusted local stores.
            </p>

            <div className="mt-6 flex items-center gap-3">
              {/* X (Twitter) */}
              <a
                href="#"
                aria-label="X"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-200 transition-colors hover:bg-emerald-600 hover:text-white"
              >
                <svg
                  className="h-4 w-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>

              {/* Facebook */}
              <a
                href="#"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-200 transition-colors hover:bg-emerald-600 hover:text-white"
              >
                <svg
                  className="h-4 w-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5H16.7V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.6V21h3.2z" />
                </svg>
              </a>

              {/* Instagram */}
              <a
                href="#"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-200 transition-colors hover:bg-emerald-600 hover:text-white"
              >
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
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-3">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm font-medium text-slate-200 transition-colors hover:text-emerald-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Payments & Support */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Payments &amp; Support
            </h3>
            <ul className="mt-4 space-y-3">
              {supportItems.map((item) => (
                <li key={item} className="text-sm text-slate-400">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Weekly Deals */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Weekly Deals
            </h3>
            <p className="mt-4 text-sm text-slate-400">
              Get fresh discounts from partner stores.
            </p>
            <form
              onSubmit={handleJoinDeals}
              noValidate
              className="mt-4 flex items-center gap-2"
            >
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Your email..."
                aria-label="Your email"
                className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                Join
              </button>
            </form>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 border-t border-slate-800 pt-6">
          <div className="flex flex-col items-center justify-between gap-2 text-xs text-slate-500 md:flex-row">
            <p>
              © 2026 GreenBasket Smart Grocery Marketplace. All rights reserved.
            </p>
            <p>Role-Based Access • SSLCommerz/Stripe • Gemini AI</p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
