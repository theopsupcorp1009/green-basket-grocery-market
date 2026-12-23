"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { formatCount, formatCurrency, roundMoney } from "@/lib/format";
import { isValidPhone } from "@/lib/validation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Keep these rules in sync with green-basket-server/index.js
const DELIVERY_FEE = 2.99;
const FREE_DELIVERY_THRESHOLD = 35;
const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 80;
const ADDRESS_MIN_LENGTH = 5;
const ADDRESS_MAX_LENGTH = 300;

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

const ArrowRightIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const CheckIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </svg>
);

const SpinnerIcon = ({ className = "h-4 w-4 animate-spin" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

const PinIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
);

const CardIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M2 10h20" />
  </svg>
);

const ShieldIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <path d="M12 3 5 6v5c0 4.4 2.9 8.4 7 10 4.1-1.6 7-5.6 7-10V6l-7-3Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const CashIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M6 12h.01M18 12h.01" />
  </svg>
);

const TicketIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6Z" />
    <path d="M13 5v2M13 11v2M13 17v2" />
  </svg>
);

const LockIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg className={className} {...iconProps}>
    <rect x="4" y="10" width="16" height="10" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>
);

const PAYMENT_METHODS = [
  {
    value: "SSLCommerz",
    title: "SSLCommerz",
    description: "Cards, mobile banking & internet banking",
    icon: ShieldIcon,
    iconClass: "bg-emerald-50 text-emerald-600",
  },
  {
    value: "Cash on Delivery",
    title: "Cash on Delivery",
    description: "Pay upon delivery",
    icon: CashIcon,
    iconClass: "bg-amber-50 text-amber-600",
  },
];

const inputClass = (hasError) =>
  `w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
    hasError
      ? "border-rose-300 bg-rose-50/40 focus:border-rose-400 focus:ring-rose-500/20"
      : "border-slate-200 bg-slate-50 focus:border-emerald-500 focus:ring-emerald-500/20"
  }`;

const CheckoutPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const user = session?.user;
  const userId = user?.id;

  const { cartItems, cartCount, cartSubtotal, cartLoading } = useCart();

  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [fieldErrors, setFieldErrors] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [profileLoading, setProfileLoading] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState("SSLCommerz");
  // Gateway availability and mode (sandbox / live) come from the backend
  const [gatewayInfo, setGatewayInfo] = useState({
    loading: true,
    enabled: true,
    live: false,
  });

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Prefill the delivery form from the customer's saved profile
  useEffect(() => {
    if (sessionPending) return;

    const controller = new AbortController();

    const loadProfile = async () => {
      if (!userId) {
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);

      try {
        const response = await apiFetch(
          `${API_URL}/api/customers/profile`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to load profile");
        }

        const data = await response.json();
        const profile = data?.profile || {};

        // Only fill empty fields so anything the customer already typed is kept
        setForm((prev) => ({
          name: prev.name || profile.name || user?.name || "",
          phone: prev.phone || profile.phone || "",
          address: prev.address || profile.address || "",
        }));
      } catch (err) {
        if (err?.name === "AbortError") return;

        // Prefill is a convenience; the form still works when it fails
        if (user?.name) {
          setForm((prev) => ({ ...prev, name: prev.name || user.name }));
        }
      } finally {
        if (!controller.signal.aborted) {
          setProfileLoading(false);
        }
      }
    };

    loadProfile();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, sessionPending]);

  // Ask the backend whether SSLCommerz is configured (and whether it runs in
  // sandbox or live mode) so the payment options always match the server.
  useEffect(() => {
    const controller = new AbortController();

    const loadGatewayConfig = async () => {
      try {
        const response = await apiFetch(`${API_URL}/api/payments/config`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to load payment config");
        }

        const data = await response.json();
        const sslcommerz = data?.sslcommerz || {};
        const enabled = Boolean(sslcommerz.enabled);

        setGatewayInfo({
          loading: false,
          enabled,
          live: Boolean(sslcommerz.live),
        });

        // Never leave an unavailable gateway selected
        if (!enabled) {
          setPaymentMethod("Cash on Delivery");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        // Config is a convenience: if it can't load, keep SSLCommerz
        // selectable and let the initiate call report any real problem.
        setGatewayInfo({ loading: false, enabled: true, live: false });
      }
    };

    loadGatewayConfig();

    return () => controller.abort();
  }, []);

  /* ---------- Derived totals (recomputed live from the cart) ---------- */

  const subtotal = roundMoney(cartSubtotal);
  const isEmptyCart = !cartLoading && cartItems.length === 0;
  const deliveryFee =
    subtotal > 0 && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;

  const couponMinOrder = Number(appliedCoupon?.minOrder) || 0;
  const couponEligible =
    Boolean(appliedCoupon) && subtotal > 0 && subtotal >= couponMinOrder;

  let discountAmount = 0;
  if (couponEligible) {
    const rawDiscount =
      appliedCoupon.type === "percent"
        ? (subtotal * (Number(appliedCoupon.value) || 0)) / 100
        : Number(appliedCoupon.value) || 0;
    discountAmount = roundMoney(Math.min(Math.max(rawDiscount, 0), subtotal));
  }

  const total = roundMoney(Math.max(subtotal + deliveryFee - discountAmount, 0));
  const isCashOnDelivery = paymentMethod === "Cash on Delivery";
  const gatewayModeLabel = gatewayInfo.live ? "Live" : "Test Mode (Sandbox)";

  /* ---------- Handlers ---------- */

  const updateField = (field) => (event) => {
    const { value } = event.target;

    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
    setSubmitError("");
  };

  const validateForm = () => {
    const errors = { name: "", phone: "", address: "" };
    const name = form.name.trim();
    const phone = form.phone.trim();
    const address = form.address.trim();

    if (name.length < NAME_MIN_LENGTH || name.length > NAME_MAX_LENGTH) {
      errors.name = `Please enter your full name (${NAME_MIN_LENGTH}–${NAME_MAX_LENGTH} characters).`;
    }

    if (!isValidPhone(phone)) {
      errors.phone = "Enter a valid contact number, e.g. +1 555 234 5678.";
    }

    if (
      address.length < ADDRESS_MIN_LENGTH ||
      address.length > ADDRESS_MAX_LENGTH
    ) {
      errors.address = `Please enter your delivery address (${ADDRESS_MIN_LENGTH}–${ADDRESS_MAX_LENGTH} characters).`;
    }

    setFieldErrors(errors);

    const firstInvalid = ["name", "phone", "address"].find(
      (field) => errors[field]
    );

    if (firstInvalid) {
      document.getElementById(`checkout-${firstInvalid}`)?.focus();
    }

    return !firstInvalid;
  };

  const handleApplyCoupon = async () => {
    if (applyingCoupon) return;

    const code = couponInput.trim().toUpperCase();

    if (!code) {
      setCouponError("Enter a coupon code first.");
      toast.error("Enter a coupon code first.");
      return;
    }

    setApplyingCoupon(true);
    setCouponError("");

    try {
      const response = await apiFetch(`${API_URL}/api/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          data?.message || "Could not apply this coupon. Please try again.";
        setCouponError(message);
        toast.error(message);
        return;
      }

      setAppliedCoupon(data.coupon);
      setCouponInput("");
      toast.success(
        `${data.coupon.code} applied — you saved ${formatCurrency(
          data.coupon.discount
        )}.`
      );
    } catch {
      const message = "Could not validate the coupon right now. Please try again.";
      setCouponError(message);
      toast.error(message);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleCouponKeyDown = (event) => {
    if (event.key === "Enter") {
      // Stop Enter from submitting the whole checkout form
      event.preventDefault();
      handleApplyCoupon();
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError("");
    toast.success("Coupon removed.");
  };

  const handlePlaceOrder = async (event) => {
    event.preventDefault();

    if (submitting || cartLoading) return;

    setSubmitError("");

    if (isEmptyCart) {
      toast.error("Your cart is empty. Add some fresh products before checking out.");
      return;
    }

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setSubmitError(message);
      toast.error(message);
      return;
    }

    if (!validateForm()) {
      setSubmitError("Please fix the highlighted delivery details and try again.");
      toast.error("Please check the highlighted fields.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await apiFetch(`${API_URL}/api/payments/initiate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: form.name.trim(),
          contactNumber: form.phone.trim(),
          deliveryAddress: form.address.trim(),
          paymentMethod,
          couponCode: couponEligible ? appliedCoupon.code : undefined,
          items: cartItems.map((item) => ({
            productId: item._id,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          data?.message || "Could not place your order. Please try again.";
        setSubmitError(message);
        toast.error(message);
        setSubmitting(false);
        return;
      }

      if (!data?.redirectUrl) {
        throw new Error("Missing redirect URL");
      }

      // Keep the button disabled while the browser moves to the gateway/result page
      window.location.assign(data.redirectUrl);
    } catch {
      const message = "Could not reach the checkout service. Please try again.";
      setSubmitError(message);
      toast.error(message);
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      {/* Page Heading */}
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Provide your delivery details and choose how you&apos;d like to pay.
        </p>
      </header>

      <form
        noValidate
        onSubmit={handlePlaceOrder}
        className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5"
      >
        {/* Left Column: Delivery Form + Payment Gateway */}
        <div className="space-y-6 xl:col-span-3">
          {/* Delivery Address Form */}
          <section
            aria-labelledby="delivery-form-heading"
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <PinIcon />
                </span>
                <div>
                  <h2
                    id="delivery-form-heading"
                    className="text-base font-bold text-slate-900 sm:text-lg"
                  >
                    Delivery Address Form
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    Where should we deliver your fresh groceries?
                  </p>
                </div>
              </div>
              {profileLoading && (
                <span className="text-[11px] font-medium text-slate-400">
                  Loading saved details...
                </span>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="checkout-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Customer Name
                </label>
                <input
                  id="checkout-name"
                  name="customerName"
                  type="text"
                  autoComplete="name"
                  maxLength={NAME_MAX_LENGTH}
                  value={form.name}
                  onChange={updateField("name")}
                  placeholder="e.g. Alex Rivers"
                  aria-invalid={fieldErrors.name ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.name ? "checkout-name-error" : undefined
                  }
                  className={inputClass(Boolean(fieldErrors.name))}
                />
                {fieldErrors.name && (
                  <p
                    id="checkout-name-error"
                    className="mt-1.5 text-xs text-rose-600"
                  >
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Contact Number
                </label>
                <input
                  id="checkout-phone"
                  name="contactNumber"
                  type="tel"
                  autoComplete="tel"
                  maxLength={20}
                  value={form.phone}
                  onChange={updateField("phone")}
                  placeholder="+1 (555) 234-5678"
                  aria-invalid={fieldErrors.phone ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.phone ? "checkout-phone-error" : undefined
                  }
                  className={inputClass(Boolean(fieldErrors.phone))}
                />
                {fieldErrors.phone && (
                  <p
                    id="checkout-phone-error"
                    className="mt-1.5 text-xs text-rose-600"
                  >
                    {fieldErrors.phone}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="checkout-address"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Delivery Address
              </label>
              <textarea
                id="checkout-address"
                name="deliveryAddress"
                rows={3}
                autoComplete="street-address"
                maxLength={ADDRESS_MAX_LENGTH}
                value={form.address}
                onChange={updateField("address")}
                placeholder="House, street, city, state, ZIP code"
                aria-invalid={fieldErrors.address ? "true" : "false"}
                aria-describedby={
                  fieldErrors.address ? "checkout-address-error" : undefined
                }
                className={`${inputClass(Boolean(fieldErrors.address))} resize-y`}
              />
              {fieldErrors.address && (
                <p
                  id="checkout-address-error"
                  className="mt-1.5 text-xs text-rose-600"
                >
                  {fieldErrors.address}
                </p>
              )}
            </div>
          </section>

          {/* Payment Gateway */}
          <section
            aria-labelledby="payment-gateway-heading"
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CardIcon />
              </span>
              <div>
                <h2
                  id="payment-gateway-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  Payment Gateway
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Choose how you&apos;d like to pay for this order.
                </p>
              </div>
            </div>

            <div
              role="radiogroup"
              aria-labelledby="payment-gateway-heading"
              className="mt-5 space-y-3"
            >
              {PAYMENT_METHODS.map((method) => {
                const Icon = method.icon;
                const selected = paymentMethod === method.value;
                const unavailable =
                  method.value === "SSLCommerz" && !gatewayInfo.enabled;

                return (
                  <button
                    key={method.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={unavailable}
                    onClick={() => {
                      if (unavailable) return;
                      setPaymentMethod(method.value);
                      setSubmitError("");
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:opacity-60 ${
                      selected
                        ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/15"
                        : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/30"
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${method.iconClass}`}
                    >
                      <Icon />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-slate-900">
                        {method.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {unavailable
                          ? "Online payment is temporarily unavailable."
                          : method.description}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                        selected
                          ? "border-emerald-600 bg-emerald-600"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {selected && <CheckIcon className="h-3 w-3 text-white" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {!isCashOnDelivery ? (
              <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <LockIcon className="h-4 w-4 shrink-0 text-emerald-600" />
                    Secure SSLCommerz Checkout
                  </p>
                  <span
                    className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                      gatewayInfo.live
                        ? "bg-emerald-600 text-white"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {gatewayInfo.loading ? "Checking..." : gatewayModeLabel}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  When you place this order you&apos;ll be taken to
                  SSLCommerz&apos;s hosted payment page to pay by card, mobile
                  banking or internet banking. SSLCommerz then sends you back
                  here and we verify the transaction with the gateway before
                  confirming your order.
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    Your order is confirmed only after the payment is verified.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    If payment fails or is cancelled, your cart is kept so you
                    can try again.
                  </li>
                </ul>
                {!gatewayInfo.loading && !gatewayInfo.live && (
                  <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
                    Sandbox mode is on, so no real money moves. Use a test card
                    such as{" "}
                    <span className="font-mono font-semibold">
                      4111 1111 1111 1111
                    </span>{" "}
                    with a future expiry date and CVC{" "}
                    <span className="font-mono font-semibold">111</span>.
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-5 flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/80 px-3.5 py-3 text-xs leading-relaxed text-emerald-800">
                <CashIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Cash on Delivery needs no online payment. Your order is placed
                  as <strong className="font-bold">Pending</strong> and you pay
                  when it arrives.
                </span>
              </p>
            )}
          </section>
        </div>

        {/* Right Column: Payable Summary */}
        <aside className="xl:sticky xl:top-24 xl:col-span-2 xl:self-start">
          <section
            aria-labelledby="payable-summary-heading"
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="payable-summary-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  Payable Summary
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  {formatCount(cartCount)}{" "}
                  {cartCount === 1 ? "item" : "items"} in your cart
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <TicketIcon className="h-5 w-5" />
              </span>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-600">Subtotal</dt>
                <dd className="font-bold text-slate-900">
                  {formatCurrency(subtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-600">Delivery</dt>
                <dd
                  className={
                    subtotal > 0 && deliveryFee === 0
                      ? "font-bold text-emerald-600"
                      : "font-bold text-slate-900"
                  }
                >
                  {subtotal === 0
                    ? "—"
                    : deliveryFee === 0
                      ? "Free"
                      : formatCurrency(deliveryFee)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-600">Coupon Discount</dt>
                <dd className="font-bold text-emerald-600">
                  −{formatCurrency(discountAmount)}
                </dd>
              </div>
            </dl>

            {subtotal > 0 && subtotal < FREE_DELIVERY_THRESHOLD && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800">
                Add {formatCurrency(FREE_DELIVERY_THRESHOLD - subtotal)} more to
                your cart to unlock free delivery.
              </p>
            )}

            <div className="my-5 border-t border-slate-100" />

            {/* Coupon */}
            <div>
              <label
                htmlFor="coupon-code"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Have a Coupon Code?
              </label>

              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-emerald-900">
                      <span className="font-mono">{appliedCoupon.code}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white ${
                          couponEligible ? "bg-emerald-600" : "bg-amber-500"
                        }`}
                      >
                        {couponEligible ? "Applied" : "Not applied"}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-emerald-800">
                      {appliedCoupon.description || "Coupon code"}
                    </p>
                    {couponEligible ? (
                      <p className="mt-0.5 text-xs font-semibold text-emerald-700">
                        You save {formatCurrency(discountAmount)} with this code.
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs font-semibold text-amber-700">
                        {isEmptyCart
                          ? "Add items to your cart to use this code."
                          : `${appliedCoupon.code} needs a minimum order of ${formatCurrency(
                              couponMinOrder
                            )}.`}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="shrink-0 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex items-stretch gap-2">
                  <input
                    id="coupon-code"
                    name="couponCode"
                    type="text"
                    autoComplete="off"
                    value={couponInput}
                    onChange={(event) => {
                      setCouponInput(event.target.value);
                      if (couponError) setCouponError("");
                    }}
                    onKeyDown={handleCouponKeyDown}
                    placeholder="FRESH10 / SAVE5"
                    aria-invalid={couponError ? "true" : "false"}
                    aria-describedby={
                      couponError ? "coupon-error" : "coupon-help"
                    }
                    className={`min-w-0 flex-1 rounded-xl border px-3.5 py-2.5 font-mono text-sm uppercase tracking-wide text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
                      couponError
                        ? "border-rose-300 bg-rose-50/40 focus:border-rose-400 focus:ring-rose-500/20"
                        : "border-slate-200 bg-slate-50 focus:border-emerald-500 focus:ring-emerald-500/20"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={applyingCoupon}
                    className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                  >
                    {applyingCoupon ? "Applying..." : "Apply"}
                  </button>
                </div>
              )}

              {couponError && (
                <p
                  id="coupon-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-rose-600"
                >
                  {couponError}
                </p>
              )}

              {!appliedCoupon && !couponError && (
                <p id="coupon-help" className="mt-1.5 text-[11px] text-slate-500">
                  Try{" "}
                  <span className="font-mono font-semibold text-slate-600">
                    FRESH10
                  </span>{" "}
                  or{" "}
                  <span className="font-mono font-semibold text-slate-600">
                    SAVE5
                  </span>
                  .
                </p>
              )}
            </div>

            {/* Total */}
            <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-5">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {isCashOnDelivery && subtotal > 0
                    ? "Pay on Delivery"
                    : "Total Payable"}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Including delivery and discounts
                </p>
              </div>
              <p className="text-2xl font-extrabold tracking-tight text-emerald-600 sm:text-3xl">
                {formatCurrency(total)}
              </p>
            </div>

            {submitError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium leading-relaxed text-rose-700"
              >
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={cartLoading || isEmptyCart || submitting}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              {submitting ? (
                <>
                  <SpinnerIcon />
                  {isCashOnDelivery
                    ? "Placing Order..."
                    : "Redirecting to SSLCommerz..."}
                </>
              ) : isCashOnDelivery ? (
                <>
                  Place Order
                  <ArrowRightIcon />
                </>
              ) : (
                <>
                  Pay {formatCurrency(total)} with SSLCommerz
                  <ArrowRightIcon />
                </>
              )}
            </button>

            {!cartLoading && isEmptyCart && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-800">
                Your cart is empty, so there is nothing to pay yet.{" "}
                <Link
                  href="/shop"
                  className="font-bold underline decoration-amber-400 underline-offset-2 hover:text-amber-900"
                >
                  Browse the shop
                </Link>{" "}
                to add fresh products before placing an order.
              </p>
            )}

            <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-[11px] leading-relaxed text-slate-500">
              <LockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Stock, prices and totals are verified securely when you place
                the order.
              </span>
            </p>
          </section>
        </aside>
      </form>

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default CheckoutPage;
