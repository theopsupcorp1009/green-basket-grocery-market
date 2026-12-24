"use client";

import { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import { PlusIcon, SpinnerIcon } from "@/components/dashboard/icons";
import { formatCount, formatDateTime } from "@/lib/format";
import {
  CATEGORY_NAME_MAX_LENGTH,
  validateCategoryName,
} from "@/lib/productRules";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const STATUS_META = {
  approved: {
    label: "Approved",
    className: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500",
  },
  pending: {
    label: "Pending approval",
    className: "bg-amber-100 text-amber-700",
    dot: "bg-amber-500",
  },
  rejected: {
    label: "Rejected",
    className: "bg-rose-100 text-rose-700",
    dot: "bg-rose-500",
  },
};

const STATUS_RANK = { pending: 0, rejected: 1, approved: 2 };

const sortCategories = (list) =>
  [...list].sort((a, b) => {
    const rankDiff =
      (STATUS_RANK[a.status] ?? 3) - (STATUS_RANK[b.status] ?? 3);

    return rankDiff !== 0
      ? rankDiff
      : String(a.name).localeCompare(String(b.name));
  });

const CategoryIcon = ({ className = "h-5 w-5" }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20.6 13.4 11 3H3v8l9.6 9.6a2 2 0 0 0 2.8 0l5.2-5.2a2 2 0 0 0 0-2.8Z" />
    <circle cx="7.5" cy="7.5" r="1.5" />
  </svg>
);

const SummaryCard = ({ label, value, tone }) => (
  <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
    <span
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tone}`}
    >
      <CategoryIcon className="h-5 w-5" />
    </span>
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-slate-900">
        {formatCount(value)}
      </p>
    </div>
  </div>
);

const ManagerCategoriesPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadCategories = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(`${API_URL}/api/manager/categories`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load categories");
        }

        setCategories(
          sortCategories(Array.isArray(data?.categories) ? data.categories : [])
        );

        if (isRetry) {
          toast.success("Categories refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message ||
              "Could not load the categories. Please try again.";

        setCategories([]);
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadCategories();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  const handleRequestCategory = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setFormError("");

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setFormError(message);
      toast.error(message);
      return;
    }

    const validationError = validateCategoryName(name);
    setNameError(validationError);

    if (validationError) {
      toast.error(validationError);
      document.getElementById("category-name")?.focus();
      return;
    }

    setSubmitting(true);

    try {
      const response = await apiFetch(`${API_URL}/api/manager/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.category) {
        const message =
          data?.message ||
          "Could not submit the category request. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      const saved = data.category;

      setCategories((prev) => {
        const exists = prev.some((item) => item._id === saved._id);
        const next = exists
          ? prev.map((item) => (item._id === saved._id ? saved : item))
          : [...prev, saved];
        return sortCategories(next);
      });
      setName("");
      setNameError("");
      toast.success(
        data.message ||
          `Category "${saved.name}" was sent to the admin for approval.`
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const approvedCount = categories.filter(
    (category) => category.status === "approved"
  ).length;
  const pendingCount = categories.filter(
    (category) => category.status === "pending"
  ).length;
  const rejectedCount = categories.filter(
    (category) => category.status === "rejected"
  ).length;
  const hasCategories = categories.length > 0;

  return (
    <div className="w-full">
      <PageHeader
        title="Categories"
        subtitle="Browse the approved storefront categories and request new ones. A new category goes live only after an admin approves it."
      />

      {/* Request Category Form (always visible) */}
      <section
        aria-labelledby="category-form-heading"
        className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2
          id="category-form-heading"
          className="text-base font-bold text-slate-900 sm:text-lg"
        >
          Request a New Category
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          Approved categories are used by product forms and storefront filters.
        </p>

        <form onSubmit={handleRequestCategory} noValidate className="mt-5">
          <div className="max-w-xl">
            <label
              htmlFor="category-name"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Category Name
            </label>
            <input
              id="category-name"
              name="name"
              type="text"
              autoComplete="off"
              maxLength={CATEGORY_NAME_MAX_LENGTH}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (nameError) setNameError("");
                if (formError) setFormError("");
              }}
              placeholder="e.g. Organic Produce"
              aria-invalid={nameError ? "true" : "false"}
              aria-describedby={
                nameError ? "category-name-error" : "category-name-help"
              }
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
                nameError
                  ? "border-rose-300 bg-rose-50/40 focus:border-rose-400 focus:ring-rose-500/20"
                  : "border-slate-200 bg-white focus:border-emerald-500 focus:ring-emerald-500/20"
              }`}
            />
            {nameError ? (
              <p id="category-name-error" className="mt-1.5 text-xs text-rose-600">
                {nameError}
              </p>
            ) : (
              <p id="category-name-help" className="mt-1.5 text-xs text-slate-500">
                2–{CATEGORY_NAME_MAX_LENGTH} characters. Letters, numbers,
                spaces and &apos; &amp; . - are allowed.
              </p>
            )}
          </div>

          {formError && (
            <p
              role="alert"
              className="mt-5 max-w-xl rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            >
              {formError}
            </p>
          )}

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:min-w-48"
            >
              {submitting ? (
                <>
                  <SpinnerIcon />
                  Sending Request...
                </>
              ) : (
                <>
                  <PlusIcon />
                  Request Category
                </>
              )}
            </button>
            <p className="text-xs leading-relaxed text-slate-500">
              Requests stay pending until an admin approves or rejects them.
            </p>
          </div>
        </form>
      </section>

      {/* Summary */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Approved Categories"
          value={approvedCount}
          tone="bg-emerald-50 text-emerald-600"
        />
        <SummaryCard
          label="My Pending Requests"
          value={pendingCount}
          tone="bg-amber-50 text-amber-600"
        />
        <SummaryCard
          label="My Rejected Requests"
          value={rejectedCount}
          tone="bg-rose-50 text-rose-600"
        />
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={5} />}

      {!loading && !sessionPending && !error && !hasCategories && (
        <EmptyState
          icon={<CategoryIcon className="h-8 w-8" />}
          title="No categories yet"
          description="Use the form above to request the first category. An admin needs to approve it before it can be used for products."
        />
      )}

      {!loading && !sessionPending && !error && hasCategories && (
        <section
          aria-labelledby="manager-categories-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2
              id="manager-categories-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              Categories &amp; My Requests
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Showing {formatCount(categories.length)}{" "}
              {categories.length === 1 ? "category" : "categories"}.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <caption className="sr-only">
                Approved categories and this manager&apos;s category requests
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Requested
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Reviewed
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((category) => {
                  const status = STATUS_META[category.status] || {
                    label: category.status || "Unknown",
                    className: "bg-slate-100 text-slate-600",
                    dot: "bg-slate-400",
                  };
                  const isOwnRequest = Boolean(category.requestedByUserId);
                  const requesterLabel = isOwnRequest
                    ? category.requestedByName ||
                      category.requestedByEmail ||
                      "Store manager"
                    : "Initial catalog";
                  const reviewerLabel = category.reviewedByName
                    ? `${category.reviewedByName} (admin)`
                    : category.reviewedByUserId
                      ? "Administrator"
                      : "";

                  return (
                    <tr
                      key={category._id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-bold text-slate-900 sm:px-6">
                        {category.name}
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
                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="block text-slate-700">
                          {requesterLabel}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {formatDateTime(category.createdAt)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        {category.reviewedAt ? (
                          <>
                            <span className="block text-slate-700">
                              {reviewerLabel || "Administrator"}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              {formatDateTime(category.reviewedAt)}
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-slate-600 sm:px-6">
                        {category.status === "rejected" ? (
                          <span className="block max-w-xs text-xs leading-relaxed text-rose-700">
                            {category.rejectionReason ||
                              "No reason was provided. You can request this category again."}
                          </span>
                        ) : category.status === "pending" ? (
                          <span className="text-xs text-amber-700">
                            Waiting for admin review.
                          </span>
                        ) : isOwnRequest ? (
                          <span className="text-xs text-emerald-700">
                            Live on the storefront and in product forms.
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">
                            Available for products.
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] leading-relaxed text-slate-500 sm:px-6">
            Only approved categories appear on the storefront and can be chosen
            when adding or editing products. Rejected categories can be
            submitted again for another review.
          </p>
        </section>
      )}

      <ToastContainer position="top-center" autoClose={1500} />
    </div>
  );
};

export default ManagerCategoriesPage;
