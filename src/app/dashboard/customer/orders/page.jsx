"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { useQueryFilter } from "@/lib/useQueryFilter";
import OrderStatusBadge from "@/components/dashboard/OrderStatusBadge";
import PaymentStatusBadge from "@/components/dashboard/PaymentStatusBadge";
import {
  formatCount,
  formatCurrency,
  formatOrderDate,
  formatOrderNumber,
} from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const FILTER_ORDER = [
  "All",
  "Pending",
  "Confirmed",
  "Processing",
  "Ready for Delivery",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

// An order is "active" while it is still being prepared or delivered (the same
// statuses the overview API counts as Active Orders).
const ACTIVE_FILTER = "Active";
const ACTIVE_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Ready for Delivery",
  "Out for Delivery",
];
const STATUS_FILTERS = [...FILTER_ORDER, ACTIVE_FILTER];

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

const InfoIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </svg>
);

const StoreIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
    <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
    <path d="M9 20v-5h6v5" />
  </svg>
);

const SpinnerIcon = ({ className = "h-4 w-4 animate-spin" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="9"
      stroke="currentColor"
      strokeOpacity="0.25"
      strokeWidth="3"
    />
    <path
      d="M21 12a9 9 0 0 0-9-9"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

const OrdersTableSkeleton = () => (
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
          <div className="h-4 w-24 rounded-full bg-slate-200" />
          <div className="hidden h-4 w-32 rounded-full bg-slate-100 sm:block" />
          <div className="hidden h-4 w-20 rounded-full bg-slate-100 md:block" />
          <div className="h-4 w-14 rounded-full bg-slate-200" />
          <div className="h-6 w-16 rounded-full bg-slate-100" />
          <div className="h-7 w-16 rounded-full bg-slate-200" />
        </div>
      ))}
    </div>
  </section>
);

const MyOrdersContent = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  // Status filter lives in the URL (?status=Pending) so overview cards can link here
  const [statusFilter, setStatusFilter] = useQueryFilter(
    "status",
    "All",
    STATUS_FILTERS
  );

  const [orderToCancel, setOrderToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  // Load the customer's full order history
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();

    const loadOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/customers/orders?userId=${encodeURIComponent(
            userId
          )}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch orders");
        }

        const data = await response.json();
        setOrders(Array.isArray(data?.orders) ? data.orders : []);
      } catch (err) {
        if (err?.name === "AbortError") return;

        setOrders([]);
        setError("Could not load your orders. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadOrders();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  // Close the confirmation dialog with Escape
  useEffect(() => {
    if (!orderToCancel) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !cancelling) {
        setOrderToCancel(null);
        setCancelError("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [orderToCancel, cancelling]);

  const counts = orders.reduce(
    (accumulator, order) => {
      const status = order.status || "Pending";
      accumulator[status] = (accumulator[status] || 0) + 1;
      if (ACTIVE_STATUSES.includes(status)) {
        accumulator[ACTIVE_FILTER] = (accumulator[ACTIVE_FILTER] || 0) + 1;
      }
      return accumulator;
    },
    { All: orders.length }
  );

  // Only show status filters that currently have orders (plus "All" and the
  // Active filter). If the URL asks for a status with no orders yet, keep that
  // pill visible with a 0 count so the empty state explains why nothing is listed.
  const presentPills = [
    "All",
    ...FILTER_ORDER.slice(1).filter((status) => counts[status] > 0),
    ...Object.keys(counts).filter(
      (status) =>
        status !== "All" &&
        status !== ACTIVE_FILTER &&
        !FILTER_ORDER.includes(status)
    ),
    ...(counts[ACTIVE_FILTER] > 0 ? [ACTIVE_FILTER] : []),
  ];
  const filterPills =
    statusFilter !== "All" && !presentPills.includes(statusFilter)
      ? [...presentPills, statusFilter]
      : presentPills;
  const activeFilter = filterPills.includes(statusFilter)
    ? statusFilter
    : "All";
  const filteredOrders =
    activeFilter === "All"
      ? orders
      : activeFilter === ACTIVE_FILTER
        ? orders.filter((order) =>
            ACTIVE_STATUSES.includes(order.status || "Pending")
          )
        : orders.filter((order) => order.status === activeFilter);

  const openCancelDialog = (order) => {
    setCancelError("");
    setOrderToCancel(order);
  };

  const closeCancelDialog = () => {
    if (cancelling) return;
    setOrderToCancel(null);
    setCancelError("");
  };

  const handleConfirmCancel = async () => {
    if (!orderToCancel || !userId || cancelling) return;

    setCancelling(true);
    setCancelError("");

    try {
      const response = await fetch(
        `${API_URL}/api/customers/orders/${orderToCancel._id}/cancel`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.order) {
        const message =
          data?.message || "Could not cancel this order. Please try again.";
        setCancelError(message);
        toast.error(message);
        return;
      }

      const updatedOrder = data.order;
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order._id === updatedOrder._id ? updatedOrder : order
        )
      );
      setOrderToCancel(null);
      toast.success("Order cancelled successfully");
    } catch {
      const message = "Could not reach the server. Please try again.";
      setCancelError(message);
      toast.error(message);
    } finally {
      setCancelling(false);
    }
  };

  const hasOrders = orders.length > 0;

  return (
    <div className="w-full">
      {/* Page Heading */}
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          My Orders
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View your order history and cancel pending orders.
        </p>
      </header>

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
      {!error && (loading || sessionPending) && <OrdersTableSkeleton />}

      {/* Empty State: no orders at all */}
      {!error && !loading && !sessionPending && !hasOrders && (
        <section
          aria-labelledby="empty-orders-heading"
          className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-sm sm:py-20"
        >
          <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <BagIcon className="h-9 w-9" />
          </span>
          <h2
            id="empty-orders-heading"
            className="mt-5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
          >
            No orders yet
          </h2>
          <p className="mt-2 max-w-sm text-sm text-slate-500">
            You haven&apos;t placed any orders yet. When you do, they&apos;ll
            appear here so you can track and manage them.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            Start Shopping
            <ArrowRightIcon />
          </Link>
        </section>
      )}

      {/* Orders: filter pills + table */}
      {!error && !loading && !sessionPending && hasOrders && (
        <div className="mt-5">
          <div
            role="group"
            aria-label="Filter orders by status"
            className="flex flex-wrap items-center gap-2"
          >
            {filterPills.map((status) => {
              const active = activeFilter === status;

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                    active
                      ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                      : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {status}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {formatCount(counts[status])}
                  </span>
                </button>
              );
            })}
          </div>

          <section
            aria-labelledby="orders-table-heading"
            className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="orders-table-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  {activeFilter === "All"
                    ? "Order History"
                    : `${activeFilter} Orders`}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  {activeFilter === "All"
                    ? `Showing all ${formatCount(orders.length)} ${
                        orders.length === 1 ? "order" : "orders"
                      } from your account.`
                    : `Showing ${formatCount(filteredOrders.length)} of ${formatCount(
                        orders.length
                      )} ${orders.length === 1 ? "order" : "orders"}.`}
                </p>
              </div>

              {activeFilter !== "All" && (
                <button
                  type="button"
                  onClick={() => setStatusFilter("All")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:text-sm"
                >
                  View All Orders
                </button>
              )}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <BagIcon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  No {activeFilter.toLowerCase()} orders
                </h3>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  You don&apos;t have any orders with this status right now.
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilter("All")}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                >
                  View All Orders
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-sm">
                  <caption className="sr-only">
                    Your order history with payment status and available
                    actions
                  </caption>
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th scope="col" className="px-5 py-3.5 sm:px-6">
                        Order #
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Store
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Date
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Total
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Payment
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Status
                      </th>
                      <th scope="col" className="px-5 py-3.5 text-right sm:px-6">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((order) => {
                      const itemCount = (order.items || []).reduce(
                        (sum, item) => sum + (Number(item.quantity) || 0),
                        0
                      );
                      const canCancel = order.status === "Pending";

                      return (
                        <tr
                          key={order._id || order.orderNumber}
                          className="transition-colors hover:bg-slate-50/70"
                        >
                          <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                            <span className="block font-bold text-slate-900">
                              {formatOrderNumber(order.orderNumber)}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-slate-500">
                              {formatCount(itemCount)}{" "}
                              {itemCount === 1 ? "item" : "items"}
                            </span>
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
                          <td className="whitespace-nowrap px-4 py-4">
                            <div className="flex flex-col items-start gap-1">
                              <PaymentStatusBadge
                                status={order.paymentStatus}
                              />
                              <span className="text-[11px] text-slate-500">
                                {order.paymentMethod || "—"}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4">
                            <OrderStatusBadge status={order.status} />
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-right sm:px-6">
                            {canCancel ? (
                              <button
                                type="button"
                                onClick={() => openCancelDialog(order)}
                                aria-label={`Cancel order ${formatOrderNumber(
                                  order.orderNumber
                                )}`}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
                              >
                                Cancel
                              </button>
                            ) : (
                              <span
                                className="text-slate-400"
                                aria-label="No actions available"
                              >
                                —
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <p className="flex items-start gap-1.5 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] leading-relaxed text-slate-500 sm:px-6">
              <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Only Pending orders can be cancelled. Once a store confirms
                your order or it moves further along — Delivered or Cancelled —
                it can no longer be changed here.
              </span>
            </p>
          </section>
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      {orderToCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeCancelDialog();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-title"
            aria-describedby="cancel-order-description"
            className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <BanIcon />
            </span>
            <h2
              id="cancel-order-title"
              className="mt-4 text-lg font-extrabold text-slate-900 sm:text-xl"
            >
              Cancel this order?
            </h2>
            <p
              id="cancel-order-description"
              className="mt-2 text-sm leading-relaxed text-slate-500"
            >
              Order{" "}
              <span className="font-bold text-slate-900">
                {formatOrderNumber(orderToCancel.orderNumber)}
              </span>{" "}
              ({formatCurrency(orderToCancel.totalAmount)}) will be marked as
              cancelled. This action can&apos;t be undone.
            </p>

            {cancelError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-700"
              >
                {cancelError}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeCancelDialog}
                disabled={cancelling}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={cancelling}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-rose-600/20 transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-rose-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
              >
                {cancelling ? (
                  <>
                    <SpinnerIcon />
                    Cancelling...
                  </>
                ) : (
                  "Yes, Cancel Order"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

const MyOrdersPage = () => (
  <Suspense
    fallback={
      <div className="w-full">
        <OrdersTableSkeleton />
      </div>
    }
  >
    <MyOrdersContent />
  </Suspense>
);

export default MyOrdersPage;
