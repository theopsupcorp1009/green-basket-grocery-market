"use client";

import { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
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
  ChevronDownIcon,
  InfoIcon,
  SpinnerIcon,
} from "@/components/dashboard/icons";
import { formatCurrency, formatOrderDate, formatOrderNumber } from "@/lib/format";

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

const isFinalStatus = (status) => FINAL_STATUSES.includes(status);

// Active orders can move to any other status in the list. Delivered and
// Cancelled orders are locked to their current value.
const getStatusOptions = (status, statuses) => {
  const current = status || "Pending";

  if (isFinalStatus(current)) return [current];

  return statuses.includes(current) ? statuses : [current, ...statuses];
};

const ManageOrdersPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [store, setStore] = useState(null);
  const [orders, setOrders] = useState([]);
  const [statusOptions, setStatusOptions] = useState(FALLBACK_STATUSES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Status update in progress: keep the chosen value visible until the API answers
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [pendingStatus, setPendingStatus] = useState("");

  // Cancelling is final, so it asks for confirmation first
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  // Load every order that contains items from this manager's store
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/manager/orders?managerId=${encodeURIComponent(
            userId
          )}`,
          { signal: controller.signal }
        );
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
  }, [userId, sessionPending, reloadKey]);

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
      const response = await fetch(
        `${API_URL}/api/manager/orders/${order._id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ managerId: userId, status: nextStatus }),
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
    if (updatingOrderId || cancelling) return;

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

  // The select shows the pending choice while saving (or while the cancel dialog is open)
  const getDisplayStatus = (order) => {
    if (updatingOrderId === order._id) return pendingStatus;
    if (cancelTarget && cancelTarget._id === order._id) return "Cancelled";
    return order.status || "Pending";
  };

  const hasOrders = orders.length > 0;
  const lockAllSelects = Boolean(updatingOrderId) || cancelling;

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
        <section
          aria-labelledby="manage-orders-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <h2 id="manage-orders-heading" className="sr-only">
            Orders for {storeName || "your store"}
          </h2>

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
                {orders.map((order) => {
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
            <InfoIcon className="mt-0.5 shrink-0" />
            <span>
              Active orders can move through Pending, Confirmed, Processing,
              Ready for Delivery and Out for Delivery until they are marked
              Delivered. Delivered and Cancelled orders are final and can no
              longer be changed.
            </span>
          </p>
        </section>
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

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default ManageOrdersPage;
