"use client";

import { Suspense, useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { useManagerStore } from "@/context/ManagerStoreContext";
import { useQueryFilter } from "@/lib/useQueryFilter";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import PaymentStatusBadge from "@/components/dashboard/PaymentStatusBadge";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import {
  BagIcon,
  BanIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  InfoIcon,
  SpinnerIcon,
} from "@/components/dashboard/icons";
import {
  formatCount,
  formatCurrency,
  formatOrderDate,
  formatOrderNumber,
} from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const FINAL_STATUSES = ["Delivered", "Cancelled"];

// Fallback order matches the API and the design: Pending, Confirmed, Processing,
// Ready for Delivery, Out for Delivery, Delivered, Cancelled.
const FALLBACK_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Ready for Delivery",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

// "Not Cancelled" is the list of orders that count toward Total Sales (the
// overview API sums every order except Cancelled ones).
const NOT_CANCELLED_FILTER = "Not Cancelled";
const ORDER_FILTERS = ["All", ...FALLBACK_STATUSES, NOT_CANCELLED_FILTER];

const isFinalStatus = (status) => FINAL_STATUSES.includes(status);

// Active orders can move to any other status in the list. Delivered and
// Cancelled orders are locked to their current value.
const getStatusOptions = (status, statuses) => {
  const current = status || "Pending";

  if (isFinalStatus(current)) return [current];

  return statuses.includes(current) ? statuses : [current, ...statuses];
};

const ManageOrdersContent = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;
  const managerStore = useManagerStore();
  const selectedStoreId = managerStore?.selectedStoreId || "";
  const storesLoading = managerStore?.loading ?? false;

  const [store, setStore] = useState(null);
  const [orders, setOrders] = useState([]);
  // Status filter lives in the URL (?status=Pending) so overview cards can link here
  const [statusFilter, setStatusFilter] = useQueryFilter(
    "status",
    "All",
    ORDER_FILTERS
  );
  const [statusOptions, setStatusOptions] = useState(FALLBACK_STATUSES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Status update in progress: keep the chosen value visible until the API answers
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [pendingStatus, setPendingStatus] = useState("");

  // Cancelling and delivering are both final, so they ask for confirmation first
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [deliverTarget, setDeliverTarget] = useState(null);
  const [delivering, setDelivering] = useState(false);
  const [deliverError, setDeliverError] = useState("");

  // Load every order that contains items from the manager's selected store
  useEffect(() => {
    if (sessionPending || !userId || storesLoading) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;
    const ordersUrl = selectedStoreId
      ? `${API_URL}/api/manager/orders?storeId=${encodeURIComponent(
          selectedStoreId
        )}`
      : `${API_URL}/api/manager/orders`;

    const loadOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(ordersUrl, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load store orders");
        }

        setStore(data?.store || null);
        setOrders(Array.isArray(data?.orders) ? data.orders : []);
        setStatusOptions(
          Array.isArray(data?.statuses) && data.statuses.length > 0
            ? data.statuses
            : FALLBACK_STATUSES
        );

        if (isRetry) {
          toast.success("Store orders refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message || "Could not load your store orders. Please try again.";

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
  }, [userId, sessionPending, reloadKey, selectedStoreId, storesLoading]);

  const storeName = store?.storeName || "";

  // Saves a new status; returns { ok, message } and shows the matching toast
  const updateOrderStatus = async (order, nextStatus) => {
    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      toast.error(message);
      return { ok: false, message };
    }

    const orderLabel = formatOrderNumber(order.orderNumber);

    setUpdatingOrderId(order._id);
    setPendingStatus(nextStatus);

    try {
      const response = await apiFetch(
        `${API_URL}/api/manager/orders/${order._id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.order) {
        const message =
          data?.message ||
          `Could not update order ${orderLabel}. Please try again.`;
        toast.error(message);
        return { ok: false, message };
      }

      const updatedOrder = data.order;

      setOrders((prevOrders) =>
        prevOrders.map((item) =>
          item._id === updatedOrder._id ? updatedOrder : item
        )
      );
      toast.success(
        data.message || `Order ${orderLabel} marked as ${nextStatus.toLowerCase()}.`
      );
      return { ok: true, message: data.message || "" };
    } catch {
      const message = "Could not reach the server. Please try again.";
      toast.error(message);
      return { ok: false, message };
    } finally {
      setUpdatingOrderId(null);
      setPendingStatus("");
    }
  };

  const handleStatusChange = (order, nextStatus) => {
    if (updatingOrderId || cancelling || delivering) return;

    const currentStatus = order.status || "Pending";
    if (nextStatus === currentStatus) return;

    if (!userId) {
      toast.error("Your session has expired. Please sign in again.");
      return;
    }

    if (nextStatus === "Cancelled") {
      setCancelError("");
      setCancelTarget(order);
      return;
    }

    if (nextStatus === "Delivered") {
      setDeliverError("");
      setDeliverTarget(order);
      return;
    }

    updateOrderStatus(order, nextStatus);
  };

  const closeCancelDialog = () => {
    if (cancelling) return;
    setCancelTarget(null);
    setCancelError("");
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || cancelling || updatingOrderId) return;

    setCancelling(true);
    setCancelError("");

    const result = await updateOrderStatus(cancelTarget, "Cancelled");

    if (result.ok) {
      setCancelTarget(null);
    } else {
      setCancelError(result.message);
    }

    setCancelling(false);
  };

  const closeDeliverDialog = () => {
    if (delivering) return;
    setDeliverTarget(null);
    setDeliverError("");
  };

  const handleConfirmDeliver = async () => {
    if (!deliverTarget || delivering || updatingOrderId) return;

    setDelivering(true);
    setDeliverError("");

    const result = await updateOrderStatus(deliverTarget, "Delivered");

    if (result.ok) {
      setDeliverTarget(null);
    } else {
      setDeliverError(result.message);
    }

    setDelivering(false);
  };

  // The select shows the pending choice while saving (or while a confirm dialog is open)
  const getDisplayStatus = (order) => {
    if (updatingOrderId === order._id) return pendingStatus;
    if (cancelTarget && cancelTarget._id === order._id) return "Cancelled";
    if (deliverTarget && deliverTarget._id === order._id) return "Delivered";
    return order.status || "Pending";
  };

  const hasOrders = orders.length > 0;
  const lockAllSelects =
    Boolean(updatingOrderId) || cancelling || delivering;

  // Counts always come from the orders returned by the API
  const counts = orders.reduce(
    (accumulator, order) => {
      const status = order.status || "Pending";
      accumulator.All += 1;
      accumulator[status] = (accumulator[status] || 0) + 1;
      if (status !== "Cancelled") {
        accumulator[NOT_CANCELLED_FILTER] =
          (accumulator[NOT_CANCELLED_FILTER] || 0) + 1;
      }
      return accumulator;
    },
    { All: 0 }
  );

  // Only show statuses that currently have orders (plus "All" and the sales
  // filter). If the URL asks for a status with no orders yet, keep that pill
  // visible with a 0 count so the empty state explains why nothing is listed.
  const presentPills = [
    "All",
    ...FALLBACK_STATUSES.filter((status) => counts[status] > 0),
    ...Object.keys(counts).filter(
      (status) =>
        status !== "All" &&
        status !== NOT_CANCELLED_FILTER &&
        !FALLBACK_STATUSES.includes(status)
    ),
    ...(counts[NOT_CANCELLED_FILTER] > 0 ? [NOT_CANCELLED_FILTER] : []),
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
      : activeFilter === NOT_CANCELLED_FILTER
        ? orders.filter((order) => (order.status || "Pending") !== "Cancelled")
        : orders.filter((order) => (order.status || "Pending") === activeFilter);

  const orderWord = orders.length === 1 ? "order" : "orders";

  return (
    <div className="w-full">
      <PageHeader
        title={storeName ? `Manage Orders — ${storeName}` : "Manage Orders"}
        subtitle="Update fulfillment status for incoming store orders."
      />

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={5} />}

      {!loading && !sessionPending && !error && !hasOrders && (
        <EmptyState
          icon={<BagIcon className="h-8 w-8" />}
          title="No orders for your store yet"
          description="When customers place orders that include your products, they will show up here so you can deliver or cancel them."
        />
      )}

      {!loading && !sessionPending && !error && hasOrders && (
        <>
          {/* Status filter pills with live counts */}
          <div
            role="group"
            aria-label="Filter orders by status"
            className="mt-6 flex flex-wrap items-center gap-2"
          >
            {filterPills.map((status) => {
              const active = activeFilter === status;

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  aria-pressed={active}
                  title={
                    status === NOT_CANCELLED_FILTER
                      ? "Every order except Cancelled — the orders counted in Total Sales"
                      : undefined
                  }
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
                    {formatCount(counts[status] || 0)}
                  </span>
                </button>
              );
            })}
          </div>

          <section
            aria-labelledby="manage-orders-heading"
            className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="manage-orders-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  {activeFilter === "All"
                    ? "All Orders"
                    : `${activeFilter} Orders`}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  {activeFilter === "All"
                    ? `Showing all ${formatCount(orders.length)} ${orderWord} for ${
                        storeName || "your store"
                      }.`
                    : activeFilter === NOT_CANCELLED_FILTER
                      ? `Showing ${formatCount(filteredOrders.length)} of ${formatCount(
                          orders.length
                        )} ${orderWord} — every order except Cancelled, which is what Total Sales counts.`
                      : `Showing ${formatCount(filteredOrders.length)} of ${formatCount(
                          orders.length
                        )} ${orderWord}.`}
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
            <table className="w-full min-w-[900px] text-left text-sm">
              <caption className="sr-only">
                Incoming orders for {storeName || "your store"} with payment
                and fulfillment status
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
                {filteredOrders.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center sm:px-6"
                    >
                      <p className="text-sm font-semibold text-slate-700">
                        No {activeFilter.toLowerCase()} orders
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        None of your store&apos;s orders match this filter right
                        now.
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

                {filteredOrders.map((order) => {
                  const currentStatus = order.status || "Pending";
                  const displayStatus = getDisplayStatus(order);
                  const final = isFinalStatus(currentStatus);
                  const isUpdating = updatingOrderId === order._id;
                  const orderLabel = formatOrderNumber(order.orderNumber);
                  const options = getStatusOptions(currentStatus, statusOptions);

                  return (
                    <tr
                      key={order._id || order.orderNumber}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-bold text-slate-900 sm:px-6">
                        {orderLabel}
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        {order.customerName || "Guest"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                        {formatOrderDate(order.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-900">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <select
                              value={displayStatus}
                              onChange={(event) =>
                                handleStatusChange(order, event.target.value)
                              }
                              disabled={final || lockAllSelects}
                              aria-label={`Order status for ${orderLabel}`}
                              title={
                                final
                                  ? `This order is ${currentStatus.toLowerCase()} and can no longer be updated.`
                                  : `Change status for ${orderLabel}`
                              }
                              className={`w-full min-w-[150px] appearance-none rounded-xl border py-2 pl-3.5 pr-9 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 ${
                                final
                                  ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-500"
                                  : isUpdating
                                    ? "cursor-wait border-emerald-300 bg-white text-slate-900 focus:border-emerald-500 focus:ring-emerald-500/20"
                                    : "cursor-pointer border-slate-200 bg-white text-slate-900 hover:border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                              }`}
                            >
                              {options.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                            <ChevronDownIcon
                              className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                                final ? "text-slate-400" : "text-slate-500"
                              }`}
                            />
                          </div>
                          {isUpdating && (
                            <SpinnerIcon className="h-4 w-4 shrink-0 animate-spin text-emerald-600" />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

            <p className="flex items-start gap-1.5 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] leading-relaxed text-slate-500 sm:px-6">
              <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Active orders can move through Pending, Confirmed, Processing,
                Ready for Delivery and Out for Delivery until they are marked
                Delivered. Delivered and Cancelled orders are final and can no
                longer be changed.
              </span>
            </p>
          </section>
        </>
      )}

      {cancelTarget && (
        <ConfirmDialog
          title="Cancel this order?"
          description={
            <>
              Order{" "}
              <span className="font-bold text-slate-900">
                {formatOrderNumber(cancelTarget.orderNumber)}
              </span>{" "}
              ({formatCurrency(cancelTarget.totalAmount)}) will be marked as
              cancelled. This action can&apos;t be undone.
            </>
          }
          icon={<BanIcon className="h-5 w-5" />}
          confirmLabel="Yes, Cancel Order"
          busyLabel="Cancelling..."
          busy={cancelling}
          error={cancelError}
          onConfirm={handleConfirmCancel}
          onClose={closeCancelDialog}
        />
      )}

      {deliverTarget && (
        <ConfirmDialog
          title="Mark this order as delivered?"
          description={
            <>
              Order{" "}
              <span className="font-bold text-slate-900">
                {formatOrderNumber(deliverTarget.orderNumber)}
              </span>{" "}
              ({formatCurrency(deliverTarget.totalAmount)}) will be marked as
              delivered. Delivered orders are final and can no longer be
              changed.
            </>
          }
          icon={<CheckCircleIcon className="h-5 w-5" />}
          tone="primary"
          confirmLabel="Yes, Mark Delivered"
          busyLabel="Saving..."
          busy={delivering}
          error={deliverError}
          onConfirm={handleConfirmDeliver}
          onClose={closeDeliverDialog}
        />
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

const ManageOrdersPage = () => (
  <Suspense
    fallback={
      <div className="w-full">
        <TableSkeleton rows={5} />
      </div>
    }
  >
    <ManageOrdersContent />
  </Suspense>
);

export default ManageOrdersPage;
