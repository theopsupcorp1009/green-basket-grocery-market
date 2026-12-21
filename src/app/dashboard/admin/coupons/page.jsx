"use client";

import { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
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
import { formatCurrency } from "@/lib/format";
import { validateCouponForm } from "@/lib/productRules";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const EMPTY_FORM = {
  code: "",
  type: "percent",
  value: "",
  minOrder: "",
  description: "",
};

const EMPTY_ERRORS = {
  code: "",
  value: "",
  minOrder: "",
  description: "",
};

const COUPON_FIELD_ORDER = ["code", "value", "minOrder", "description"];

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

const formatDiscount = (coupon) => {
  const value = Number(coupon.value) || 0;

  if (coupon.type === "percent") {
    return `${Number(value.toFixed(2)).toLocaleString("en-US")}% off`;
  }

  return `${formatCurrency(value)} off`;
};

const AdminCouponsPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Inline create form
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState(EMPTY_ERRORS);
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  // Row actions
  const [togglingId, setTogglingId] = useState(null);
  const [couponToDelete, setCouponToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Load every coupon (active and inactive)
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadCoupons = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/admin/coupons?adminId=${encodeURIComponent(userId)}`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load coupons");
        }

        setCoupons(Array.isArray(data?.coupons) ? data.coupons : []);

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
    setFieldErrors((prev) =>
      field === "type" ? EMPTY_ERRORS : prev[field] ? { ...prev, [field]: "" } : prev
    );
    setFormError("");
  };

  const openCreateForm = () => {
    setForm(EMPTY_FORM);
    setFieldErrors(EMPTY_ERRORS);
    setFormError("");
    setShowForm(true);
  };

  const closeCreateForm = () => {
    if (creating) return;

    setShowForm(false);
    setForm(EMPTY_FORM);
    setFieldErrors(EMPTY_ERRORS);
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
    setFieldErrors(errors);

    const firstInvalid = COUPON_FIELD_ORDER.find((field) => errors[field]);

    if (firstInvalid) {
      toast.error(errors[firstInvalid]);
      document.getElementById(`coupon-${firstInvalid}`)?.focus();
      return;
    }

    setCreating(true);

    try {
      const response = await fetch(`${API_URL}/api/admin/coupons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminId: userId,
          code: form.code.trim().toUpperCase(),
          type: form.type,
          value: form.value.trim(),
          minOrder: form.minOrder.trim(),
          description: form.description.trim(),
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
        [...prevCoupons, createdCoupon].sort((a, b) =>
          String(a.code).localeCompare(String(b.code))
        )
      );
      setShowForm(false);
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

  const handleToggleActive = async (coupon) => {
    if (togglingId || deleting) return;

    if (!userId) {
      toast.error("Your session has expired. Please sign in again.");
      return;
    }

    setTogglingId(coupon._id);

    try {
      const response = await fetch(
        `${API_URL}/api/admin/coupons/${coupon._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ adminId: userId, active: !coupon.active }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.coupon) {
        toast.error(
          data?.message ||
            `Could not update coupon ${coupon.code}. Please try again.`
        );
        return;
      }

      const updatedCoupon = data.coupon;

      setCoupons((prevCoupons) =>
        prevCoupons.map((item) =>
          item._id === updatedCoupon._id ? updatedCoupon : item
        )
      );
      toast.success(
        data.message ||
          `Coupon ${updatedCoupon.code} is now ${
            updatedCoupon.active ? "active" : "inactive"
          }.`
      );
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setTogglingId(null);
    }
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
      const response = await fetch(
        `${API_URL}/api/admin/coupons/${couponToDelete._id}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ adminId: userId }),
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

  return (
    <div className="w-full">
      <PageHeader
        title="Coupons"
        subtitle="Create and manage discount codes customers can apply at checkout."
      >
        <button
          type="button"
          onClick={showForm ? closeCreateForm : openCreateForm}
          disabled={creating}
          aria-expanded={showForm}
          aria-controls="coupon-form-card"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          {!showForm && <PlusIcon />}
          {showForm ? "Close Form" : "Add Coupon"}
        </button>
      </PageHeader>

      {/* Create Coupon Form */}
      {showForm && (
        <section
          id="coupon-form-card"
          aria-labelledby="coupon-form-heading"
          className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
        >
          <h2
            id="coupon-form-heading"
            className="text-base font-bold text-slate-900 sm:text-lg"
          >
            Add Coupon
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            New coupons are active immediately and can be used at checkout.
          </p>

          <form onSubmit={handleCreateCoupon} noValidate className="mt-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* Code */}
              <div>
                <label
                  htmlFor="coupon-code"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Coupon Code
                </label>
                <input
                  id="coupon-code"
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
                  className={`${inputClass(Boolean(fieldErrors.code))} uppercase placeholder:normal-case`}
                />
                {fieldErrors.code ? (
                  <FieldError id="coupon-code-error" message={fieldErrors.code} />
                ) : (
                  <p id="coupon-code-help" className="mt-1.5 text-xs text-slate-500">
                    3–20 characters: letters, numbers, hyphens or underscores.
                    Saved in uppercase.
                  </p>
                )}
              </div>

              {/* Type */}
              <div>
                <label
                  htmlFor="coupon-type"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Type
                </label>
                <div className="relative">
                  <select
                    id="coupon-type"
                    name="type"
                    value={form.type}
                    onChange={updateField("type")}
                    className={`${inputClass(false)} cursor-pointer appearance-none pr-10`}
                  >
                    <option value="percent">Percentage discount (%)</option>
                    <option value="fixed">Fixed amount ($)</option>
                  </select>
                  <ChevronDownIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {form.type === "percent"
                    ? "Takes a percentage off the order subtotal (max 90%)."
                    : "Takes a fixed dollar amount off the order subtotal."}
                </p>
              </div>

              {/* Value */}
              <div>
                <label
                  htmlFor="coupon-value"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Discount Value ({form.type === "percent" ? "%" : "$"})
                </label>
                <input
                  id="coupon-value"
                  name="value"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={form.value}
                  onChange={updateField("value")}
                  placeholder={form.type === "percent" ? "10" : "5"}
                  aria-invalid={fieldErrors.value ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.value ? "coupon-value-error" : undefined
                  }
                  className={inputClass(Boolean(fieldErrors.value))}
                />
                <FieldError
                  id="coupon-value-error"
                  message={fieldErrors.value}
                />
              </div>

              {/* Min Order */}
              <div>
                <label
                  htmlFor="coupon-minOrder"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Min Order ($ optional)
                </label>
                <input
                  id="coupon-minOrder"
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
                  <p
                    id="coupon-minOrder-help"
                    className="mt-1.5 text-xs text-slate-500"
                  >
                    Leave empty for no minimum order.
                  </p>
                )}
              </div>

              {/* Description */}
              <div className="sm:col-span-2">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="coupon-description"
                    className="text-sm font-medium text-slate-700"
                  >
                    Description (optional)
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {form.description.trim().length}/120
                  </span>
                </div>
                <input
                  id="coupon-description"
                  name="description"
                  type="text"
                  autoComplete="off"
                  maxLength={120}
                  value={form.description}
                  onChange={updateField("description")}
                  placeholder="e.g. 10% off your first order"
                  aria-invalid={fieldErrors.description ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.description
                      ? "coupon-description-error"
                      : undefined
                  }
                  className={inputClass(Boolean(fieldErrors.description))}
                />
                <FieldError
                  id="coupon-description-error"
                  message={fieldErrors.description}
                />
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
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:min-w-40"
              >
                {creating ? (
                  <>
                    <SpinnerIcon />
                    Creating...
                  </>
                ) : (
                  "Create Coupon"
                )}
              </button>
              <button
                type="button"
                onClick={closeCreateForm}
                disabled={creating}
                className="inline-flex items-center justify-center rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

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
          description="Create your first discount code and it will be available to customers at checkout right away."
        >
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            <PlusIcon />
            Add Coupon
          </button>
        </EmptyState>
      )}

      {!loading && !sessionPending && !error && hasCoupons && (
        <section
          aria-labelledby="coupons-table-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <h2 id="coupons-table-heading" className="sr-only">
            All coupons
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <caption className="sr-only">
                Coupons with discount, minimum order, status and actions
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Code
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Description
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Discount
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Min Order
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
                  const toggleLabel = coupon.active
                    ? "Deactivate"
                    : "Activate";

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
                      <td className="max-w-[280px] px-4 py-4 text-slate-600">
                        {coupon.description || (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-900">
                        {formatDiscount(coupon)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                        {Number(coupon.minOrder) > 0 ? (
                          formatCurrency(coupon.minOrder)
                        ) : (
                          <span className="text-slate-400">No minimum</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            coupon.active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              coupon.active ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {coupon.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(coupon)}
                            disabled={rowBusy}
                            aria-label={`${toggleLabel} coupon ${coupon.code}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                          >
                            {isToggling && (
                              <SpinnerIcon className="h-3 w-3 text-emerald-600" />
                            )}
                            {isToggling ? "Saving..." : toggleLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteDialog(coupon)}
                            disabled={rowBusy}
                            aria-label={`Delete coupon ${coupon.code}`}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
                          >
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
            Showing {coupons.length} {coupons.length === 1 ? "coupon" : "coupons"}.
            Deactivated coupons stay in the list but are rejected at checkout.
            Deleting a coupon removes the code for good; past orders keep their
            discount.
          </p>
        </section>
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
