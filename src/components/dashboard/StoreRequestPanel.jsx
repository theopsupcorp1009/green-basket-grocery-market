"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import { ErrorState } from "@/components/dashboard/States";
import { StatusPill, TypePill } from "@/components/dashboard/RequestBadges";
import {
  ClockIcon,
  PlusIcon,
  RefreshIcon,
  SpinnerIcon,
  StoreIcon,
  TrashIcon,
} from "@/components/dashboard/icons";
import {
  STORE_DESCRIPTION_MAX_LENGTH,
  STORE_NAME_MAX_LENGTH,
  STORE_REQUEST_STATUS_META,
  describeStoreRequest,
  isOpenStoreRequest,
  sortStoreRequests,
  summarizeStoreRequests,
  validateStoreFields,
} from "@/components/dashboard/storeRequests";
import { formatCount, formatDateTime } from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const FORM_TYPES = [
  { key: "update", label: "Update Store" },
  { key: "add", label: "Add New Store" },
  { key: "delete", label: "Delete Store" },
];

const EMPTY_FORM = { storeName: "", description: "" };
const EMPTY_ERRORS = { storeName: "", description: "" };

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

// Changes the manager is about to request (used inside the confirm dialog)
const describePendingUpdate = (storeInfo, payload) => {
  const details = [];
  const oldName = storeInfo?.storeName || "";
  const newName = payload?.storeName || "";
  const oldDescription = storeInfo?.description || "";
  const newDescription = payload?.description || "";

  if (newName !== oldName) {
    details.push(`Name: "${oldName}" → "${newName}"`);
  }

  if (newDescription !== oldDescription) {
    details.push(
      `Description: ${oldDescription ? `"${oldDescription}"` : "(empty)"} → ${
        newDescription ? `"${newDescription}"` : "(empty)"
      }`
    );
  }

  return details;
};

const LoadingPanel = () => (
  <section className="mt-6 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
    <div className="h-5 w-48 rounded-full bg-slate-200" />
    <div className="mt-2 h-3 w-72 max-w-full rounded-full bg-slate-100" />
    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="h-24 rounded-2xl bg-slate-100" />
      <div className="h-24 rounded-2xl bg-slate-100" />
    </div>
  </section>
);

// Store details + "request a change" form + request history, shown on the
// manager's My Store page. Every action creates a request for the admin.
// storeId is the store currently selected in the manager's store switcher:
// update / delete requests are sent for that store, "add" requests always ask
// for a new store to be added to the manager's stores.
const StoreRequestPanel = ({ storeId = "" }) => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [store, setStore] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Form drafts live per request type so switching tabs never needs an effect:
  // the update form mirrors the live store until the manager types in it.
  const [formType, setFormType] = useState("update");
  const [updateDraft, setUpdateDraft] = useState(null);
  const [addDraft, setAddDraft] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState(EMPTY_ERRORS);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [confirmError, setConfirmError] = useState("");

  // Load the manager's store details and their store request history
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();

    const loadStoreRequests = async () => {
      setLoading(true);
      setError("");

      try {
        const requestsUrl = storeId
          ? `${API_URL}/api/manager/store-requests?storeId=${encodeURIComponent(
              storeId
            )}`
          : `${API_URL}/api/manager/store-requests`;
        const response = await apiFetch(requestsUrl, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load store details");
        }

        setStore(data?.store || null);
        setRequests(
          sortStoreRequests(Array.isArray(data?.requests) ? data.requests : [])
        );
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message ||
              "Could not load your store details. Please try again.";

        setStore(null);
        setRequests([]);
        setError(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadStoreRequests();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey, storeId]);

  const openRequest =
    requests.find((request) => isOpenStoreRequest(request.status)) || null;
  const summary = summarizeStoreRequests(requests);
  const currentStoreName = store?.storeName || "your store";
  const isDeleteForm = formType === "delete";
  const canDelete = Boolean(store?.canRequestDelete);
  const openStatusMeta = openRequest
    ? STORE_REQUEST_STATUS_META[openRequest.status]
    : null;

  // The values shown in the name/description inputs for the current type
  const storeForm =
    formType === "update"
      ? updateDraft ?? {
          storeName: store?.storeName || "",
          description: store?.description || "",
        }
      : formType === "add"
        ? addDraft
        : EMPTY_FORM;

  const handleSelectType = (type) => {
    if (submitting || formType === type) return;
    setFormType(type);
    setFieldErrors(EMPTY_ERRORS);
    setFormError("");
  };

  const updateField = (field) => (event) => {
    const { value } = event.target;

    if (formType === "update") {
      setUpdateDraft((prev) => ({
        ...(prev ?? storeForm),
        [field]: value,
      }));
    } else if (formType === "add") {
      setAddDraft((prev) => ({ ...prev, [field]: value }));
    }

    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
    setFormError("");
  };

  // Step 1: validate locally, then ask for confirmation in the modal
  const handleRequestSubmit = (event) => {
    event.preventDefault();

    if (submitting || confirmTarget) return;

    setFormError("");

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setFormError(message);
      toast.error(message);
      return;
    }

    if (formType === "delete") {
      if (!canDelete) return;
      setConfirmError("");
      setConfirmTarget({ type: "delete", payload: { type: "delete" } });
      return;
    }

    const errors = validateStoreFields(storeForm);
    setFieldErrors(errors);

    const firstInvalid = ["storeName", "description"].find(
      (field) => errors[field]
    );

    if (firstInvalid) {
      toast.error(errors[firstInvalid]);
      if (firstInvalid === "storeName") {
        document.getElementById("store-request-storeName")?.focus();
      }
      return;
    }

    const payload = {
      type: formType,
      storeName: storeForm.storeName.trim().replace(/\s+/g, " "),
      description: storeForm.description.trim(),
    };

    setConfirmError("");
    setConfirmTarget({ type: formType, payload });
  };

  const closeConfirmDialog = () => {
    if (submitting) return;
    setConfirmTarget(null);
    setConfirmError("");
  };

  // Step 2: POST the request to the backend after confirmation
  const handleConfirmSubmit = async () => {
    if (!confirmTarget || !userId || submitting) return;

    setSubmitting(true);
    setConfirmError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/manager/store-requests`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...confirmTarget.payload,
            ...(storeId ? { storeId } : {}),
          }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.request) {
        const message =
          data?.message ||
          "Could not submit the store request. Please try again.";
        setConfirmError(message);
        toast.error(message);
        return;
      }

      const saved = data.request;

      setRequests((prev) =>
        sortStoreRequests([
          saved,
          ...prev.filter((item) => item._id !== saved._id),
        ])
      );
      setConfirmTarget(null);
      setFormError("");

      if (confirmTarget.type === "add") {
        setAddDraft(EMPTY_FORM);
        setFieldErrors(EMPTY_ERRORS);
      } else if (confirmTarget.type === "update") {
        // Back to mirroring the live store until the manager edits again
        setUpdateDraft(null);
      }

      // Let the notification bell pick up the new admin notification
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("gb:notifications-changed"));
      }

      toast.success(
        data.message ||
          "Your store request was sent to the admin for approval."
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setConfirmError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || sessionPending) {
    return <LoadingPanel />;
  }

  if (error) {
    return (
      <ErrorState
        title="Could not load store details"
        message={error}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  const submitButtonLabel = isDeleteForm
    ? "Request Store Deletion"
    : formType === "add"
      ? "Send Add Store Request"
      : "Send Update Request";

  const pendingUpdateDetails =
    confirmTarget?.type === "update"
      ? describePendingUpdate(store, confirmTarget.payload)
      : [];

  return (
    <>
      {/* Current store */}
      <section
        aria-labelledby="store-details-heading"
        className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <StoreIcon className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="store-details-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  {currentStoreName}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    store?.active
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      store?.active ? "bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                  {store?.active ? "Active" : "Inactive"}
                </span>
                {store?.isDefaultStore && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                    Default store
                  </span>
                )}
              </div>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
                {store?.description || "No description has been added yet."}
              </p>
              <p className="mt-2 text-[11px] text-slate-400">
                Store ID: {store?.storeId || "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-center">
              <div className="px-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Products
                </p>
                <p className="mt-0.5 text-lg font-extrabold tabular-nums text-slate-900">
                  {formatCount(store?.productCount)}
                </p>
              </div>
              <span aria-hidden="true" className="h-8 w-px bg-slate-200" />
              <div className="px-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Orders
                </p>
                <p className="mt-0.5 text-lg font-extrabold tabular-nums text-slate-900">
                  {formatCount(store?.orderCount)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setReloadKey((key) => key + 1);
                // The admin may have just accepted an add request; ask the
                // store switcher to pick up any newly approved store.
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new Event("gb:manager-stores-changed"));
                }
              }}
              aria-label="Refresh store details and requests"
              title="Refresh"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              <RefreshIcon />
            </button>
          </div>
        </div>
        <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
          Store changes go through the admin. Send a request below — an admin
          must accept it before your store is added, updated or deleted.
        </p>
      </section>

      {/* Request form / open request notice */}
      <section
        aria-labelledby="store-request-heading"
        className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2
          id="store-request-heading"
          className="text-base font-bold text-slate-900 sm:text-lg"
        >
          Request a Store Change
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          Add a new store, update your store details or request deletion. Every
          request is reviewed by an admin in Manage Requests.
        </p>

        {openRequest ? (
          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-start sm:p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm">
              <ClockIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">
                You already have a store request waiting for admin review
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {describeStoreRequest(openRequest).headline}, submitted{" "}
                {formatDateTime(openRequest.createdAt)}. You can send another
                request once an admin{" "}
                {openRequest.status === "reviewing"
                  ? "finishes reviewing"
                  : "accepts or rejects"}{" "}
                this one.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <TypePill type={openRequest.type} />
                <StatusPill status={openRequest.status} />
                {openStatusMeta && openRequest.status === "reviewing" && (
                  <span className="text-[11px] font-medium text-indigo-700">
                    An admin is reviewing it now.
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div
              role="group"
              aria-label="Choose a request type"
              className="mt-5 flex flex-wrap items-center gap-2"
            >
              {FORM_TYPES.map((option) => {
                const active = formType === option.key;

                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => handleSelectType(option.key)}
                    aria-pressed={active}
                    disabled={submitting}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                      active
                        ? option.key === "delete"
                          ? "bg-rose-600 text-white shadow-sm shadow-rose-600/20 focus-visible:ring-rose-500"
                          : "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 focus-visible:ring-emerald-500"
                        : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-emerald-500"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleRequestSubmit} noValidate className="mt-5">
              {isDeleteForm ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 sm:p-5">
                  <p className="text-sm font-bold text-rose-800">
                    Request deletion of &ldquo;{currentStoreName}&rdquo;
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-rose-700">
                    If the admin accepts, the store is permanently removed and
                    you lose access to it. If it was your only store you fall
                    back to the default store. This action can&apos;t be undone.
                  </p>
                  {canDelete ? (
                    <p className="mt-3 rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs font-medium leading-relaxed text-emerald-700">
                      This store has no products or order history, so it can be
                      deleted once an admin accepts your request.
                    </p>
                  ) : (
                    <p className="mt-3 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-700">
                      {store?.deleteBlockReason ||
                        "This store cannot be deleted right now."}
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="store-request-storeName"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Store Name
                    </label>
                    <input
                      id="store-request-storeName"
                      name="storeName"
                      type="text"
                      autoComplete="off"
                      maxLength={STORE_NAME_MAX_LENGTH}
                      value={storeForm.storeName}
                      onChange={updateField("storeName")}
                      placeholder={
                        formType === "add"
                          ? "e.g. GreenBasket Fresh"
                          : "e.g. Valley Organics"
                      }
                      aria-invalid={fieldErrors.storeName ? "true" : "false"}
                      aria-describedby={
                        fieldErrors.storeName
                          ? "store-request-storeName-error"
                          : undefined
                      }
                      className={inputClass(Boolean(fieldErrors.storeName))}
                    />
                    <FieldError
                      id="store-request-storeName-error"
                      message={fieldErrors.storeName}
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="store-request-description"
                        className="text-sm font-medium text-slate-700"
                      >
                        Description (optional)
                      </label>
                      <span className="text-[11px] text-slate-400">
                        {storeForm.description.trim().length}/
                        {STORE_DESCRIPTION_MAX_LENGTH}
                      </span>
                    </div>
                    <input
                      id="store-request-description"
                      name="description"
                      type="text"
                      autoComplete="off"
                      maxLength={STORE_DESCRIPTION_MAX_LENGTH}
                      value={storeForm.description}
                      onChange={updateField("description")}
                      placeholder="e.g. Fresh local produce delivered daily"
                      aria-invalid={
                        fieldErrors.description ? "true" : "false"
                      }
                      aria-describedby={
                        fieldErrors.description
                          ? "store-request-description-error"
                          : undefined
                      }
                      className={inputClass(
                        Boolean(fieldErrors.description)
                      )}
                    />
                    <FieldError
                      id="store-request-description-error"
                      message={fieldErrors.description}
                    />
                  </div>
                </div>
              )}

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
                  disabled={submitting || (isDeleteForm && !canDelete)}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:min-w-52 ${
                    isDeleteForm
                      ? "bg-rose-600 shadow-rose-600/20 hover:bg-rose-700 focus-visible:ring-rose-500"
                      : "bg-emerald-600 shadow-emerald-600/20 hover:bg-emerald-700 focus-visible:ring-emerald-500"
                  }`}
                >
                  {submitting ? (
                    <>
                      <SpinnerIcon />
                      Sending Request...
                    </>
                  ) : isDeleteForm ? (
                    <>
                      <TrashIcon className="h-4 w-4" />
                      {submitButtonLabel}
                    </>
                  ) : formType === "add" ? (
                    <>
                      <PlusIcon />
                      {submitButtonLabel}
                    </>
                  ) : (
                    submitButtonLabel
                  )}
                </button>
                <p className="text-xs leading-relaxed text-slate-500">
                  {isDeleteForm
                    ? "The admin reviews the request before anything is deleted."
                    : formType === "add"
                      ? "Once accepted, the new store is created and added to the stores you manage."
                      : "Only the fields you change are applied once an admin accepts."}
                </p>
              </div>
            </form>
          </>
        )}
      </section>

      {/* Request history */}
      <section
        aria-labelledby="store-request-history-heading"
        className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
      >
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2
            id="store-request-history-heading"
            className="text-base font-bold text-slate-900 sm:text-lg"
          >
            My Store Requests
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            {requests.length === 0
              ? "Requests you send to the admin will be listed here."
              : `Showing ${formatCount(requests.length)} ${
                  requests.length === 1 ? "request" : "requests"
                }${
                  summary.open > 0
                    ? ` · ${formatCount(summary.open)} waiting for review`
                    : ""
                }.`}
          </p>
        </div>

        {requests.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500 sm:px-6">
            No store requests yet. Use the form above to send your first
            request.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <caption className="sr-only">
                Store requests you sent to the admin with their status and notes
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Request
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Requested Changes
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Submitted
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Reviewed / Notes
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((request) => {
                  const description = describeStoreRequest(request);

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
                      </td>
                      <td className="px-4 py-4">
                        <ul className="max-w-md space-y-1 text-xs leading-relaxed text-slate-600">
                          {description.details.map((line, index) => (
                            <li key={index}>{line}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <StatusPill status={request.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                        {formatDateTime(request.createdAt)}
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        {request.status === "rejected" ? (
                          <>
                            <span className="block max-w-xs text-xs leading-relaxed text-rose-700">
                              {request.rejectionReason ||
                                "Rejected without a reason. You can send an updated request."}
                            </span>
                            {request.reviewedAt && (
                              <span className="mt-1 block text-[11px] text-slate-400">
                                {request.reviewedByName || "Administrator"} ·{" "}
                                {formatDateTime(request.reviewedAt)}
                              </span>
                            )}
                          </>
                        ) : request.status === "accepted" ? (
                          <>
                            <span className="block text-xs leading-relaxed text-emerald-700">
                              {request.type === "add"
                                ? "Store created and added to your stores."
                                : request.type === "update"
                                  ? "Store details updated."
                                  : "Store deleted."}
                            </span>
                            {request.reviewedAt && (
                              <span className="mt-1 block text-[11px] text-slate-400">
                                {request.reviewedByName || "Administrator"} ·{" "}
                                {formatDateTime(request.reviewedAt)}
                              </span>
                            )}
                          </>
                        ) : request.status === "reviewing" ? (
                          <span className="text-xs text-indigo-700">
                            An admin is reviewing this request.
                          </span>
                        ) : (
                          <span className="text-xs text-amber-700">
                            Waiting for an admin to review.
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
      </section>

      {confirmTarget && (
        <ConfirmDialog
          title={
            confirmTarget.type === "add"
              ? `Send request to add "${confirmTarget.payload.storeName}"?`
              : confirmTarget.type === "update"
                ? "Send this store update request?"
                : `Request deletion of "${currentStoreName}"?`
          }
          description={
            confirmTarget.type === "add"
              ? `"${confirmTarget.payload.storeName}" will be sent to the admin for approval. Once accepted, the new store is created and added to the stores you manage — switch to it anytime from the store switcher.`
              : confirmTarget.type === "update"
                ? `Your requested changes to "${currentStoreName}" will be sent to the admin. Nothing changes until an admin accepts the request.`
                : `This asks the admin to permanently delete "${currentStoreName}". If accepted, the store is removed and you lose access to it; if it was your only store you move back to the default store. This action can't be undone.`
          }
          icon={
            confirmTarget.type === "delete" ? (
              <TrashIcon className="h-5 w-5" />
            ) : confirmTarget.type === "add" ? (
              <PlusIcon className="h-5 w-5" />
            ) : (
              <StoreIcon className="h-5 w-5" />
            )
          }
          tone={confirmTarget.type === "delete" ? "danger" : "primary"}
          confirmLabel={
            confirmTarget.type === "add"
              ? "Send Add Request"
              : confirmTarget.type === "update"
                ? "Send Update Request"
                : "Send Delete Request"
          }
          busyLabel="Sending..."
          busy={submitting}
          error={confirmError}
          onConfirm={handleConfirmSubmit}
          onClose={closeConfirmDialog}
        >
          {confirmTarget.type === "update" && (
            <ul className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
              {(pendingUpdateDetails.length > 0
                ? pendingUpdateDetails
                : ["No changes"]
              ).map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          )}
          {confirmTarget.type === "add" &&
            confirmTarget.payload.description && (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
                Description: {confirmTarget.payload.description}
              </p>
            )}
        </ConfirmDialog>
      )}
    </>
  );
};

export default StoreRequestPanel;
