"use client";

import { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import {
  ChevronDownIcon,
  PlusIcon,
  SpinnerIcon,
  TicketIcon,
  TrashIcon,
} from "@/components/dashboard/icons";
import { formatCount, formatCurrency } from "@/lib/format";
import {
  COUPON_FIELD_ORDER,
  getTodayInputDate,
  validateCouponForm,
} from "@/lib/productRules";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// The create form is always visible above the table, so there is no "show" flag.
const EMPTY_FORM = {
  code: "",
  type: "percent",
  value: "",
  minOrder: "",
  expiryDate: "",
  usageLimit: "",
};

const EMPTY_ERRORS = {
  code: "",
  type: "",
  value: "",
  minOrder: "",
  expiryDate: "",
  usageLimit: "",
  description: "",
};

const FIELD_IDS = {
  code: "coupon-code",
  type: "coupon-type",
  value: "coupon-value",
  minOrder: "coupon-minOrder",
  expiryDate: "coupon-expiryDate",
  usageLimit: "coupon-usageLimit",
};

const inputClass = (hasError) =>
  `w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
    hasError
      ? "border-rose-300 bg-rose-50/40 focus:border-rose-400 focus:ring-rose-500/20"
      : "border-slate-200 bg-white focus:border-emerald-500 focus:ring-emerald-500/20"
  }`;

const FieldError = ({ id, message }) =>
  message ? (
    <p id={id} className="mt-1.5 text-xs text-rose-600">
      {message}
    </p>
  ) : null;

const FieldHelp = ({ id, children }) => (
  <p id={id} className="mt-1.5 text-[11px] leading-snug text-slate-500">
    {children}
  </p>
);

const formatDiscount = (coupon) => {
  const value = Number(coupon.value) || 0;

  if (coupon.type === "percent") {
    return `${Number(value.toFixed(2)).toLocaleString("en-US")}% off`;
  }

  return `${formatCurrency(value)} off`;
};

const sortByCode = (list) =>
  [...list].sort((a, b) => String(a.code).localeCompare(String(b.code)));

// A coupon can be paused, expired or used up. Expired / used up coupons are
// rejected at checkout even when the pause flag is still "active".
const getCouponStatus = (coupon) => {
  if (coupon.expired) {
    return { label: "Expired", className: "bg-rose-100 text-rose-700", dot: "bg-rose-500" };
  }

  if (coupon.usedUp) {
    return { label: "Used up", className: "bg-amber-100 text-amber-700", dot: "bg-amber-500" };
  }

  if (!coupon.active) {
    return { label: "Paused", className: "bg-slate-100 text-slate-600", dot: "bg-slate-400" };
  }

  return { label: "Active", className: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" };
};

const AdminCouponsPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Always-visible create form
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState(EMPTY_ERRORS);
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  // Row actions
  const [togglingId, setTogglingId] = useState(null);
  const [couponToPause, setCouponToPause] = useState(null);
  const [toggleError, setToggleError] = useState("");
  const [couponToDelete, setCouponToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Load every coupon (active, paused, expired and used up)
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadCoupons = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `${API_URL}/api/admin/coupons`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load coupons");
        }

        setCoupons(
          sortByCode(Array.isArray(data?.coupons) ? data.coupons : [])
        );

        if (isRetry) {
          toast.success("Coupons refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message || "Could not load the coupons. Please try again.";

        setCoupons([]);
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadCoupons();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  const updateField = (field) => (event) => {
    const rawValue = event.target.value;
    const value = field === "code" ? rawValue.toUpperCase() : rawValue;

    setForm((prev) => ({ ...prev, [field]: value }));

    if (field === "type") {
      // Switching between % and $ changes which value limits apply
      setFieldErrors((prev) => ({ ...prev, value: "" }));
    } else {
      setFieldErrors((prev) =>
        prev[field] ? { ...prev, [field]: "" } : prev
      );
    }

    setFormError("");
  };

  const handleCreateCoupon = async (event) => {
    event.preventDefault();

    if (creating) return;

    setFormError("");

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setFormError(message);
      toast.error(message);
      return;
    }

    const errors = validateCouponForm(form);
    setFieldErrors({ ...EMPTY_ERRORS, ...errors });

    const firstInvalid = COUPON_FIELD_ORDER.find((field) => errors[field]);

    if (firstInvalid) {
      toast.error(errors[firstInvalid]);
      document.getElementById(FIELD_IDS[firstInvalid] || `coupon-${firstInvalid}`)?.focus();
      return;
    }

    setCreating(true);

    try {
      const response = await apiFetch(`${API_URL}/api/admin/coupons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code.trim().toUpperCase(),
          type: form.type,
          value: form.value.trim(),
          minOrder: form.minOrder.trim(),
          expiryDate: form.expiryDate.trim(),
          usageLimit: form.usageLimit.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.coupon) {
        const message =
          data?.message || "Could not create the coupon. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      const createdCoupon = data.coupon;

      setCoupons((prevCoupons) =>
        sortByCode([...prevCoupons, createdCoupon])
      );
      setForm(EMPTY_FORM);
      setFieldErrors(EMPTY_ERRORS);
      toast.success(
        data.message || `Coupon ${createdCoupon.code} created successfully.`
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setCreating(false);
    }
  };

  // Pauses or resumes a coupon. Paused coupons are rejected at checkout.
  const handleToggleActive = async (coupon) => {
    if (togglingId || deleting) return;

    if (!userId) {
      toast.error("Your session has expired. Please sign in again.");
      return;
    }

    setTogglingId(coupon._id);
    setToggleError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/coupons/${coupon._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active: !coupon.active }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.coupon) {
        const message =
          data?.message ||
          `Could not update coupon ${coupon.code}. Please try again.`;
        setToggleError(message);
        toast.error(message);
        return;
      }

      const updatedCoupon = data.coupon;

      setCoupons((prevCoupons) =>
        prevCoupons.map((item) =>
          item._id === updatedCoupon._id ? updatedCoupon : item
        )
      );
      setCouponToPause(null);
      toast.success(
        data.message ||
          (updatedCoupon.active
            ? `Coupon ${updatedCoupon.code} is now active.`
            : `Coupon ${updatedCoupon.code} has been paused.`)
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setToggleError(message);
      toast.error(message);
    } finally {
      setTogglingId(null);
    }
  };

  const openPauseDialog = (coupon) => {
    if (togglingId || deleting) return;
    setToggleError("");
    setCouponToPause(coupon);
  };

  const closePauseDialog = () => {
    if (togglingId) return;
    setCouponToPause(null);
    setToggleError("");
  };

  const openDeleteDialog = (coupon) => {
    if (togglingId || deleting) return;
    setDeleteError("");
    setCouponToDelete(coupon);
  };

  const closeDeleteDialog = () => {
    if (deleting) return;
    setCouponToDelete(null);
    setDeleteError("");
  };

  const handleConfirmDelete = async () => {
    if (!couponToDelete || !userId || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/coupons/${couponToDelete._id}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          data?.message || "Could not delete this coupon. Please try again.";
        setDeleteError(message);
        toast.error(message);
        return;
      }

      setCoupons((prevCoupons) =>
        prevCoupons.filter((item) => item._id !== couponToDelete._id)
      );
      setCouponToDelete(null);
      toast.success(
        data?.message || `Coupon ${couponToDelete.code} deleted successfully.`
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setDeleteError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const hasCoupons = coupons.length > 0;
  const rowBusy = Boolean(togglingId) || deleting;
  const todayInput = getTodayInputDate();

  return (
    <div className="w-full">
      <PageHeader
        title="Manage Coupons"
        subtitle="Create discount codes, pause or resume them, and control how long and how often each one can be used."
      />

      {/* Create Coupon Form (always visible) */}
      <section
        id="coupon-form-card"
        aria-labelledby="coupon-form-heading"
        className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2
          id="coupon-form-heading"
          className="text-base font-bold text-slate-900 sm:text-lg"
        >
          Create Coupon
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          New coupons are active immediately and can be used at checkout.
        </p>

        <form onSubmit={handleCreateCoupon} noValidate className="mt-5">
          <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {/* Coupon Code */}
            <div>
              <label
                htmlFor={FIELD_IDS.code}
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Coupon Code
              </label>
              <input
                id={FIELD_IDS.code}
                name="code"
                type="text"
                autoComplete="off"
                maxLength={20}
                value={form.code}
                onChange={updateField("code")}
                placeholder="FRESH15"
                aria-invalid={fieldErrors.code ? "true" : "false"}
                aria-describedby={
                  fieldErrors.code ? "coupon-code-error" : "coupon-code-help"
                }
                className={`${inputClass(
                  Boolean(fieldErrors.code)
                )} uppercase placeholder:normal-case`}
              />
              {fieldErrors.code ? (
                <FieldError id="coupon-code-error" message={fieldErrors.code} />
              ) : (
                <FieldHelp id="coupon-code-help">
                  3–20 characters: letters, numbers, hyphens or underscores.
                </FieldHelp>
              )}
            </div>

            {/* Discount Type */}
            <div>
              <label
                htmlFor={FIELD_IDS.type}
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Discount Type
              </label>
              <div className="relative">
                <select
                  id={FIELD_IDS.type}
                  name="type"
                  value={form.type}
                  onChange={updateField("type")}
                  className={`${inputClass(false)} cursor-pointer appearance-none pr-10`}
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="fixed">Fixed Amount ($)</option>
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
              <FieldHelp id="coupon-type-help">
                {form.type === "percent"
                  ? "Percentage off the order subtotal (max 90%)."
                  : "Fixed dollar amount off the order subtotal."}
              </FieldHelp>
            </div>

            {/* Value */}
            <div>
              <label
                htmlFor={FIELD_IDS.value}
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Value
              </label>
              <div className="relative">
                {form.type === "fixed" ? (
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                    $
                  </span>
                ) : null}
                <input
                  id={FIELD_IDS.value}
                  name="value"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={form.value}
                  onChange={updateField("value")}
                  placeholder={form.type === "percent" ? "10" : "5"}
                  aria-invalid={fieldErrors.value ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.value ? "coupon-value-error" : "coupon-value-help"
                  }
                  className={`${inputClass(
                    Boolean(fieldErrors.value)
                  )} ${form.type === "fixed" ? "pl-7" : "pr-8"}`}
                />
                {form.type === "percent" ? (
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                    %
                  </span>
                ) : null}
              </div>
              {fieldErrors.value ? (
                <FieldError id="coupon-value-error" message={fieldErrors.value} />
              ) : (
                <FieldHelp id="coupon-value-help">
                  {form.type === "percent"
                    ? "A percentage between 1 and 90."
                    : "A dollar amount between $0.01 and $10,000."}
                </FieldHelp>
              )}
            </div>

            {/* Min Order */}
            <div>
              <label
                htmlFor={FIELD_IDS.minOrder}
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Min Order ($)
              </label>
              <input
                id={FIELD_IDS.minOrder}
                name="minOrder"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={form.minOrder}
                onChange={updateField("minOrder")}
                placeholder="0"
                aria-invalid={fieldErrors.minOrder ? "true" : "false"}
                aria-describedby={
                  fieldErrors.minOrder
                    ? "coupon-minOrder-error"
                    : "coupon-minOrder-help"
                }
                className={inputClass(Boolean(fieldErrors.minOrder))}
              />
              {fieldErrors.minOrder ? (
                <FieldError
                  id="coupon-minOrder-error"
                  message={fieldErrors.minOrder}
                />
              ) : (
                <FieldHelp id="coupon-minOrder-help">
                  Leave empty or 0 for no minimum order.
                </FieldHelp>
              )}
            </div>

            {/* Expiry Date */}
            <div>
              <label
                htmlFor={FIELD_IDS.expiryDate}
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Expiry Date
              </label>
              <input
                id={FIELD_IDS.expiryDate}
                name="expiryDate"
                type="date"
                min={todayInput}
                value={form.expiryDate}
                onChange={updateField("expiryDate")}
                aria-invalid={fieldErrors.expiryDate ? "true" : "false"}
                aria-describedby={
                  fieldErrors.expiryDate
                    ? "coupon-expiryDate-error"
                    : "coupon-expiryDate-help"
                }
                className={inputClass(Boolean(fieldErrors.expiryDate))}
              />
              {fieldErrors.expiryDate ? (
                <FieldError
                  id="coupon-expiryDate-error"
                  message={fieldErrors.expiryDate}
                />
              ) : (
                <FieldHelp id="coupon-expiryDate-help">
                  Leave empty to never expire. Valid through the end of that
                  day.
                </FieldHelp>
              )}
            </div>

            {/* Usage Limit */}
            <div>
              <label
                htmlFor={FIELD_IDS.usageLimit}
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Usage Limit
              </label>
              <input
                id={FIELD_IDS.usageLimit}
                name="usageLimit"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={form.usageLimit}
                onChange={updateField("usageLimit")}
                placeholder="Unlimited"
                aria-invalid={fieldErrors.usageLimit ? "true" : "false"}
                aria-describedby={
                  fieldErrors.usageLimit
                    ? "coupon-usageLimit-error"
                    : "coupon-usageLimit-help"
                }
                className={inputClass(Boolean(fieldErrors.usageLimit))}
              />
              {fieldErrors.usageLimit ? (
                <FieldError
                  id="coupon-usageLimit-error"
                  message={fieldErrors.usageLimit}
                />
              ) : (
                <FieldHelp id="coupon-usageLimit-help">
                  Leave empty for unlimited uses.
                </FieldHelp>
              )}
            </div>
          </div>

          {formError && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            >
              {formError}
            </p>
          )}

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:min-w-44"
            >
              {creating ? (
                <>
                  <SpinnerIcon />
                  Creating...
                </>
              ) : (
                <>
                  <PlusIcon />
                  Create Coupon
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={4} />}

      {!loading && !sessionPending && !error && !hasCoupons && (
        <EmptyState
          icon={<TicketIcon className="h-8 w-8" />}
          title="No coupons yet"
          description="Use the form above to create your first discount code. It will be available to customers at checkout right away."
        />
      )}

      {!loading && !sessionPending && !error && hasCoupons && (
        <section
          aria-labelledby="coupons-table-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2
                id="coupons-table-heading"
                className="text-base font-bold text-slate-900 sm:text-lg"
              >
                All Coupons
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Showing {formatCount(coupons.length)}{" "}
                {coupons.length === 1 ? "coupon" : "coupons"}. Pause a coupon
                to stop customers from applying it at checkout.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-sm">
              <caption className="sr-only">
                Coupons with discount, minimum order, expiry date, usage, status
                and actions
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Code
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Discount
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Min Order
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Expiry
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Usage
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map((coupon) => {
                  const isToggling = togglingId === coupon._id;
                  const toggleLabel = coupon.active ? "Pause" : "Resume";
                  const status = getCouponStatus(coupon);
                  const usedCount = Math.max(Number(coupon.usedCount) || 0, 0);
                  const hasLimit =
                    coupon.usageLimit !== null &&
                    coupon.usageLimit !== undefined;

                  return (
                    <tr
                      key={coupon._id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <span className="inline-flex items-center rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-100">
                          {coupon.code}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-900">
                        {formatDiscount(coupon)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                        {Number(coupon.minOrder) > 0 ? (
                          formatCurrency(coupon.minOrder)
                        ) : (
                          <span className="text-slate-400">None</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        {coupon.expiryDate ? (
                          <span className="font-medium tabular-nums text-slate-700">
                            {coupon.expiryDate}
                          </span>
                        ) : (
                          <span className="text-slate-400">Never</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        {hasLimit ? (
                          <>
                            <span className="block font-bold tabular-nums text-slate-900">
                              {formatCount(usedCount)}{" "}
                              <span className="font-medium text-slate-400">
                                / {formatCount(coupon.usageLimit)}
                              </span>
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              {Math.max(
                                (Number(coupon.usageLimit) || 0) - usedCount,
                                0
                              )}{" "}
                              left
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="block font-bold tabular-nums text-slate-900">
                              {formatCount(usedCount)}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              Unlimited
                            </span>
                          </>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.className}`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
                          />
                          {status.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              coupon.active
                                ? openPauseDialog(coupon)
                                : handleToggleActive(coupon)
                            }
                            disabled={rowBusy}
                            aria-label={`${toggleLabel} coupon ${coupon.code}`}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                              coupon.active
                                ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 focus-visible:ring-amber-400"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 focus-visible:ring-emerald-500"
                            }`}
                          >
                            {isToggling && (
                              <SpinnerIcon className="h-3 w-3" />
                            )}
                            {isToggling ? "Saving..." : toggleLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteDialog(coupon)}
                            disabled={rowBusy}
                            aria-label={`Delete coupon ${coupon.code}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
                          >
                            <TrashIcon className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] leading-relaxed text-slate-500 sm:px-6">
            Showing {formatCount(coupons.length)}{" "}
            {coupons.length === 1 ? "coupon" : "coupons"}. Paused, expired and
            used up coupons stay in the list but are rejected at checkout.
            Deleting a coupon removes the code for good; past orders keep their
            discount.
          </p>
        </section>
      )}

      {couponToPause && (
        <ConfirmDialog
          title={`Pause coupon ${couponToPause.code}?`}
          description="Customers won't be able to apply this code at checkout while it's paused. You can resume it anytime, and past orders keep their discount."
          icon={<TicketIcon className="h-5 w-5" />}
          confirmLabel="Yes, Pause Coupon"
          busyLabel="Pausing..."
          busy={togglingId === couponToPause._id}
          error={toggleError}
          onConfirm={() => handleToggleActive(couponToPause)}
          onClose={closePauseDialog}
        />
      )}

      {couponToDelete && (
        <ConfirmDialog
          title={`Delete coupon ${couponToDelete.code}?`}
          description={
            <>
              Customers will no longer be able to apply this code at checkout.
              Past orders keep their discount. This action can&apos;t be undone.
            </>
          }
          icon={<TrashIcon className="h-5 w-5" />}
          confirmLabel="Yes, Delete Coupon"
          busyLabel="Deleting..."
          busy={deleting}
          error={deleteError}
          onConfirm={handleConfirmDelete}
          onClose={closeDeleteDialog}
        />
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default AdminCouponsPage;
