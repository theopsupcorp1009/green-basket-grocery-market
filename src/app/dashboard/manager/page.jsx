"use client";

import { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { useManagerStore } from "@/context/ManagerStoreContext";
import StatCard from "@/components/dashboard/StatCard";
import WeeklySalesChart from "@/components/dashboard/WeeklySalesChart";
import {
  ErrorState,
  PageHeader,
  StatCardsSkeleton,
} from "@/components/dashboard/States";
import {
  AlertTriangleIcon,
  BanIcon,
  CheckCheckIcon,
  CheckCircleIcon,
  ClipboardIcon,
  ClockIcon,
  DollarIcon,
  PackageIcon,
} from "@/components/dashboard/icons";
import { formatCount, formatCurrency } from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// The eight overview cards, in the same order as the store manager design.
// Each href opens the matching dashboard view, already filtered where it makes sense.
const STAT_CARDS = [
  {
    key: "totalProducts",
    label: "Total Products",
    icon: PackageIcon,
    iconBgClass: "bg-emerald-50",
    iconTextClass: "text-emerald-600",
    format: formatCount,
    href: "/dashboard/manager/my-store",
  },
  {
    key: "available",
    label: "Available",
    icon: CheckCircleIcon,
    iconBgClass: "bg-emerald-50",
    iconTextClass: "text-emerald-600",
    format: formatCount,
    href: "/dashboard/manager/my-store?stock=available",
  },
  {
    key: "lowStock",
    label: "Low Stock",
    icon: AlertTriangleIcon,
    iconBgClass: "bg-amber-50",
    iconTextClass: "text-amber-500",
    format: formatCount,
    href: "/dashboard/manager/my-store?stock=low",
  },
  {
    key: "outOfStock",
    label: "Out of Stock",
    icon: BanIcon,
    iconBgClass: "bg-rose-50",
    iconTextClass: "text-rose-500",
    format: formatCount,
    href: "/dashboard/manager/my-store?stock=out",
  },
  {
    key: "totalOrders",
    label: "Total Orders",
    icon: ClipboardIcon,
    iconBgClass: "bg-sky-50",
    iconTextClass: "text-sky-600",
    format: formatCount,
    href: "/dashboard/manager/orders",
  },
  {
    key: "pendingOrders",
    label: "Pending Orders",
    icon: ClockIcon,
    iconBgClass: "bg-indigo-50",
    iconTextClass: "text-indigo-600",
    format: formatCount,
    href: "/dashboard/manager/orders?status=Pending",
  },
  {
    key: "completedOrders",
    label: "Completed",
    icon: CheckCheckIcon,
    iconBgClass: "bg-emerald-50",
    iconTextClass: "text-emerald-600",
    format: formatCount,
    href: "/dashboard/manager/orders?status=Delivered",
  },
  {
    key: "totalSales",
    label: "Total Sales",
    icon: DollarIcon,
    iconBgClass: "bg-emerald-50",
    iconTextClass: "text-emerald-600",
    format: formatCurrency,
    href: "/dashboard/manager/orders?status=Not%20Cancelled",
  },
];

const ChartSkeleton = () => (
  <div className="mt-6 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
    <div className="h-5 w-44 rounded-full bg-slate-200" />
    <div className="mt-2 h-3 w-72 max-w-full rounded-full bg-slate-100" />
    <div className="mt-6 h-64 w-full rounded-2xl bg-slate-100 sm:h-72" />
  </div>
);

const ManagerOverviewPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;
  const managerStore = useManagerStore();
  const selectedStoreId = managerStore?.selectedStoreId || "";
  const managedStores = managerStore?.stores || [];
  const storesLoading = managerStore?.loading ?? false;

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Load the selected store's live stats, weekly sales and chart data
  useEffect(() => {
    if (sessionPending || !userId || storesLoading) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;
    const overviewUrl = selectedStoreId
      ? `${API_URL}/api/manager/overview?storeId=${encodeURIComponent(
          selectedStoreId
        )}`
      : `${API_URL}/api/manager/overview`;

    const loadOverview = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(overviewUrl, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load store overview");
        }

        setOverview(data);

        if (isRetry) {
          toast.success("Store overview refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message || "Could not load the store overview. Please try again.";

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
  }, [userId, sessionPending, reloadKey, selectedStoreId, storesLoading]);

  const storeName = overview?.store?.storeName || "";
  const stats = overview?.stats || {};
  const weeklySales = Array.isArray(overview?.weeklySales)
    ? overview.weeklySales
    : [];
  const weeklyTotal = weeklySales.reduce(
    (sum, entry) => sum + (Number(entry?.sales) || 0),
    0
  );

  return (
    <div className="w-full">
      <PageHeader
        title="Store Manager Overview"
        subtitle={
          storeName ? (
            <>
              {managedStores.length > 1 ? "Selected Store" : "Assigned Store"}:{" "}
              <span className="font-semibold text-slate-700">{storeName}</span>
            </>
          ) : (
            "Your store's products, orders and sales at a glance."
          )
        }
      />

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && (
        <>
          <StatCardsSkeleton count={8} />
          <ChartSkeleton />
        </>
      )}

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

          <section
            aria-labelledby="weekly-sales-heading"
            className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2
                  id="weekly-sales-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  Weekly Sales Chart
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Monday to Sunday sales for the current week (cancelled orders
                  excluded).
                </p>
              </div>
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 sm:text-sm">
                This week: {formatCurrency(weeklyTotal)}
              </span>
            </div>

            <div className="mt-5">
              <WeeklySalesChart data={weeklySales} />
            </div>
          </section>
        </>
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default ManagerOverviewPage;
