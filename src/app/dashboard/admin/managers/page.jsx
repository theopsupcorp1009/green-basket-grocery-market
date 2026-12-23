"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import AccountStatusBadge from "@/components/dashboard/AccountStatusBadge";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import {
  BanIcon,
  ChevronDownIcon,
  SpinnerIcon,
  StoreIcon,
  UsersIcon,
} from "@/components/dashboard/icons";
import { formatCount } from "@/lib/format";
import { isImgBBImage } from "@/lib/upload";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const getInitials = (name) => {
  if (!name) return "M";

  return name
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const AdminManagersPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [managers, setManagers] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Store assignment in progress: keep the chosen store visible until the API answers
  const [updatingManagerId, setUpdatingManagerId] = useState(null);
  const [pendingStoreId, setPendingStoreId] = useState("");
  // Reassigning a store changes what the manager can access, so it asks first
  const [storeToAssign, setStoreToAssign] = useState(null);
  const [assignError, setAssignError] = useState("");

  // Activate / deactivate in progress + the manager waiting for confirmation
  const [togglingId, setTogglingId] = useState(null);
  const [managerToDeactivate, setManagerToDeactivate] = useState(null);
  const [statusError, setStatusError] = useState("");

  // Load all store managers plus the list of stores they can be assigned to
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadManagers = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `${API_URL}/api/admin/managers`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load store managers");
        }

        setManagers(Array.isArray(data?.managers) ? data.managers : []);
        setStores(Array.isArray(data?.stores) ? data.stores : []);

        if (isRetry) {
          toast.success("Store managers refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message ||
              "Could not load the store managers. Please try again.";

        setManagers([]);
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadManagers();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  // Saves the new store; returns { ok, message } and shows the matching toast
  const handleStoreChange = async (manager, nextStoreId) => {
    if (updatingManagerId || togglingId || nextStoreId === manager.storeId) {
      return { ok: false, message: "" };
    }

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setAssignError(message);
      toast.error(message);
      return { ok: false, message };
    }

    setUpdatingManagerId(manager.id);
    setPendingStoreId(nextStoreId);
    setAssignError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/managers/${manager.id}/store`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storeId: nextStoreId }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.manager) {
        const message =
          data?.message || "Could not assign the store. Please try again.";
        setAssignError(message);
        toast.error(message);
        return { ok: false, message };
      }

      const updatedManager = data.manager;

      setManagers((prevManagers) =>
        prevManagers.map((item) =>
          item.id === updatedManager.id ? updatedManager : item
        )
      );
      toast.success(
        data.message ||
          `${updatedManager.name || "Manager"} is now assigned to ${
            updatedManager.storeName
          }.`
      );
      return { ok: true, message: data.message || "" };
    } catch {
      const message = "Could not reach the server. Please try again.";
      setAssignError(message);
      toast.error(message);
      return { ok: false, message };
    } finally {
      setUpdatingManagerId(null);
      setPendingStoreId("");
    }
  };

  const requestStoreChange = (manager, nextStoreId) => {
    if (
      updatingManagerId ||
      togglingId ||
      storeToAssign ||
      nextStoreId === manager.storeId
    ) {
      return;
    }

    if (!userId) {
      toast.error("Your session has expired. Please sign in again.");
      return;
    }

    setAssignError("");
    setStoreToAssign({ manager, nextStoreId });
  };

  const closeStoreDialog = () => {
    if (updatingManagerId) return;
    setStoreToAssign(null);
    setAssignError("");
  };

  const handleConfirmStoreChange = async () => {
    if (!storeToAssign || updatingManagerId) return;

    const { manager, nextStoreId } = storeToAssign;
    const result = await handleStoreChange(manager, nextStoreId);

    if (result.ok) {
      setStoreToAssign(null);
    }
  };

  // Activates or deactivates a manager account through the shared users API
  const handleSetActive = async (manager, nextActive) => {
    if (togglingId || updatingManagerId) return;

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setStatusError(message);
      toast.error(message);
      return;
    }

    setTogglingId(manager.id);
    setStatusError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/users/${manager.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active: nextActive }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.user) {
        const message =
          data?.message ||
          `Could not ${nextActive ? "activate" : "deactivate"} this manager. Please try again.`;
        setStatusError(message);
        toast.error(message);
        return;
      }

      setManagers((prevManagers) =>
        prevManagers.map((item) =>
          item.id === manager.id
            ? { ...item, active: Boolean(data.user.active) }
            : item
        )
      );
      setManagerToDeactivate(null);
      toast.success(
        data.message ||
          `${manager.name || "Manager"} has been ${
            nextActive ? "activated" : "deactivated"
          }.`
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setStatusError(message);
      toast.error(message);
    } finally {
      setTogglingId(null);
    }
  };

  const openDeactivateDialog = (manager) => {
    if (togglingId || updatingManagerId) return;
    setStatusError("");
    setManagerToDeactivate(manager);
  };

  const closeDeactivateDialog = () => {
    if (togglingId) return;
    setManagerToDeactivate(null);
    setStatusError("");
  };

  const hasManagers = managers.length > 0;
  const rowBusy =
    Boolean(togglingId) || Boolean(updatingManagerId) || Boolean(storeToAssign);

  const pendingAssignManager = storeToAssign?.manager;
  const pendingAssignName =
    pendingAssignManager?.name || pendingAssignManager?.email || "this manager";
  const pendingAssignStoreName =
    stores.find((store) => store.storeId === storeToAssign?.nextStoreId)
      ?.storeName || storeToAssign?.nextStoreId;

  return (
    <div className="w-full">
      <PageHeader
        title="Manage Store Managers"
        subtitle="View every store manager, reassign their store, and activate or deactivate their account."
      />

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={4} />}

      {!loading && !sessionPending && !error && !hasManagers && (
        <EmptyState
          icon={<UsersIcon className="h-8 w-8" />}
          title="No store managers yet"
          description="When someone creates an account as a Store Manager, they will appear here so you can assign them to a store and manage their access."
        />
      )}

      {!loading && !sessionPending && !error && hasManagers && (
        <section
          aria-labelledby="store-managers-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2
              id="store-managers-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              Store Managers
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Use the store column to move a manager to another store and the
              action column to block or restore their access.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-sm">
              <caption className="sr-only">
                Store managers with their store, email, account status and
                activate or deactivate action
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Name
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Store
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Email
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {managers.map((manager) => {
                  const isUpdatingStore = updatingManagerId === manager.id;
                  const isToggling = togglingId === manager.id;
                  const isActive = manager.active !== false;
                  const selectValue = isUpdatingStore
                    ? pendingStoreId
                    : storeToAssign?.manager.id === manager.id
                      ? storeToAssign.nextStoreId
                      : manager.storeId;
                  const displayName = manager.name || manager.email || "manager";

                  return (
                    <tr
                      key={manager.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-3">
                          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
                            {manager.image ? (
                              <Image
                                src={manager.image}
                                alt={manager.name || "Store manager"}
                                fill
                                sizes="40px"
                                unoptimized={isImgBBImage(manager.image)}
                                className="object-cover"
                              />
                            ) : (
                              getInitials(manager.name)
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="whitespace-nowrap font-bold text-slate-900">
                              {manager.name || "Unnamed manager"}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {manager.phone || "No phone number"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="relative w-52 max-w-full">
                          <select
                            value={selectValue}
                            onChange={(event) =>
                              requestStoreChange(manager, event.target.value)
                            }
                            disabled={rowBusy}
                            aria-label={`Assigned store for ${
                              manager.name || manager.email || "manager"
                            }`}
                            className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3.5 pr-9 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-300 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                          >
                            {stores.map((store) => (
                              <option
                                key={store.storeId}
                                value={store.storeId}
                                disabled={
                                  store.active === false &&
                                  store.storeId !== manager.storeId
                                }
                              >
                                {store.storeName}
                                {store.active === false ? " (inactive)" : ""}
                              </option>
                            ))}
                          </select>
                          <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        </div>

                        {isUpdatingStore ? (
                          <span className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                            <SpinnerIcon className="h-3 w-3" />
                            Saving...
                          </span>
                        ) : !manager.explicitlyAssigned ? (
                          <span className="mt-1.5 block text-[11px] font-medium text-amber-600">
                            Default store — not assigned yet
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        <span className="break-all">
                          {manager.email || "—"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <AccountStatusBadge active={isActive} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 sm:px-6">
                        {isActive ? (
                          <button
                            type="button"
                            onClick={() => openDeactivateDialog(manager)}
                            disabled={rowBusy}
                            aria-label={`Deactivate ${displayName}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
                          >
                            {isToggling && (
                              <SpinnerIcon className="h-3 w-3" />
                            )}
                            {isToggling ? "Saving..." : "Deactivate"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetActive(manager, true)}
                            disabled={rowBusy}
                            aria-label={`Activate ${displayName}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                          >
                            {isToggling && (
                              <SpinnerIcon className="h-3 w-3" />
                            )}
                            {isToggling ? "Saving..." : "Activate"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] leading-relaxed text-slate-500 sm:px-6">
            Showing {formatCount(managers.length)}{" "}
            {managers.length === 1 ? "store manager" : "store managers"}.
            Deactivating a manager signs them out everywhere and blocks their
            sign-in until you activate the account again. Their store, products
            and orders are kept.
          </p>
        </section>
      )}

      {storeToAssign && (
        <ConfirmDialog
          title={`Reassign ${pendingAssignName} to "${pendingAssignStoreName}"?`}
          description={
            <>
              Their dashboard will switch from{" "}
              <span className="font-bold text-slate-900">
                {pendingAssignManager?.storeName || "their current store"}
              </span>{" "}
              to{" "}
              <span className="font-bold text-slate-900">
                {pendingAssignStoreName}
              </span>
              . They will only see products, orders, and analytics for the newly
              assigned store. You can reassign them again anytime.
            </>
          }
          icon={<StoreIcon className="h-5 w-5" />}
          confirmLabel="Yes, Reassign Store"
          busyLabel="Saving..."
          busy={updatingManagerId === storeToAssign.manager.id}
          error={assignError}
          onConfirm={handleConfirmStoreChange}
          onClose={closeStoreDialog}
        />
      )}

      {managerToDeactivate && (
        <ConfirmDialog
          title={`Deactivate ${
            managerToDeactivate.name ||
            managerToDeactivate.email ||
            "this store manager"
          }?`}
          description={
            <>
              They will be signed out immediately and will not be able to sign
              in again until you activate their account. Their store, products
              and orders stay exactly as they are.
            </>
          }
          icon={<BanIcon className="h-5 w-5" />}
          confirmLabel="Yes, Deactivate"
          busyLabel="Deactivating..."
          busy={togglingId === managerToDeactivate.id}
          error={statusError}
          onConfirm={() => handleSetActive(managerToDeactivate, false)}
          onClose={closeDeactivateDialog}
        />
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default AdminManagersPage;
