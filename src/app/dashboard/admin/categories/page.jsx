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
  BanIcon,
  CheckCircleIcon,
  SpinnerIcon,
} from "@/components/dashboard/icons";
import { formatCount, formatDateTime } from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const REASON_MAX_LENGTH = 200;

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

const STATUS_RANK = { pending: 0, approved: 1, rejected: 2 };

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

const AdminCategoriesPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // The request currently being approved or rejected in the confirm dialog
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewReason, setReviewReason] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadCategories = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(`${API_URL}/api/admin/categories`, {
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

  const openReviewDialog = (category, decision) => {
    if (reviewBusy) return;
    setReviewError("");
    setReviewReason("");
    setReviewTarget({ category, decision });
  };

  const closeReviewDialog = () => {
    if (reviewBusy) return;
    setReviewTarget(null);
    setReviewError("");
    setReviewReason("");
  };

  const handleConfirmReview = async () => {
    if (!reviewTarget || !userId || reviewBusy) return;

    const { category, decision } = reviewTarget;
    const actionLabel = decision === "approved" ? "approve" : "reject";

    setReviewBusy(true);
    setReviewError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/categories/${encodeURIComponent(category._id)}/review`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            reason: decision === "rejected" ? reviewReason.trim() : "",
          }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.category) {
        const message =
          data?.message ||
          `Could not ${actionLabel} this category. Please try again.`;
        setReviewError(message);
        toast.error(message);
        return;
      }

      const updated = data.category;

      setCategories((prev) =>
        sortCategories(
          prev.map((item) => (item._id === updated._id ? updated : item))
        )
      );
      setReviewTarget(null);
      setReviewReason("");
      toast.success(
        data.message ||
          `Category "${updated.name}" was ${decision === "approved" ? "approved" : "rejected"}.`
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setReviewError(message);
      toast.error(message);
    } finally {
      setReviewBusy(false);
    }
  };

  const totalCount = categories.length;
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
  const isRejectDialog =
    reviewTarget?.decision === "rejected" && reviewTarget?.category;

  return (
    <div className="w-full">
      <PageHeader
        title="Manage Categories"
        subtitle="Review category requests from store managers. Approved categories appear on the storefront and can be used for products."
      />

      {/* Summary */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Categories"
          value={totalCount}
          tone="bg-slate-100 text-slate-600"
        />
        <SummaryCard
          label="Approved"
          value={approvedCount}
          tone="bg-emerald-50 text-emerald-600"
        />
        <SummaryCard
          label="Pending Approval"
          value={pendingCount}
          tone="bg-amber-50 text-amber-600"
        />
        <SummaryCard
          label="Rejected"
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

      {(loading || sessionPending) && !error && <TableSkeleton rows={6} />}

      {!loading && !sessionPending && !error && !hasCategories && (
        <EmptyState
          icon={<CategoryIcon className="h-8 w-8" />}
          title="No categories yet"
          description="There are no category requests to review right now. Categories requested by store managers will appear here."
        />
      )}

      {!loading && !sessionPending && !error && hasCategories && (
        <section
          aria-labelledby="admin-categories-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2
              id="admin-categories-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              Category Requests &amp; Approved Catalog
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Showing {formatCount(categories.length)}{" "}
              {categories.length === 1 ? "category" : "categories"}.
              {pendingCount > 0
                ? ` ${formatCount(pendingCount)} waiting for your review.`
                : " No requests are waiting for review."}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <caption className="sr-only">
                Categories with their status, requester, reviewer, notes and
                review actions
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
                    Requested By
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Reviewed By
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Notes
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Actions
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
                  const isPending = category.status === "pending";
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
                      <td className="px-4 py-4">
                        {category.requestedByUserId ? (
                          <>
                            <span className="block font-medium text-slate-800">
                              {category.requestedByName || "Store manager"}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              {category.requestedByEmail || "—"}
                            </span>
                            <span className="block text-[11px] text-slate-400">
                              {formatDateTime(category.createdAt)}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-slate-500">
                            Initial catalog
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        {category.reviewedAt ? (
                          <>
                            <span className="block font-medium text-slate-800">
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
                      <td className="px-4 py-4">
                        {category.status === "rejected" ? (
                          <span className="block max-w-[220px] text-xs leading-relaxed text-rose-700">
                            {category.rejectionReason ||
                              "Rejected without a reason."}
                          </span>
                        ) : isPending ? (
                          <span className="text-xs text-amber-700">
                            Waiting for admin review.
                          </span>
                        ) : category.requestedByUserId ? (
                          <span className="text-xs text-emerald-700">
                            Live on storefront and product forms.
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">
                            Available for products.
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                        {isPending ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                openReviewDialog(category, "approved")
                              }
                              disabled={reviewBusy}
                              aria-label={`Approve category ${category.name}`}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                            >
                              <CheckCircleIcon className="h-3.5 w-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openReviewDialog(category, "rejected")
                              }
                              disabled={reviewBusy}
                              aria-label={`Reject category ${category.name}`}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
                            >
                              <BanIcon className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            No action needed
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
            Approving a category makes it available in product forms and on the
            storefront right away. Rejecting keeps it out of the catalog; a
            manager can submit the same category again later.
          </p>
        </section>
      )}

      {reviewTarget && (
        <ConfirmDialog
          title={
            reviewTarget.decision === "approved"
              ? `Approve category "${reviewTarget.category.name}"?`
              : `Reject category "${reviewTarget.category.name}"?`
          }
          description={
            reviewTarget.decision === "approved"
              ? `Once approved, "${reviewTarget.category.name}" will appear on the storefront and be selectable in product forms for every store.`
              : `"${reviewTarget.category.name}" will not be available for products or storefront filters. The manager can submit it again later.`
          }
          icon={
            reviewTarget.decision === "approved" ? (
              <CheckCircleIcon className="h-5 w-5" />
            ) : (
              <BanIcon className="h-5 w-5" />
            )
          }
          tone={
            reviewTarget.decision === "approved" ? "primary" : "danger"
          }
          confirmLabel={
            reviewTarget.decision === "approved"
              ? "Approve Category"
              : "Reject Request"
          }
          busyLabel={
            reviewTarget.decision === "approved"
              ? "Approving..."
              : "Rejecting..."
          }
          busy={reviewBusy}
          error={reviewError}
          onConfirm={handleConfirmReview}
          onClose={closeReviewDialog}
        >
          {isRejectDialog && (
            <div>
              <label
                htmlFor="category-review-reason"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Reason (optional)
              </label>
              <textarea
                id="category-review-reason"
                name="reason"
                rows={3}
                maxLength={REASON_MAX_LENGTH}
                value={reviewReason}
                onChange={(event) => {
                  setReviewReason(event.target.value);
                  if (reviewError) setReviewError("");
                }}
                disabled={reviewBusy}
                placeholder="e.g. Duplicate of an existing category"
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
              />
              <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                Shown to the manager on their Categories page. Up to{" "}
                {REASON_MAX_LENGTH} characters.
              </p>
            </div>
          )}
        </ConfirmDialog>
      )}

      <ToastContainer position="top-center" autoClose={1500} />
    </div>
  );
};

export default AdminCategoriesPage;
