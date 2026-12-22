"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { notFound, useSearchParams } from "next/navigation";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { useCart } from "@/context/CartContext";
import OrderStatusBadge from "@/components/dashboard/OrderStatusBadge";
import PaymentStatusBadge from "@/components/dashboard/PaymentStatusBadge";
import {
  formatCurrency,
  formatDateTime,
  formatOrderDate,
  formatOrderNumber,
} from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

const CheckIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </svg>
);

const XIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const BanIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="m5.7 5.7 12.6 12.6" />
  </svg>
);

const ClockIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const AlertIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <path d="M12 9v4M12 17h.01" />
    <path d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
  </svg>
);

const ReceiptIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M6 2h12v20l-2-1.5L14 22l-2-1.5L10 22l-2-1.5L6 22V2Z" />
    <path d="M9 7h6M9 11h6M9 15h4" />
  </svg>
);

const StoreIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
    <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
    <path d="M9 20v-5h6v5" />
  </svg>
);

const CardIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M2 10h20" />
  </svg>
);

const CartIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="9" cy="20" r="1.5" fill="currentColor" />
    <circle cx="17" cy="20" r="1.5" fill="currentColor" />
    <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L20 8H6" />
  </svg>
);

const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

const toneStyles = {
  emerald: {
    iconWrap: "bg-emerald-100 text-emerald-600",
    ring: "ring-emerald-50",
    glow: "bg-emerald-100/70",
    amount: "text-emerald-600",
  },
  rose: {
    iconWrap: "bg-rose-100 text-rose-600",
    ring: "ring-rose-50",
    glow: "bg-rose-100/60",
    amount: "text-slate-900",
  },
  amber: {
    iconWrap: "bg-amber-100 text-amber-600",
    ring: "ring-amber-50",
    glow: "bg-amber-100/60",
    amount: "text-slate-900",
  },
};

const ERROR_COPY = {
  missing: {
    title: "Order Not Found",
    message:
      "We couldn't find an order for this payment result. Check My Orders to see your latest order status.",
  },
  not_found: {
    title: "Order Not Found",
    message:
      "This order doesn't exist or doesn't belong to your account. Check My Orders to see your latest order status.",
  },
  load_failed: {
    title: "Couldn't Load Order Result",
    message:
      "We couldn't load your order result right now. Please check your connection and try again.",
  },
};

// The saved order (paymentOutcome) is the source of truth, not the URL status param
const getResultView = (order) => {
  const orderLabel = formatOrderNumber(order.orderNumber);
  const outcome = order.paymentOutcome || "pending";
  const isCashOnDelivery = order.paymentMethod === "Cash on Delivery";
  const customerName = order.customerName || "friend";

  if (outcome === "success" && isCashOnDelivery) {
    return {
      outcome,
      tone: "emerald",
      icon: "check",
      title: "Order Placed Successfully!",
      message: `Thank you, ${customerName}! Your order ${orderLabel} is confirmed. Please keep ${formatCurrency(order.totalAmount)} ready — you'll pay in cash when it arrives.`,
    };
  }

  if (outcome === "success") {
    return {
      outcome,
      tone: "emerald",
      icon: "check",
      title: "Payment Successful!",
      message: `Thank you, ${customerName}! Your order ${orderLabel} is confirmed and paid. We're getting your fresh groceries ready.`,
    };
  }

  if (outcome === "fail") {
    return {
      outcome,
      tone: "rose",
      icon: "x",
      title: "Payment Failed",
      message: `We couldn't process the payment for order ${orderLabel}. The order has been cancelled, you haven't been charged, and your cart is still saved so you can try again.`,
    };
  }

  if (outcome === "cancel") {
    return {
      outcome,
      tone: "rose",
      icon: "ban",
      title: "Payment Cancelled",
      message: `The payment for order ${orderLabel} was cancelled, so the order has been cancelled too. No charge was made and your cart is still saved if you'd like to try again.`,
    };
  }

  return {
    outcome: "pending",
    tone: "amber",
    icon: "clock",
    title: "Payment Pending",
    message: `We haven't received a final confirmation from SSLCommerz for order ${orderLabel} yet. If you completed the payment, this page checks the gateway automatically and updates the moment it is confirmed — or refresh the status below or check My Orders.`,
  };
};

const STATUS_POLL_INTERVAL_MS = 4000;

const getResultActions = (outcome) => {
  if (outcome === "success") {
    return [
      {
        href: "/dashboard/customer/orders",
        label: "View My Orders",
        icon: ReceiptIcon,
        primary: true,
      },
      {
        href: "/shop",
        label: "Continue Shopping",
        icon: StoreIcon,
        primary: false,
      },
    ];
  }

  if (outcome === "pending") {
    return [
      {
        href: "/dashboard/customer/orders",
        label: "View My Orders",
        icon: ReceiptIcon,
        primary: true,
      },
      {
        href: "/dashboard/customer/checkout",
        label: "Back to Checkout",
        icon: CardIcon,
        primary: false,
      },
      {
        href: "/dashboard/customer/cart",
        label: "Back to Cart",
        icon: CartIcon,
        primary: false,
      },
    ];
  }

  // Failed or cancelled payments: the cart is kept, so retrying checkout is the main action
  return [
    {
      href: "/dashboard/customer/checkout",
      label: "Back to Checkout",
      icon: CardIcon,
      primary: true,
    },
    {
      href: "/dashboard/customer/cart",
      label: "Back to Cart",
      icon: CartIcon,
      primary: false,
    },
    {
      href: "/dashboard/customer/orders",
      label: "View My Orders",
      icon: ReceiptIcon,
      primary: false,
    },
  ];
};

const ResultIcon = ({ name, className }) => {
  if (name === "check") return <CheckIcon className={className} />;
  if (name === "x") return <XIcon className={className} />;
  if (name === "ban") return <BanIcon className={className} />;
  if (name === "clock") return <ClockIcon className={className} />;
  return <AlertIcon className={className} />;
};

const CheckoutResultContent = () => {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";

  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const { clearCart, cartItems } = useCart();
  const clearedCartRef = useRef(false);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadErrorType, setLoadErrorType] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [statusCheckedAt, setStatusCheckedAt] = useState(null);

  // Load the order from the API so the screen always shows the saved outcome
  useEffect(() => {
    if (sessionPending) return;

    if (!userId || !orderId) {
      return;
    }

    const controller = new AbortController();

    const loadOrder = async () => {
      setLoading(true);
      setLoadErrorType("");

      try {
        const response = await fetch(
          `${API_URL}/api/customers/orders/${encodeURIComponent(
            orderId
          )}?userId=${encodeURIComponent(userId)}`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (controller.signal.aborted) return;

        if (!response.ok || !data?.order) {
          setOrder(null);
          setLoadErrorType(
            response.status === 400 || response.status === 404
              ? "not_found"
              : "load_failed"
          );
          return;
        }

        setOrder(data.order);
      } catch (err) {
        if (err?.name === "AbortError") return;

        setOrder(null);
        setLoadErrorType("load_failed");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadOrder();

    return () => controller.abort();
  }, [userId, sessionPending, orderId, reloadKey]);

  const awaitingGateway = Boolean(
    order &&
      order.paymentMethod === "SSLCommerz" &&
      order.paymentOutcome === "pending"
  );
  const activeTransactionId = order?.transactionId || "";

  // Asks the backend to reconcile a pending SSLCommerz order with the real
  // gateway state. The backend only moves the order to Paid when SSLCommerz
  // confirms a validated payment, so this just reflects the saved truth and can
  // never mark an order paid on its own.
  const reconcilePayment = useCallback(
    async ({ silent = false } = {}) => {
      if (!userId || !orderId || !activeTransactionId) return;

      if (!silent) setCheckingStatus(true);

      try {
        const response = await fetch(`${API_URL}/api/payments/reconcile`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            orderId,
            txn: activeTransactionId,
          }),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data?.order) return;

        setOrder((current) => {
          if (!current) return data.order;
          // Only replace when something actually changed so polling does not
          // needlessly re-render the page every few seconds.
          if (
            current.paymentOutcome === data.order.paymentOutcome &&
            current.paymentStatus === data.order.paymentStatus &&
            current.status === data.order.status &&
            current.paidAt === data.order.paidAt
          ) {
            return current;
          }
          return data.order;
        });
        setStatusCheckedAt(Date.now());
      } catch {
        // Network hiccup: keep showing the saved order and let the next check retry
      } finally {
        if (!silent) setCheckingStatus(false);
      }
    },
    [userId, orderId, activeTransactionId]
  );

  // While an online payment is still pending, check the gateway state right
  // away and then keep polling so the page turns into the final outcome in
  // real time (the interval stops as soon as the order leaves "pending").
  useEffect(() => {
    if (!awaitingGateway || !userId || !orderId || !activeTransactionId) {
      return;
    }

    let cancelled = false;

    const check = () => {
      if (cancelled) return;
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }
      reconcilePayment({ silent: true });
    };

    check();
    const intervalId = window.setInterval(check, STATUS_POLL_INTERVAL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [awaitingGateway, activeTransactionId, userId, orderId, reconcilePayment]);

  const handleRefreshStatus = async () => {
    if (awaitingGateway && activeTransactionId) {
      await reconcilePayment();
      return;
    }
    setReloadKey((key) => key + 1);
  };

  // Clear the saved cart once the order is confirmed (paid online or Cash on Delivery)
  useEffect(() => {
    if (!order || clearedCartRef.current) return;

    if (order.paymentOutcome === "success") {
      clearedCartRef.current = true;

      const hadItemsInCart = cartItems.length > 0;
      clearCart();

      if (hadItemsInCart) {
        toast.success("Order confirmed — your cart has been cleared.");
      }
    }
  }, [order, clearCart, cartItems]);

  const canQuery = Boolean(userId && orderId);
  const showLoading = sessionPending || (canQuery && loading);
  // No order id in the URL, or the API says the order doesn't exist / isn't
  // owned by this customer: render the dashboard-scoped 404 page.
  const orderMissing =
    !showLoading &&
    (!canQuery ||
      loadErrorType === "not_found" ||
      (!loadErrorType && !order));

  if (orderMissing) {
    notFound();
  }

  const errorKey = loadErrorType || "load_failed";
  const showError = !showLoading && loadErrorType === "load_failed";
  const showOrder = !showLoading && !showError && Boolean(order);

  const view = showOrder ? getResultView(order) : null;
  const tone = view ? toneStyles[view.tone] : null;
  const isCashOnDelivery = order?.paymentMethod === "Cash on Delivery";
  const isSuccess = view?.outcome === "success";
  const itemCount = (order?.items || []).reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0
  );
  const actions = view ? getResultActions(view.outcome) : [];
  const errorCopy = ERROR_COPY[errorKey];

  return (
    <div className="w-full">
      {/* Page Heading */}
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Checkout Result
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          The final outcome of your order and payment.
        </p>
      </header>

      <div className="mx-auto mt-6 max-w-2xl">
        {/* Loading */}
        {showLoading && (
          <section
            aria-live="polite"
            className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm"
          >
            <span className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
            <p className="mt-4 text-sm font-medium text-slate-600">
              Verifying your payment result...
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Fetching the latest status of your order.
            </p>
          </section>
        )}

        {/* Error / Order not found */}
        {showError && (
          <section
            role="alert"
            className="flex flex-col items-center rounded-3xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-sm sm:px-10"
          >
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-8 ring-rose-50/60">
              <AlertIcon className="h-9 w-9" />
            </span>
            <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {errorCopy.title}
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 sm:text-base">
              {errorCopy.message}
            </p>

            <div className="mt-7 flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center">
              <Link
                href="/dashboard/customer/orders"
                className={primaryButtonClass}
              >
                <ReceiptIcon />
                View My Orders
              </Link>
              <Link href="/shop" className={secondaryButtonClass}>
                <StoreIcon />
                Continue Shopping
              </Link>
              {errorKey === "load_failed" && canQuery && (
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className={secondaryButtonClass}
                >
                  Try Again
                </button>
              )}
            </div>
          </section>
        )}

        {/* Order outcome */}
        {showOrder && view && tone && order && (
          <section
            aria-labelledby="checkout-result-title"
            className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white px-5 py-8 text-center shadow-sm sm:px-10 sm:py-10"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full blur-2xl ${tone.glow}`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full blur-2xl ${tone.glow}`}
            />

            <div className="relative">
              <span
                className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ring-8 ${tone.iconWrap} ${tone.ring}`}
              >
                <ResultIcon name={view.icon} className="h-9 w-9" />
              </span>

              <h2
                id="checkout-result-title"
                className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
              >
                {view.title}
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-500 sm:text-base">
                {view.message}
              </p>

              {/* Order Details */}
              <div className="mx-auto mt-7 max-w-md rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 text-left">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Order Number
                    </p>
                    <p className="mt-0.5 text-base font-extrabold text-slate-900">
                      {formatOrderNumber(order.orderNumber)}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>

                <dl className="mt-3 space-y-2.5 text-sm">
                  <div className="flex items-start justify-between gap-4">
                    <dt className="shrink-0 text-slate-500">Transaction ID</dt>
                    <dd className="break-all text-right font-mono text-xs font-semibold text-slate-800">
                      {order.transactionId || "—"}
                    </dd>
                  </div>
                  {order.paymentGateway?.bankTranId && (
                    <div className="flex items-start justify-between gap-4">
                      <dt className="shrink-0 text-slate-500">
                        Gateway Transaction
                      </dt>
                      <dd className="break-all text-right font-mono text-xs font-semibold text-slate-800">
                        {order.paymentGateway.bankTranId}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Payment Method</dt>
                    <dd className="text-right font-semibold text-slate-800">
                      {order.paymentMethod || "—"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Payment Status</dt>
                    <dd>
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </dd>
                  </div>
                  {order.paymentGateway?.cardType && (
                    <div className="flex items-start justify-between gap-4">
                      <dt className="shrink-0 text-slate-500">Paid With</dt>
                      <dd className="break-all text-right text-xs font-semibold text-slate-800">
                        {order.paymentGateway.cardType}
                      </dd>
                    </div>
                  )}
                  {isSuccess && !isCashOnDelivery && order.paidAt && (
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-slate-500">Paid On</dt>
                      <dd className="text-right font-semibold text-slate-800">
                        {formatDateTime(order.paidAt)}
                      </dd>
                    </div>
                  )}
                  {!isSuccess && order.paymentGateway?.gatewayMessage && (
                    <div className="flex items-start justify-between gap-4">
                      <dt className="shrink-0 text-slate-500">
                        Gateway Message
                      </dt>
                      <dd className="break-words text-right text-xs font-semibold text-slate-800">
                        {order.paymentGateway.gatewayMessage}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Order Date</dt>
                    <dd className="text-right font-semibold text-slate-800">
                      {formatOrderDate(order.createdAt)}
                    </dd>
                  </div>
                  {itemCount > 0 && (
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-slate-500">Items</dt>
                      <dd className="text-right font-semibold text-slate-800">
                        {itemCount} {itemCount === 1 ? "item" : "items"} from{" "}
                        {order.storeName || "GreenBasket Store"}
                      </dd>
                    </div>
                  )}
                </dl>

                {isSuccess && order.deliveryAddress && (
                  <div className="mt-4 rounded-xl bg-white p-3.5 ring-1 ring-inset ring-slate-200/80">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Delivering To
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {order.customerName}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      {order.deliveryAddress}
                    </p>
                    {order.contactNumber && (
                      <p className="mt-1 text-xs text-slate-500">
                        {order.contactNumber}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 flex items-end justify-between gap-4 border-t border-slate-200/80 pt-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      {isSuccess && isCashOnDelivery
                        ? "Amount Due on Delivery"
                        : "Order Total"}
                    </p>
                    {order.couponCode && (
                      <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                        Coupon {order.couponCode} applied
                      </p>
                    )}
                  </div>
                  <p
                    className={`text-2xl font-extrabold tracking-tight ${tone.amount}`}
                  >
                    {formatCurrency(order.totalAmount)}
                  </p>
                </div>
              </div>

              {/* Next Steps */}
              <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row sm:flex-wrap">
                {actions.map((action) => {
                  const Icon = action.icon;

                  return (
                    <Link
                      key={action.href}
                      href={action.href}
                      className={
                        action.primary
                          ? primaryButtonClass
                          : secondaryButtonClass
                      }
                    >
                      <Icon />
                      {action.label}
                    </Link>
                  );
                })}
              </div>

              {view.outcome === "pending" && canQuery && (
                <div className="mt-4 flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleRefreshStatus}
                    disabled={checkingStatus}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 transition-colors hover:border-amber-300 hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {checkingStatus && (
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-amber-300 border-t-amber-700" />
                    )}
                    {checkingStatus ? "Checking Status..." : "Refresh Status"}
                  </button>
                  {awaitingGateway && (
                    <p aria-live="polite" className="text-[11px] text-slate-500">
                      {statusCheckedAt
                        ? `Checked with SSLCommerz at ${new Date(
                            statusCheckedAt
                          ).toLocaleTimeString()} — checking again automatically.`
                        : "Checking with SSLCommerz automatically."}
                    </p>
                  )}
                </div>
              )}

              {view.outcome === "fail" && (
                <p className="mt-4 text-xs text-slate-500">
                  Your cart is saved — you can review it and try a different
                  payment method.
                </p>
              )}
            </div>
          </section>
        )}
      </div>
      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

const ResultSkeleton = () => (
  <div className="mx-auto mt-6 flex max-w-2xl flex-col items-center rounded-3xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
    <span className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
    <p className="mt-4 text-sm font-medium text-slate-600">
      Verifying your payment result...
    </p>
  </div>
);

const CheckoutResultPage = () => (
  <Suspense fallback={<ResultSkeleton />}>
    <CheckoutResultContent />
  </Suspense>
);

export default CheckoutResultPage;
