"use client";

import { Suspense, useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import OrderStatusBadge from "@/components/dashboard/OrderStatusBadge";
import PaymentStatusBadge from "@/components/dashboard/PaymentStatusBadge";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import {
  BagIcon,
  ChevronDownIcon,
  InfoIcon,
} from "@/components/dashboard/icons";
import {
  formatCompactDateTime,
  formatCount,
  formatCurrency,
  formatOrderNumber,
} from "@/lib/format";
import { useQueryFilter } from "@/lib/useQueryFilter";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Same status order as the store manager dropdown and the order badges.
const STATUS_ORDER = [
  "Pending",
  "Confirmed",
  "Processing",
  "Ready for Delivery",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const getOrderStatus = (order) =>
  order?.status ? String(order.status) : "Pending";

const AdminOrdersContent = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Counts are always derived from the orders returned by the API
  const counts = orders.reduce((accumulator, order) => {
    const status = getOrderStatus(order);
    accumulator[status] = (accumulator[status] || 0) + 1;
    return accumulator;
  }, {});

  const extraStatuses = Object.keys(counts).filter(
    (status) => !STATUS_ORDER.includes(status)
  );
  const knownStatuses = [...STATUS_ORDER, ...extraStatuses];

  // Driven by ?status=Pending / ?status=Delivered etc. so overview cards can link here
  const [statusFilter, setStatusFilter] = useQueryFilter(
    "status",
    "All",
    knownStatuses
  );

  // Load every order across all stores (newest first) from the admin API
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `${API_URL}/api/admin/orders`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load orders");
        }

        setOrders(Array.isArray(data?.orders) ? data.orders : []);

        if (isRetry) {
          toast.success("Orders refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message || "Could not load the orders. Please try again.";

        setOrders([]);
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadOrders();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  // Only offer statuses that currently have orders (plus "All")
  const presentStatuses = knownStatuses.filter(
    (status) => counts[status] > 0
  );

  // A link can ask for a status that has no orders yet (for example
  // ?status=Delivered when nothing has been delivered). Keep it selected and
  // show the friendly empty state instead of silently falling back to "All".
  const activeFilter = statusFilter;

  const filterStatuses =
    activeFilter === "All" || presentStatuses.includes(activeFilter)
      ? presentStatuses
      : [...presentStatuses, activeFilter];

  const filteredOrders =
    activeFilter === "All"
      ? orders
      : orders.filter((order) => getOrderStatus(order) === activeFilter);

  const hasOrders = orders.length > 0;
  const hasFilteredOrders = filteredOrders.length > 0;
  const orderWord = orders.length === 1 ? "order" : "orders";

  return (
    <div className="w-full">
      <PageHeader
        title="Manage Orders"
        subtitle="Every order across all stores, newest first."
      >
        <div className="relative">
          <select
            value={activeFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter orders by status"
            className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm font-semibold text-slate-900 shadow-sm transition-colors hover:border-slate-300 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:w-52"
          >
            <option value="All">All Orders</option>
            {filterStatuses.map((status) => (
              <option key={status} value={status}>
                {status} ({formatCount(counts[status] || 0)})
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
      </PageHeader>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={6} />}

      {!loading && !sessionPending && !error && !hasOrders && (
        <EmptyState
          icon={<BagIcon className="h-8 w-8" />}
          title="No orders yet"
          description="When customers place orders at any store, they will appear here with their payment and delivery status."
        />
      )}

      {!loading && !sessionPending && !error && hasOrders && (
        <section
          aria-labelledby="admin-orders-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2
                id="admin-orders-heading"
                className="text-base font-bold text-slate-900 sm:text-lg"
              >
                {activeFilter === "All"
                  ? "All Orders"
                  : `${activeFilter} Orders`}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                {activeFilter === "All"
                  ? `Showing all ${formatCount(orders.length)} ${orderWord}.`
                  : `Showing ${formatCount(
                      filteredOrders.length
                    )} of ${formatCount(orders.length)} ${orderWord}.`}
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

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <caption className="sr-only">
                All orders with order number, customer, store, date, amount,
                payment status and order status
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Order #
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Store
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Payment
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Order Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!hasFilteredOrders && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center sm:px-6"
                    >
                      <p className="text-sm font-semibold text-slate-700">
                        No {activeFilter.toLowerCase()} orders found.
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        There are no orders with this status right now.
                      </p>
                      <button
                        type="button"
                        onClick={() => setStatusFilter("All")}
                        className="mt-4 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-emerald-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                      >
                        View All Orders
                      </button>
                    </td>
                  </tr>
                )}

                {filteredOrders.map((order) => (
                  <tr
                    key={order._id || order.orderNumber}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-bold text-slate-900 sm:px-6">
                      {formatOrderNumber(order.orderNumber)}
                    </td>
                    <td className="px-4 py-4">
                      <span className="block font-semibold text-slate-800">
                        {order.customerName || "Guest"}
                      </span>
                      {order.customerEmail && (
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {order.customerEmail}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {order.storeName || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-medium tabular-nums text-slate-500">
                      {formatCompactDateTime(order.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-900">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                      <OrderStatusBadge status={getOrderStatus(order)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="flex items-start gap-1.5 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] leading-relaxed text-slate-500 sm:px-6">
            <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Payment shows whether the customer has paid, while Order Status
              shows delivery progress. Store managers update the order status
              from their own Manage Orders page.
            </span>
          </p>
        </section>
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

const AdminOrdersPage = () => (
  <Suspense
    fallback={
      <div className="w-full">
        <TableSkeleton rows={6} />
      </div>
    }
  >
    <AdminOrdersContent />
  </Suspense>
);

export default AdminOrdersPage;
