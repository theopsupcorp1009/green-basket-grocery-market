"use client";

import { Suspense, useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { useQueryFilter } from "@/lib/useQueryFilter";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import { StatusPill, TypePill } from "@/components/dashboard/RequestBadges";
import {
  BanIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  InboxIcon,
  RefreshIcon,
  SpinnerIcon,
} from "@/components/dashboard/icons";
import {
  STORE_REQUEST_REASON_MAX_LENGTH,
  describeStoreRequest,
  isOpenStoreRequest,
  sortStoreRequests,
  summarizeStoreRequests,
} from "@/components/dashboard/storeRequests";
import { formatCount, formatDateTime } from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "pending", label: "Pending" },
  { key: "reviewing", label: "Reviewing" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
];
const STATUS_KEYS = STATUS_FILTERS.map((filter) => filter.key);

const TYPE_FILTERS = [
  { key: "all", label: "All types" },
  { key: "add", label: "Add store" },
  { key: "update", label: "Update store" },
  { key: "delete", label: "Delete store" },
];
const TYPE_KEYS = TYPE_FILTERS.map((filter) => filter.key);

const matchesStatusFilter = (request, filter) => {
  if (filter === "all") return true;
  if (filter === "open") return isOpenStoreRequest(request.status);
  return request.status === filter;
};

const SummaryCard = ({ label, value, tone, icon }) => (
  <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
    <span
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tone}`}
    >
      {icon}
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

const AdminRequestsContent = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  // Filters live in the URL (?status=open&type=delete) so the overview cards
  // and notifications can link straight to the right slice.
  const [statusFilter, setStatusFilter] = useQueryFilter(
    "status",
    "all",
    STATUS_KEYS
  );
  const [typeFilter, setTypeFilter] = useQueryFilter("type", "all", TYPE_KEYS);

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Row-level "start review" action
  const [startingId, setStartingId] = useState(null);

  // The request currently being accepted or rejected in the confirm dialog
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewReason, setReviewReason] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadRequests = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `${API_URL}/api/admin/store-requests`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load store requests");
        }

        setRequests(
          sortStoreRequests(Array.isArray(data?.requests) ? data.requests : [])
        );

        if (isRetry) {
          toast.success("Store requests refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message ||
              "Could not load the store requests. Please try again.";

        setRequests([]);
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadRequests();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  const notifyBell = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("gb:notifications-changed"));
    }
  };

  // pending → reviewing (lets the manager know an admin picked it up)
  const handleStartReview = async (request) => {
    if (!userId || startingId || reviewBusy) return;

    setStartingId(request._id);

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/store-requests/${encodeURIComponent(
          request._id
        )}/review`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision: "reviewing" }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.request) {
        toast.error(
          data?.message ||
            "Could not start reviewing this request. Please try again."
        );
        return;
      }

      const updated = data.request;

      setRequests((prev) =>
        sortStoreRequests(
          prev.map((item) => (item._id === updated._id ? updated : item))
        )
      );
      notifyBell();
      toast.success(data.message || "Request marked as reviewing.");
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setStartingId(null);
    }
  };

  const openReviewDialog = (request, decision) => {
    if (reviewBusy || startingId) return;
    setReviewError("");
    setReviewReason("");
    setReviewTarget({ request, decision });
  };

  const closeReviewDialog = () => {
    if (reviewBusy) return;
    setReviewTarget(null);
    setReviewError("");
    setReviewReason("");
  };

  const handleConfirmReview = async () => {
    if (!reviewTarget || !userId || reviewBusy) return;

    const { request, decision } = reviewTarget;
    const actionLabel = decision === "accepted" ? "accept" : "reject";

    setReviewBusy(true);
    setReviewError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/store-requests/${encodeURIComponent(
          request._id
        )}/review`,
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

      if (!response.ok || !data?.request) {
        const message =
          data?.message ||
          `Could not ${actionLabel} this request. Please try again.`;
        setReviewError(message);
        toast.error(message);
        return;
      }

      const updated = data.request;
      const autoRejected = Array.isArray(data?.autoRejected)
        ? data.autoRejected
        : [];

      // Merge the reviewed request and any requests auto-rejected with it
      setRequests((prev) => {
        const replacements = new Map([
          [updated._id, updated],
          ...autoRejected.map((item) => [item._id, item]),
        ]);

        return sortStoreRequests(
          prev.map((item) => replacements.get(item._id) || item)
        );
      });
      setReviewTarget(null);
      setReviewReason("");
      notifyBell();
      toast.success(
        data.message ||
          `The store request was ${decision === "accepted" ? "accepted" : "rejected"}.`
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setReviewError(message);
      toast.error(message);
    } finally {
      setReviewBusy(false);
    }
  };

  const summary = summarizeStoreRequests(requests);
  const filterCounts = {
    all: summary.total,
    open: summary.open,
    pending: summary.pending,
    reviewing: summary.reviewing,
    accepted: summary.accepted,
    rejected: summary.rejected,
  };
  const filteredRequests = requests.filter(
    (request) =>
      matchesStatusFilter(request, statusFilter) &&
      (typeFilter === "all" || request.type === typeFilter)
  );
  const hasRequests = requests.length > 0;
  const rowBusy = reviewBusy || Boolean(startingId);
  const isRejectDialog =
    reviewTarget?.decision === "rejected" && reviewTarget?.request;
  const isAcceptDialog =
    reviewTarget?.decision === "accepted" && reviewTarget?.request;
  const reviewDescription = reviewTarget?.request
    ? describeStoreRequest(reviewTarget.request)
    : null;

  let dialogTitle = "";
  let dialogDescription = "";
  let dialogBullets = [];

  if (reviewTarget) {
    const { request, decision } = reviewTarget;
    const label = reviewDescription?.storeLabel || request.storeName || "store";
    const managerName = request.requestedByName || "The store manager";

    if (decision === "accepted") {
      if (request.type === "add") {
        dialogTitle = `Accept request to add "${label}"?`;
        dialogDescription = `Once accepted, "${label}" is created as an active store and added to the stores managed by ${managerName}. Their existing stores stay assigned and they can switch to the new store from the store switcher.`;
      } else if (request.type === "update") {
        dialogTitle = `Accept update request for "${label}"?`;
        dialogDescription = `Once accepted, the changes below are applied to "${label}" right away. Products and assigned managers are updated automatically if the store is renamed.`;
      } else {
        dialogTitle = `Accept request to delete "${label}"?`;
        dialogDescription = `Once accepted, "${label}" is permanently deleted. Managers who also manage other stores keep them; a manager left with no stores falls back to the default store. This action can't be undone.`;
      }

      dialogBullets = reviewDescription?.details || [];
    } else {
      if (request.type === "add") {
        dialogTitle = `Reject request to add "${label}"?`;
      } else if (request.type === "update") {
        dialogTitle = `Reject update request for "${label}"?`;
      } else {
        dialogTitle = `Reject request to delete "${label}"?`;
      }

      dialogDescription = `The request stays unapplied and ${managerName} is notified with your reason. They can send a new request with updated details afterwards.`;
    }
  }

  return (
    <div className="w-full">
      <PageHeader
        title="Manage Requests"
        subtitle="Review store requests from store managers. Accepting a request applies the store change right away; rejecting tells the manager why."
      >
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          <RefreshIcon />
          Refresh
        </button>
      </PageHeader>

      {/* Summary */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard
          label="Total Requests"
          value={summary.total}
          tone="bg-slate-100 text-slate-600"
          icon={<InboxIcon className="h-5 w-5" />}
        />
        <SummaryCard
          label="Pending"
          value={summary.pending}
          tone="bg-amber-50 text-amber-600"
          icon={<ClockIcon className="h-5 w-5" />}
        />
        <SummaryCard
          label="Reviewing"
          value={summary.reviewing}
          tone="bg-indigo-50 text-indigo-600"
          icon={<EyeIcon className="h-5 w-5" />}
        />
        <SummaryCard
          label="Accepted"
          value={summary.accepted}
          tone="bg-emerald-50 text-emerald-600"
          icon={<CheckCircleIcon className="h-5 w-5" />}
        />
        <SummaryCard
          label="Rejected"
          value={summary.rejected}
          tone="bg-rose-50 text-rose-600"
          icon={<BanIcon className="h-5 w-5" />}
        />
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter requests by status"
          className="flex flex-wrap items-center gap-2"
        >
          {STATUS_FILTERS.map((filter) => {
            const active = statusFilter === filter.key;

            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => setStatusFilter(filter.key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                    : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {filter.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {formatCount(filterCounts[filter.key] || 0)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="request-type-filter"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Type
          </label>
          <select
            id="request-type-filter"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {TYPE_FILTERS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={6} />}

      {!loading && !sessionPending && !error && !hasRequests && (
        <EmptyState
          icon={<InboxIcon className="h-8 w-8" />}
          title="No store requests yet"
          description="Requests from store managers to add, update or delete their store will appear here. You'll also get a notification for each new request."
        />
      )}

      {!loading && !sessionPending && !error && hasRequests && (
        <section
          aria-labelledby="admin-requests-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2
              id="admin-requests-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              Store Change Requests
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Showing {formatCount(filteredRequests.length)} of{" "}
              {formatCount(requests.length)}{" "}
              {requests.length === 1 ? "request" : "requests"}.
              {summary.open > 0
                ? ` ${formatCount(summary.open)} still ${
                    summary.open === 1 ? "needs" : "need"
                  } review.`
                : " Nothing is waiting for review."}
            </p>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="px-5 py-12 text-center sm:px-6">
              <p className="text-sm font-semibold text-slate-700">
                No requests match these filters
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try another status or request type to see more requests.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setTypeFilter("all");
                }}
                className="mt-4 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-emerald-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1140px] text-left text-sm">
                <caption className="sr-only">
                  Store change requests with the manager, requested changes,
                  status and review actions
                </caption>
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th scope="col" className="px-5 py-3.5 sm:px-6">
                      Request
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Requested By
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Requested Changes
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Reviewed / Notes
                    </th>
                    <th scope="col" className="px-5 py-3.5 sm:px-6">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRequests.map((request) => {
                    const description = describeStoreRequest(request);
                    const isPending = request.status === "pending";
                    const isReviewing = request.status === "reviewing";
                    const isStarting = startingId === request._id;
                    const reviewerLabel = request.reviewedByName
                      ? `${request.reviewedByName} (admin)`
                      : request.reviewedByUserId
                        ? "Administrator"
                        : "";
                    const storeIdLabel =
                      request.type === "add"
                        ? "New store will be created on approval"
                        : `Store ID: ${request.targetStoreId || "—"}`;

                    return (
                      <tr
                        key={request._id}
                        className="align-top transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4 sm:px-6">
                          <TypePill type={request.type} />
                          <p className="mt-2 font-bold text-slate-900">
                            {description.headline}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {storeIdLabel}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <span className="block font-medium text-slate-800">
                            {request.requestedByName || "Store manager"}
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {request.requestedByEmail || "—"}
                          </span>
                          <span className="block text-[11px] text-slate-400">
                            {formatDateTime(request.createdAt)}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <ul className="max-w-xs space-y-1 text-xs leading-relaxed text-slate-600">
                            {description.details.map((line, index) => (
                              <li key={index}>{line}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          <StatusPill status={request.status} />
                        </td>
                        <td className="px-4 py-4">
                          {request.status === "rejected" ? (
                            <>
                              <span className="block max-w-[210px] text-xs leading-relaxed text-rose-700">
                                {request.rejectionReason ||
                                  "Rejected without a reason."}
                              </span>
                              {request.reviewedAt && (
                                <span className="mt-1 block text-[11px] text-slate-400">
                                  {reviewerLabel || "Administrator"} ·{" "}
                                  {formatDateTime(request.reviewedAt)}
                                </span>
                              )}
                            </>
                          ) : request.status === "accepted" ? (
                            <>
                              <span className="block max-w-[210px] text-xs leading-relaxed text-emerald-700">
                                {request.type === "add"
                                  ? `Store created${
                                      request.appliedStoreName
                                        ? ` as "${request.appliedStoreName}"`
                                        : ""
                                    } and added to manager's stores.`
                                  : request.type === "update"
                                    ? `Applied to "${request.appliedStoreName || request.storeName}".`
                                    : `Store "${request.appliedStoreName || request.storeName}" deleted.`}
                              </span>
                              {request.reviewedAt && (
                                <span className="mt-1 block text-[11px] text-slate-400">
                                  {reviewerLabel || "Administrator"} ·{" "}
                                  {formatDateTime(request.reviewedAt)}
                                </span>
                              )}
                            </>
                          ) : isReviewing ? (
                            <span className="block max-w-[210px] text-xs leading-relaxed text-indigo-700">
                              Review in progress. Accept or reject when ready.
                            </span>
                          ) : (
                            <span className="block max-w-[210px] text-xs leading-relaxed text-amber-700">
                              Waiting for an admin to start the review.
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                          {isPending || isReviewing ? (
                            <div className="flex flex-wrap items-center gap-2">
                              {isPending && (
                                <button
                                  type="button"
                                  onClick={() => handleStartReview(request)}
                                  disabled={rowBusy}
                                  aria-label={`Start reviewing ${description.headline}`}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                                >
                                  {isStarting ? (
                                    <SpinnerIcon className="h-3.5 w-3.5" />
                                  ) : (
                                    <EyeIcon className="h-3.5 w-3.5" />
                                  )}
                                  {isStarting ? "Starting..." : "Start Review"}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  openReviewDialog(request, "accepted")
                                }
                                disabled={rowBusy}
                                aria-label={`Accept ${description.headline}`}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                              >
                                <CheckCircleIcon className="h-3.5 w-3.5" />
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  openReviewDialog(request, "rejected")
                                }
                                disabled={rowBusy}
                                aria-label={`Reject ${description.headline}`}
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
          )}

          <p className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] leading-relaxed text-slate-500 sm:px-6">
            Start Review lets the manager know you are looking at the request.
            Accepting an add request creates the store and adds it to the
            requesting manager&apos;s stores — their existing stores stay
            assigned; accepting an update renames the store or changes its
            description; accepting a delete removes the store only when it has
            no products or order history, and managers keep any other stores
            they manage. Managers are notified of every decision.
          </p>
        </section>
      )}

      {reviewTarget && (
        <ConfirmDialog
          title={dialogTitle}
          description={dialogDescription}
          icon={
            reviewTarget.decision === "accepted" ? (
              <CheckCircleIcon className="h-5 w-5" />
            ) : (
              <BanIcon className="h-5 w-5" />
            )
          }
          tone={reviewTarget.decision === "accepted" ? "primary" : "danger"}
          confirmLabel={
            reviewTarget.decision === "accepted"
              ? "Accept Request"
              : "Reject Request"
          }
          busyLabel={
            reviewTarget.decision === "accepted"
              ? "Accepting..."
              : "Rejecting..."
          }
          busy={reviewBusy}
          error={reviewError}
          onConfirm={handleConfirmReview}
          onClose={closeReviewDialog}
        >
          {isAcceptDialog && dialogBullets.length > 0 && (
            <ul className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
              {dialogBullets.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          )}

          {isRejectDialog && (
            <div>
              <label
                htmlFor="store-request-review-reason"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Reason (optional)
              </label>
              <textarea
                id="store-request-review-reason"
                name="reason"
                rows={3}
                maxLength={STORE_REQUEST_REASON_MAX_LENGTH}
                value={reviewReason}
                onChange={(event) => {
                  setReviewReason(event.target.value);
                  if (reviewError) setReviewError("");
                }}
                disabled={reviewBusy}
                placeholder="e.g. Store name is already taken, or the store still has stock"
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
              />
              <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                Shown to the manager in their notifications and on My Store. Up
                to {STORE_REQUEST_REASON_MAX_LENGTH} characters.
              </p>
            </div>
          )}
        </ConfirmDialog>
      )}

      <ToastContainer position="top-center" autoClose={1500} />
    </div>
  );
};

const AdminRequestsPage = () => (
  <Suspense
    fallback={
      <div className="w-full">
        <TableSkeleton rows={6} />
      </div>
    }
  >
    <AdminRequestsContent />
  </Suspense>
);

export default AdminRequestsPage;
