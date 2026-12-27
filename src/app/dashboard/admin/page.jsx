"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import StatCard from "@/components/dashboard/StatCard";
import MonthlyRevenueChart from "@/components/dashboard/MonthlyRevenueChart";
import OrderStatusBadge from "@/components/dashboard/OrderStatusBadge";
import { StatusPill, TypePill } from "@/components/dashboard/RequestBadges";
import {
  ErrorState,
  PageHeader,
  StatCardsSkeleton,
} from "@/components/dashboard/States";
import {
  ArrowRightIcon,
  CheckCheckIcon,
  ClipboardIcon,
  ClockIcon,
  DollarIcon,
  InboxIcon,
  PackageIcon,
  StoreIcon,
  UserIcon,
  UsersIcon,
} from "@/components/dashboard/icons";
import { describeStoreRequest } from "@/components/dashboard/storeRequests";
import {
  formatCount,
  formatCurrency,
  formatDateTime,
  formatOrderDate,
  formatOrderNumber,
} from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Platform-wide cards shown on the admin overview (same order as the design).
// Each href opens the matching dashboard view, already filtered where it makes sense.
const STAT_CARDS = [
  {
    key: "totalCustomers",
    label: "Total Customers",
    icon: UserIcon,
    iconBgClass: "bg-teal-50",
    iconTextClass: "text-teal-600",
    format: formatCount,
    href: "/dashboard/admin/users?role=customer",
  },
  {
    key: "totalManagers",
    label: "Store Managers",
    icon: UsersIcon,
    iconBgClass: "bg-indigo-50",
    iconTextClass: "text-indigo-600",
    format: formatCount,
    href: "/dashboard/admin/managers",
  },
  {
    key: "totalStores",
    label: "Total Stores",
    icon: StoreIcon,
    iconBgClass: "bg-emerald-50",
    iconTextClass: "text-emerald-600",
    format: formatCount,
    href: "/dashboard/admin/stores",
  },
  {
    key: "totalStoreRequests",
    label: "Store Requests",
    icon: InboxIcon,
    iconBgClass: "bg-cyan-50",
    iconTextClass: "text-cyan-600",
    format: formatCount,
    href: "/dashboard/admin/requests",
  },
  {
    key: "openStoreRequests",
    label: "Open Store Requests",
    icon: ClockIcon,
    iconBgClass: "bg-orange-50",
    iconTextClass: "text-orange-600",
    format: formatCount,
    href: "/dashboard/admin/requests?status=open",
  },
  {
    key: "totalProducts",
    label: "Total Products",
    icon: PackageIcon,
    iconBgClass: "bg-violet-50",
    iconTextClass: "text-violet-600",
    format: formatCount,
    href: "/dashboard/admin/products",
  },
  {
    key: "totalOrders",
    label: "Total Orders",
    icon: ClipboardIcon,
    iconBgClass: "bg-sky-50",
    iconTextClass: "text-sky-600",
    format: formatCount,
    href: "/dashboard/admin/orders",
  },
  {
    key: "pendingOrders",
    label: "Pending Orders",
    icon: ClockIcon,
    iconBgClass: "bg-amber-50",
    iconTextClass: "text-amber-500",
    format: formatCount,
    href: "/dashboard/admin/orders?status=Pending",
  },
  {
    key: "deliveredOrders",
    label: "Delivered Orders",
    icon: CheckCheckIcon,
    iconBgClass: "bg-emerald-50",
    iconTextClass: "text-emerald-600",
    format: formatCount,
    href: "/dashboard/admin/orders?status=Delivered",
  },
  {
    key: "totalRevenue",
    label: "Total Revenue",
    icon: DollarIcon,
    iconBgClass: "bg-rose-50",
    iconTextClass: "text-rose-500",
    format: formatCurrency,
    href: "/dashboard/admin/transactions?status=Paid",
  },
];

// Summary chips shown above the recent store requests list on the overview.
// Each chip opens Manage Requests filtered to that status.
const REQUEST_SUMMARY_CHIPS = [
  {
    key: "pending",
    label: "Pending",
    href: "/dashboard/admin/requests?status=pending",
    className: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  {
    key: "reviewing",
    label: "Reviewing",
    href: "/dashboard/admin/requests?status=reviewing",
    className: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  },
  {
    key: "accepted",
    label: "Accepted",
    href: "/dashboard/admin/requests?status=accepted",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  {
    key: "rejected",
    label: "Rejected",
    href: "/dashboard/admin/requests?status=rejected",
    className: "bg-rose-50 text-rose-700 ring-rose-200",
  },
];

const OverviewSkeleton = () => (
  <>
    <StatCardsSkeleton count={10} />
    <div className="mt-6 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
      <div className="h-5 w-52 rounded-full bg-slate-200" />
      <div className="mt-2 h-3 w-72 max-w-full rounded-full bg-slate-100" />
      <div className="mt-6 h-64 w-full rounded-2xl bg-slate-100 sm:h-72" />
    </div>
    <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
      {Array.from({ length: 2 }).map((_, index) => (
        <div
          key={index}
          className="h-72 animate-pulse rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        />
      ))}
    </div>
  </>
);

const AdminOverviewPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Load platform stats, monthly revenue, store performance and recent orders
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadOverview = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `${API_URL}/api/admin/overview`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load admin overview");
        }

        setOverview(data);

        if (isRetry) {
          toast.success("Admin overview refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message ||
              "Could not load the admin overview. Please try again.";

        setOverview(null);
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadOverview();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  const stats = overview?.stats || {};
  const monthlyRevenue = Array.isArray(overview?.monthlyRevenue)
    ? overview.monthlyRevenue
    : [];
  const stores = Array.isArray(overview?.stores) ? overview.stores : [];
  const recentOrders = Array.isArray(overview?.recentOrders)
    ? overview.recentOrders
    : [];
  const storeRequestSummary = overview?.storeRequests?.summary || {};
  const recentStoreRequests = Array.isArray(overview?.storeRequests?.recent)
    ? overview.storeRequests.recent
    : [];
  const openStoreRequests = Number(storeRequestSummary.open) || 0;
  const monthlyTotal = monthlyRevenue.reduce(
    (sum, entry) => sum + (Number(entry?.revenue) || 0),
    0
  );

  return (
    <div className="w-full">
      <PageHeader
        title="Admin Overview"
        subtitle="Platform-wide store, order and revenue insights."
      />

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <OverviewSkeleton />}

      {!loading && !sessionPending && !error && overview && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {STAT_CARDS.map((card) => {
              const Icon = card.icon;

              return (
                <StatCard
                  key={card.key}
                  label={card.label}
                  value={card.format(stats[card.key] ?? 0)}
                  icon={<Icon className="h-6 w-6 sm:h-7 sm:w-7" />}
                  iconBgClass={card.iconBgClass}
                  iconTextClass={card.iconTextClass}
                  href={card.href}
                />
              );
            })}
          </div>

          {/* Monthly Revenue Chart */}
          <section
            aria-labelledby="admin-monthly-revenue-heading"
            className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2
                  id="admin-monthly-revenue-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  Monthly Revenue Chart
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Revenue for the last six months across all stores (cancelled
                  orders excluded).
                </p>
              </div>
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 sm:text-sm">
                Last 6 months: {formatCurrency(monthlyTotal)}
              </span>
            </div>

            <div className="mt-5">
              <MonthlyRevenueChart data={monthlyRevenue} />
            </div>
          </section>

          {/* Store Requests (manager requests waiting for admin review) */}
          <section
            aria-labelledby="admin-store-requests-heading"
            className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
          >
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="admin-store-requests-heading"
                    className="text-base font-bold text-slate-900 sm:text-lg"
                  >
                    Store Requests
                  </h2>
                  {openStoreRequests > 0 && (
                    <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                      {formatCount(openStoreRequests)} waiting for review
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Add, update and delete requests sent by store managers. Open
                  requests appear first.
                </p>
              </div>
              <Link
                href="/dashboard/admin/requests"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              >
                Manage Requests
                <ArrowRightIcon />
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/50 px-5 py-3.5 sm:px-6">
              {REQUEST_SUMMARY_CHIPS.map((chip) => (
                <Link
                  key={chip.key}
                  href={chip.href}
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${chip.className}`}
                >
                  {chip.label}
                  <span className="rounded-full bg-white/70 px-1.5 py-0.5 text-[11px] font-extrabold leading-none tabular-nums">
                    {formatCount(storeRequestSummary[chip.key] ?? 0)}
                  </span>
                </Link>
              ))}
            </div>

            {recentStoreRequests.length === 0 ? (
              <div className="px-5 py-10 text-center sm:px-6">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                  <InboxIcon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No store requests yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Requests from store managers to add, update or delete their
                  store will show up here and in your notifications.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <caption className="sr-only">
                    The five most relevant store requests from managers
                  </caption>
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th scope="col" className="px-5 py-3 sm:px-6">
                        Request
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Requested By
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Submitted
                      </th>
                      <th scope="col" className="px-5 py-3 text-right sm:px-6">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentStoreRequests.map((request) => {
                      const description = describeStoreRequest(request);

                      return (
                        <tr
                          key={request._id || request.id}
                          className="align-top transition-colors hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-3.5 sm:px-6">
                            <TypePill type={request.type} />
                            <p className="mt-1.5 font-bold text-slate-900">
                              {description.headline}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="block font-medium text-slate-800">
                              {request.requestedByName || "Store manager"}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              {request.requestedByEmail || "—"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <StatusPill status={request.status} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                            {formatDateTime(request.createdAt)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 text-right sm:px-6">
                            <Link
                              href="/dashboard/admin/requests"
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                            >
                              {request.status === "pending" ||
                              request.status === "reviewing"
                                ? "Review"
                                : "View"}
                              <ArrowRightIcon className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
            {/* Store Performance */}
            <section
              aria-labelledby="store-performance-heading"
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
            >
              <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                <h2
                  id="store-performance-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  Store Performance
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Products, orders and revenue for every store on the platform.
                </p>
              </div>

              {stores.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-slate-500 sm:px-6">
                  No stores to show yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[440px] text-left text-sm">
                    <caption className="sr-only">
                      Store performance by products, orders and revenue
                    </caption>
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th scope="col" className="px-5 py-3 sm:px-6">
                          Store
                        </th>
                        <th scope="col" className="px-4 py-3 text-right">
                          Products
                        </th>
                        <th scope="col" className="px-4 py-3 text-right">
                          Orders
                        </th>
                        <th scope="col" className="px-5 py-3 text-right sm:px-6">
                          Revenue
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stores.map((store) => (
                        <tr
                          key={store.storeId}
                          className="transition-colors hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-3.5 sm:px-6">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                                <StoreIcon className="h-4 w-4" />
                              </span>
                              <span className="font-semibold text-slate-900">
                                {store.storeName}
                              </span>
                              {store.active === false && (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                  Inactive
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-700">
                            {formatCount(store.productCount)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-700">
                            {formatCount(store.orderCount)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold text-slate-900 sm:px-6">
                            {formatCurrency(store.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Recent Orders */}
            <section
              aria-labelledby="recent-orders-heading"
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
            >
              <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                <h2
                  id="recent-orders-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  Recent Orders
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  The five most recent orders across all stores.
                </p>
              </div>

              {recentOrders.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-slate-500 sm:px-6">
                  No orders have been placed yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <caption className="sr-only">
                      The five most recent orders across all stores
                    </caption>
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th scope="col" className="px-5 py-3 sm:px-6">
                          Order #
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Customer
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Store
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Date
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Amount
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
                          <td className="whitespace-nowrap px-5 py-3.5 font-bold text-slate-900 sm:px-6">
                            {formatOrderNumber(order.orderNumber)}
                          </td>
                          <td className="px-4 py-3.5 text-slate-700">
                            {order.customerName || "Guest"}
                          </td>
                          <td className="px-4 py-3.5 text-slate-600">
                            {order.storeName || "—"}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-slate-500">
                            {formatOrderDate(order.createdAt)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 font-bold text-slate-900">
                            {formatCurrency(order.totalAmount)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 sm:px-6">
                            <OrderStatusBadge status={order.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default AdminOverviewPage;
