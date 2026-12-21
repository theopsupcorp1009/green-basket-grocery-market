"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import StatCard from "@/components/dashboard/StatCard";
import OrderStatusBadge from "@/components/dashboard/OrderStatusBadge";
import {
  formatCount,
  formatCurrency,
  formatOrderDate,
  formatOrderNumber,
} from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const FALLBACK_IMAGE =
  "https://placehold.co/400x300/ECFDF5/059669?text=Fresh+Item";
const CART_PREVIEW_LIMIT = 3;

const percentOfOrders = (count, totalOrders) => {
  if (!totalOrders) return 0;
  return Math.round((Number(count) / Number(totalOrders)) * 100);
};

const getBannerMessage = ({ loading, error, stats }) => {
  if (loading) {
    return "Loading your latest orders and basket updates...";
  }

  if (error || !stats) {
    return "Your fresh picks are always waiting in the shop while we refresh your account summary.";
  }

  if (stats.totalOrders === 0) {
    return "You haven't placed an order yet. Explore fresh groceries from local stores and get them delivered straight to your door.";
  }

  if (stats.pending > 0) {
    const orderWord = stats.pending === 1 ? "order" : "orders";
    return `You have ${stats.pending} ${orderWord} pending right now. Track your deliveries, restock your basket, or discover this week's fresh deals.`;
  }

  return "Your kitchen is all set! Explore this week's fresh deals and restock your basket whenever you need.";
};

/* ---------- Icons ---------- */

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

const BagIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <path d="M5 8h14l-1 12H6L5 8Z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </svg>
);

const ClockIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const CheckCircleIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </svg>
);

const BanIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="m5.7 5.7 12.6 12.6" />
  </svg>
);

const ArrowRightIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const ArrowUpRightIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M7 17 17 7M7 7h10v10" />
  </svg>
);

const StoreIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
    <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
    <path d="M9 20v-5h6v5" />
  </svg>
);

const CartIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="9" cy="20" r="1.5" fill="currentColor" />
    <circle cx="17" cy="20" r="1.5" fill="currentColor" />
    <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L20 8H6" />
  </svg>
);

const ReceiptIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M6 2h12v20l-2-1.5L14 22l-2-1.5L10 22l-2-1.5L6 22V2Z" />
    <path d="M9 7h6M9 11h6M9 15h4" />
  </svg>
);

const CardIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M2 10h20" />
  </svg>
);

const UserIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);

const LeafIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg className={className} {...iconProps}>
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z" />
    <path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12" />
  </svg>
);

const SparkleIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
    <path d="M19 16v4M17 18h4" />
  </svg>
);

/* ---------- Quick Actions ---------- */

const QUICK_ACTIONS = [
  {
    label: "Browse Shop",
    description: "Explore fresh groceries",
    href: "/shop",
    icon: StoreIcon,
  },
  {
    label: "My Orders",
    description: "Track and manage orders",
    href: "/dashboard/customer/orders",
    icon: ReceiptIcon,
  },
  {
    label: "Checkout",
    description: "Complete your purchase",
    href: "/dashboard/customer/checkout",
    icon: CardIcon,
  },
  {
    label: "Profile",
    description: "Update your details",
    href: "/dashboard/customer/profile",
    icon: UserIcon,
  },
];

/* ---------- Loading Skeletons ---------- */

const StatCardSkeleton = () => (
  <div className="flex animate-pulse items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:gap-4 sm:p-5">
    <div className="h-11 w-11 shrink-0 rounded-2xl bg-slate-200 sm:h-14 sm:w-14" />
    <div className="min-w-0 flex-1 space-y-2">
      <div className="h-3 w-20 rounded-full bg-slate-200" />
      <div className="h-6 w-12 rounded-full bg-slate-200" />
      <div className="h-2.5 w-16 rounded-full bg-slate-100" />
    </div>
  </div>
);

const RecentOrdersSkeleton = () => (
  <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
      <div className="animate-pulse space-y-2">
        <div className="h-4 w-32 rounded-full bg-slate-200" />
        <div className="h-3 w-56 max-w-full rounded-full bg-slate-100" />
      </div>
      <div className="h-9 w-24 animate-pulse rounded-xl bg-slate-200" />
    </div>
    <div className="animate-pulse divide-y divide-slate-100">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6"
        >
          <div className="h-4 w-16 rounded-full bg-slate-200" />
          <div className="hidden h-4 w-36 rounded-full bg-slate-100 sm:block" />
          <div className="hidden h-4 w-20 rounded-full bg-slate-100 md:block" />
          <div className="h-4 w-14 rounded-full bg-slate-200" />
          <div className="h-6 w-20 rounded-full bg-slate-100" />
        </div>
      ))}
    </div>
  </section>
);

const ExtrasSkeleton = () => (
  <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
    <div className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-3">
      <div className="h-4 w-24 rounded-full bg-slate-200" />
      <div className="mt-2 h-3 w-44 rounded-full bg-slate-100" />
      <div className="mt-5 space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3">
            <div className="h-14 w-14 shrink-0 rounded-xl bg-slate-200" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/2 rounded-full bg-slate-200" />
              <div className="h-3 w-1/3 rounded-full bg-slate-100" />
            </div>
            <div className="h-4 w-12 rounded-full bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="mt-5 h-20 rounded-2xl bg-slate-100" />
    </div>
    <div className="space-y-6 xl:col-span-2">
      <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      <div className="h-52 animate-pulse rounded-2xl bg-slate-200" />
    </div>
  </div>
);

/* ---------- Page ---------- */

const CustomerOverviewPage = () => {
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const userId = user?.id;

  const { cartItems, cartCount, cartSubtotal } = useCart();
  const { wishlistCount } = useWishlist();

  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();

    const loadOverview = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/customers/overview?userId=${encodeURIComponent(
            userId
          )}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch customer overview");
        }

        const data = await response.json();
        const nextStats = data?.stats || {};

        setStats({
          totalOrders: Number(nextStats.totalOrders) || 0,
          pending: Number(nextStats.pending) || 0,
          completed: Number(nextStats.completed) || 0,
          cancelled: Number(nextStats.cancelled) || 0,
          totalSpent: Number(nextStats.totalSpent) || 0,
          activeOrders: Number(nextStats.activeOrders) || 0,
        });
        setRecentOrders(
          Array.isArray(data?.recentOrders) ? data.recentOrders : []
        );
      } catch (err) {
        if (err?.name === "AbortError") return;

        setStats(null);
        setRecentOrders([]);
        setError("Could not load your overview. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadOverview();

    return () => controller.abort();
  }, [userId, reloadKey]);

  const displayName = user?.name?.trim() || "Friend";
  const hasStats = Boolean(stats) && !error;

  const previewItems = cartItems.slice(0, CART_PREVIEW_LIMIT);
  const hiddenCartCount = Math.max(cartItems.length - CART_PREVIEW_LIMIT, 0);

  const bannerMessage = getBannerMessage({ loading, error, stats });

  return (
    <div className="w-full">
      {/* Page Heading */}
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Customer Overview
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Welcome back, {displayName}.
        </p>
      </header>

      {/* Welcome Banner */}
      <section
        aria-labelledby="welcome-banner-heading"
        className="relative mt-5 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-emerald-800 p-5 text-white shadow-lg shadow-emerald-600/10 sm:p-7 lg:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-emerald-300/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-28 h-48 w-48 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 bottom-0 h-32 w-32 rounded-full bg-emerald-400/20 blur-xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-50 ring-1 ring-inset ring-white/20">
              <LeafIcon />
              Fresh picks, delivered fast
            </span>

            <h2
              id="welcome-banner-heading"
              className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl"
            >
              Welcome, {displayName}!
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-emerald-50/90 sm:text-base">
              {bannerMessage}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                href="/shop"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-50 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                Start Shopping
                <ArrowRightIcon />
              </Link>

              {hasStats && (
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white">
                  <BagIcon className="h-4 w-4" />
                  {formatCount(stats.activeOrders)}{" "}
                  {stats.activeOrders === 1 ? "active order" : "active orders"}
                </span>
              )}
            </div>
          </div>

          {/* Decorative basket tile (desktop / tablet) */}
          <div
            aria-hidden="true"
            className="relative hidden shrink-0 sm:flex lg:pr-2"
          >
            <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-white/10 ring-1 ring-inset ring-white/25 backdrop-blur-sm lg:h-28 lg:w-28">
              <BagIcon className="h-11 w-11 text-white lg:h-14 lg:w-14" />
            </div>
            <span className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-400 text-amber-950 shadow-md">
              <SparkleIcon />
            </span>
          </div>
        </div>
      </section>

      {/* Error State */}
      {error && (
        <section
          role="alert"
          className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 px-6 py-10 text-center"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-rose-600 shadow-sm">
            <BanIcon />
          </span>
          <h2 className="mt-3 text-base font-bold text-rose-800 sm:text-lg">
            Something went wrong
          </h2>
          <p className="mt-1 max-w-md text-sm text-rose-600">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            Try Again
          </button>
        </section>
      )}

      {/* Loading State */}
      {!error && loading && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <StatCardSkeleton key={index} />
            ))}
          </div>
          <RecentOrdersSkeleton />
          <ExtrasSkeleton />
        </>
      )}

      {/* Loaded Content */}
      {!error && !loading && stats && (
        <>
          {/* KPI Cards */}
          <section
            aria-label="Order statistics"
            className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard
              label="Total Orders"
              value={formatCount(stats.totalOrders)}
              hint={
                stats.activeOrders > 0
                  ? `${formatCount(stats.activeOrders)} active now`
                  : "No active orders"
              }
              icon={<BagIcon className="h-5 w-5 sm:h-6 sm:w-6" />}
              iconBgClass="bg-emerald-50"
              iconTextClass="text-emerald-600"
              href="/dashboard/customer/orders"
            />
            <StatCard
              label="Pending"
              value={formatCount(stats.pending)}
              hint={`${percentOfOrders(
                stats.pending,
                stats.totalOrders
              )}% of all orders`}
              icon={<ClockIcon className="h-5 w-5 sm:h-6 sm:w-6" />}
              iconBgClass="bg-amber-50"
              iconTextClass="text-amber-600"
              href="/dashboard/customer/orders?status=Pending"
            />
            <StatCard
              label="Completed"
              value={formatCount(stats.completed)}
              hint={`${percentOfOrders(
                stats.completed,
                stats.totalOrders
              )}% of all orders`}
              icon={<CheckCircleIcon className="h-5 w-5 sm:h-6 sm:w-6" />}
              iconBgClass="bg-emerald-50"
              iconTextClass="text-emerald-600"
              href="/dashboard/customer/orders?status=Delivered"
            />
            <StatCard
              label="Cancelled"
              value={formatCount(stats.cancelled)}
              hint={`${percentOfOrders(
                stats.cancelled,
                stats.totalOrders
              )}% of all orders`}
              icon={<BanIcon className="h-5 w-5 sm:h-6 sm:w-6" />}
              iconBgClass="bg-rose-50"
              iconTextClass="text-rose-600"
              href="/dashboard/customer/orders?status=Cancelled"
            />
          </section>

          {/* Recent Orders */}
          <section
            aria-labelledby="recent-orders-heading"
            className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="recent-orders-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  Recent Orders
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Your latest grocery orders and their current statuses.
                </p>
              </div>

              <Link
                href="/dashboard/customer/orders"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:text-sm"
              >
                View All
                <ArrowUpRightIcon />
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <BagIcon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  No orders yet
                </h3>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  When you place your first order, it will show up here so you
                  can track its status.
                </p>
                <Link
                  href="/shop"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700"
                >
                  Start Shopping
                  <ArrowRightIcon />
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <caption className="sr-only">
                    Your most recent grocery orders
                  </caption>
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th scope="col" className="px-5 py-3 sm:px-6">
                        Order #
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Store
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Date
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Total
                      </th>
                      <th scope="col" className="px-5 py-3 sm:px-6">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentOrders.map((order) => (
                      <tr
                        key={order._id || order.orderNumber}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="whitespace-nowrap px-5 py-4 font-bold text-slate-900 sm:px-6">
                          {formatOrderNumber(order.orderNumber)}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                              <StoreIcon />
                            </span>
                            <span className="font-medium text-slate-700">
                              {order.storeName || "GreenBasket Store"}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                          {formatOrderDate(order.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-900">
                          {formatCurrency(order.totalAmount)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                          <OrderStatusBadge status={order.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Cart Preview + Quick Actions + Snapshot */}
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
            {/* Your Cart */}
            <section
              aria-labelledby="your-cart-heading"
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2
                    id="your-cart-heading"
                    className="text-base font-bold text-slate-900 sm:text-lg"
                  >
                    Your Cart
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    {cartCount > 0
                      ? `${formatCount(cartCount)} ${
                          cartCount === 1 ? "item" : "items"
                        } ready for checkout.`
                      : "Your basket is waiting to be filled."}
                  </p>
                </div>

                <Link
                  href="/dashboard/customer/cart"
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:text-sm"
                >
                  View Cart
                  <ArrowUpRightIcon />
                </Link>
              </div>

              {cartItems.length === 0 ? (
                <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                    <CartIcon />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">
                    Your cart is empty
                  </h3>
                  <p className="mt-1 max-w-xs text-xs text-slate-500 sm:text-sm">
                    Add fresh fruits, vegetables, and pantry staples to see them
                    here.
                  </p>
                  <Link
                    href="/shop"
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700"
                  >
                    Browse Products
                    <ArrowRightIcon />
                  </Link>
                </div>
              ) : (
                <>
                  <ul className="mt-4 divide-y divide-slate-100">
                    {previewItems.map((item) => {
                      const lineTotal =
                        (Number(item.price) || 0) * (Number(item.quantity) || 0);

                      return (
                        <li
                          key={item._id}
                          className="flex items-center gap-3 py-3 first:pt-1"
                        >
                          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
                            <Image
                              src={item.image || FALLBACK_IMAGE}
                              alt={item.name || "Cart product"}
                              fill
                              sizes="56px"
                              loading="eager"
                              unoptimized
                              className="object-cover"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {item.name}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {item.storeName || "GreenBasket Store"} ·{" "}
                              {formatCurrency(item.price)} each
                            </p>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-sm font-bold text-slate-900">
                              {formatCurrency(lineTotal)}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Qty {formatCount(item.quantity)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {hiddenCartCount > 0 && (
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      + {hiddenCartCount} more{" "}
                      {hiddenCartCount === 1 ? "product" : "products"} in your
                      cart
                    </p>
                  )}

                  <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Cart Subtotal
                      </p>
                      <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                        {formatCurrency(cartSubtotal)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href="/dashboard/customer/cart"
                        className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 sm:flex-none"
                      >
                        View Cart
                      </Link>
                      <Link
                        href="/dashboard/customer/checkout"
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 sm:flex-none"
                      >
                        Checkout
                        <ArrowRightIcon />
                      </Link>
                    </div>
                  </div>

                  <p className="mt-2 text-[11px] text-slate-500">
                    Delivery charges and discounts are calculated at checkout.
                  </p>
                </>
              )}
            </section>

            {/* Right Column: Quick Actions + Snapshot */}
            <div className="flex flex-col gap-6 xl:col-span-2">
              <section
                aria-labelledby="quick-actions-heading"
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
              >
                <h2
                  id="quick-actions-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  Quick Actions
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Jump straight to what you need.
                </p>

                <ul className="mt-4 space-y-2.5">
                  {QUICK_ACTIONS.map((action) => {
                    const Icon = action.icon;

                    return (
                      <li key={action.href}>
                        <Link
                          href={action.href}
                          className="group flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 transition-all duration-200 hover:border-emerald-300 hover:bg-emerald-50/70 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-600 shadow-sm">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-slate-900 transition-colors group-hover:text-emerald-800">
                              {action.label}
                            </span>
                            <span className="block truncate text-xs text-slate-500">
                              {action.description}
                            </span>
                          </span>
                          <ArrowRightIcon className="h-4 w-4 shrink-0 text-slate-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section
                aria-labelledby="account-snapshot-heading"
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
              >
                <h2
                  id="account-snapshot-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  Account Snapshot
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  A quick look at your GreenBasket activity. Select a tile to
                  open it.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <Link
                    href="/dashboard/customer/orders?status=Delivered"
                    title="Open delivered orders"
                    className="group block rounded-xl bg-emerald-50/80 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    <span className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Total Spent
                      <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                    <span className="mt-1 block break-words text-lg font-extrabold leading-tight text-slate-900 sm:text-xl">
                      {formatCurrency(stats.totalSpent)}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                      On delivered orders
                    </span>
                  </Link>

                  <Link
                    href="/dashboard/customer/orders?status=Active"
                    title="Open active orders"
                    className="group block rounded-xl bg-amber-50/80 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    <span className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-700">
                      Active Orders
                      <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                    <span className="mt-1 block text-lg font-extrabold leading-tight text-slate-900 sm:text-xl">
                      {formatCount(stats.activeOrders)}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                      In progress right now
                    </span>
                  </Link>

                  <Link
                    href="/dashboard/customer/wishlist"
                    title="Open my wishlist"
                    className="group block rounded-xl bg-rose-50/70 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    <span className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-rose-700">
                      Wishlist
                      <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                    <span className="mt-1 block text-lg font-extrabold leading-tight text-slate-900 sm:text-xl">
                      {formatCount(wishlistCount)}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                      Saved products
                    </span>
                  </Link>

                  <Link
                    href="/dashboard/customer/cart"
                    title="Open my cart"
                    className="group block rounded-xl bg-slate-50 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    <span className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      In Cart
                      <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                    <span className="mt-1 block text-lg font-extrabold leading-tight text-slate-900 sm:text-xl">
                      {formatCount(cartCount)}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                      Items ready to order
                    </span>
                  </Link>
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CustomerOverviewPage;
