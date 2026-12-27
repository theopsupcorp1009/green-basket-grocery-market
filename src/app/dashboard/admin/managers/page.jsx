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

// Every store a manager is assigned to, primary store first. Falls back to the
// single store fields for older API responses.
const getManagerStores = (manager) => {
  if (!manager) return [];

  const list = Array.isArray(manager.stores)
    ? manager.stores.filter((store) => store && store.storeId)
    : [];

  if (list.length > 0) return list;

  return manager.storeId
    ? [
        {
          storeId: manager.storeId,
          storeName: manager.storeName || manager.storeId,
          active: true,
          isPrimary: true,
        },
      ]
    : [];
};

const getManagerStoreIds = (manager) =>
  getManagerStores(manager).reduce((ids, store) => {
    if (!ids.includes(store.storeId)) ids.push(store.storeId);
    return ids;
  }, []);

const sameIdOrder = (first, second) =>
  first.length === second.length &&
  first.every((value, index) => value === second[index]);

// Store name for an id, preferring the live store catalog and then the
// manager's own store list before falling back to the raw id.
const storeNameFor = (stores, manager, storeId) => {
  if (!storeId) return "";
  const catalogStore = (stores || []).find((store) => store.storeId === storeId);
  if (catalogStore) return catalogStore.storeName;
  const managerStore = getManagerStores(manager).find(
    (store) => store.storeId === storeId
  );
  return managerStore?.storeName || storeId;
};

const AdminManagersPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [managers, setManagers] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Store picker modal: { manager, selectedIds } (selectedIds order = priority)
  const [storePicker, setStorePicker] = useState(null);
  const [pickerError, setPickerError] = useState("");

  // Store assignment in progress: keep the chosen stores visible until the API answers
  const [updatingManagerId, setUpdatingManagerId] = useState(null);
  const [pendingStoreIds, setPendingStoreIds] = useState([]);
  // Changing a manager's stores changes what they can access, so it asks first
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

  // Close the store picker with Escape unless a save is already running
  useEffect(() => {
    if (!storePicker || updatingManagerId) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setStorePicker(null);
        setPickerError("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [storePicker, updatingManagerId]);

  // Saves the new store list (first id = primary store); returns { ok, message }
  const handleStoreChange = async (manager, nextStoreIds) => {
    const currentStoreIds = getManagerStoreIds(manager);

    if (
      updatingManagerId ||
      togglingId ||
      sameIdOrder(currentStoreIds, nextStoreIds)
    ) {
      return { ok: false, message: "" };
    }

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setAssignError(message);
      toast.error(message);
      return { ok: false, message };
    }

    setUpdatingManagerId(manager.id);
    setPendingStoreIds(nextStoreIds);
    setAssignError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/managers/${manager.id}/store`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storeIds: nextStoreIds }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.manager) {
        const message =
          data?.message || "Could not assign the stores. Please try again.";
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
      setPendingStoreIds([]);
    }
  };

  const openStorePicker = (manager) => {
    if (
      updatingManagerId ||
      togglingId ||
      storeToAssign ||
      storePicker ||
      managerToDeactivate
    ) {
      return;
    }

    if (!userId) {
      toast.error("Your session has expired. Please sign in again.");
      return;
    }

    setPickerError("");
    setStorePicker({
      manager,
      selectedIds: getManagerStoreIds(manager),
    });
  };

  const closeStorePicker = () => {
    if (updatingManagerId) return;
    setStorePicker(null);
    setPickerError("");
  };

  const togglePickerStore = (storeId) => {
    setPickerError("");
    setStorePicker((prev) => {
      if (!prev) return prev;
      const selected = prev.selectedIds.includes(storeId);

      return {
        ...prev,
        selectedIds: selected
          ? prev.selectedIds.filter((id) => id !== storeId)
          : [...prev.selectedIds, storeId],
      };
    });
  };

  // Moves a ticked store to the front of the list, making it the primary store
  const makePickerPrimary = (storeId) => {
    setPickerError("");
    setStorePicker((prev) => {
      if (!prev || !prev.selectedIds.includes(storeId)) return prev;

      return {
        ...prev,
        selectedIds: [
          storeId,
          ...prev.selectedIds.filter((id) => id !== storeId),
        ],
      };
    });
  };

  const submitStorePicker = () => {
    if (!storePicker) return;

    const { manager, selectedIds } = storePicker;

    if (selectedIds.length === 0) {
      setPickerError("Choose at least one store for this manager.");
      return;
    }

    if (sameIdOrder(getManagerStoreIds(manager), selectedIds)) {
      setPickerError("No store changes to save yet.");
      return;
    }

    requestStoreChange(manager, selectedIds);
  };

  // Opens the confirmation dialog for a new store list
  const requestStoreChange = (manager, nextStoreIds) => {
    if (
      updatingManagerId ||
      togglingId ||
      storeToAssign ||
      sameIdOrder(getManagerStoreIds(manager), nextStoreIds)
    ) {
      return;
    }

    if (!userId) {
      toast.error("Your session has expired. Please sign in again.");
      return;
    }

    setAssignError("");
    setPickerError("");
    setStorePicker(null);
    setStoreToAssign({ manager, nextStoreIds });
  };

  const closeStoreDialog = () => {
    if (updatingManagerId) return;
    setStoreToAssign(null);
    setAssignError("");
  };

  const handleConfirmStoreChange = async () => {
    if (!storeToAssign || updatingManagerId) return;

    const { manager, nextStoreIds } = storeToAssign;
    const result = await handleStoreChange(manager, nextStoreIds);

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
    Boolean(togglingId) ||
    Boolean(updatingManagerId) ||
    Boolean(storeToAssign) ||
    Boolean(storePicker);

  // Store picker modal data
  const pickerManager = storePicker?.manager || null;
  const pickerSelectedIds = storePicker?.selectedIds || [];
  const pickerName =
    pickerManager?.name || pickerManager?.email || "this manager";
  const pickerStores = (() => {
    if (!pickerManager) return [];
    const options = [...stores];

    for (const store of getManagerStores(pickerManager)) {
      if (!options.some((item) => item.storeId === store.storeId)) {
        options.push(store);
      }
    }

    return options;
  })();

  // Confirmation dialog data for the pending store assignment
  const pendingAssignManager = storeToAssign?.manager || null;
  const pendingAssignName =
    pendingAssignManager?.name || pendingAssignManager?.email || "this manager";
  const pendingPrevIds = getManagerStoreIds(pendingAssignManager);
  const pendingNextIds = storeToAssign?.nextStoreIds || [];
  const pendingAddedIds = pendingNextIds.filter(
    (id) => !pendingPrevIds.includes(id)
  );
  const pendingRemovedIds = pendingPrevIds.filter(
    (id) => !pendingNextIds.includes(id)
  );
  const pendingPrevPrimaryName = pendingPrevIds[0]
    ? storeNameFor(stores, pendingAssignManager, pendingPrevIds[0])
    : "";
  const pendingNextPrimaryName = pendingNextIds[0]
    ? storeNameFor(stores, pendingAssignManager, pendingNextIds[0])
    : "";
  const pendingPrimaryChanged =
    Boolean(pendingNextIds[0]) && pendingNextIds[0] !== pendingPrevIds[0];
  const joinStoreNames = (ids) =>
    ids.map((id) => storeNameFor(stores, pendingAssignManager, id)).join(", ");

  return (
    <div className="w-full">
      <PageHeader
        title="Manage Store Managers"
        subtitle="View every store manager, choose which stores each one manages, and activate or deactivate their account."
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
              Use the store column to choose which stores a manager can manage
              and switch between, and the action column to block or restore
              their access.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-sm">
              <caption className="sr-only">
                Store managers with their assigned stores, email, account status
                and activate or deactivate action
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Name
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Stores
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
                  const displayName = manager.name || manager.email || "manager";
                  const managerStoreList = getManagerStores(manager);

                  return (
                    <tr
                      key={manager.id}
                      className="align-top transition-colors hover:bg-slate-50/70"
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
                      <td className="px-4 py-3.5">
                        <div className="flex max-w-[280px] flex-wrap items-center gap-1.5">
                          {managerStoreList.map((store, index) => {
                            const isPrimary = index === 0;
                            const inactive = store.active === false;

                            return (
                              <span
                                key={store.storeId}
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                  isPrimary
                                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                                    : "bg-slate-100 text-slate-700"
                                } ${inactive ? "opacity-70" : ""}`}
                              >
                                {store.storeName}
                                {inactive ? " (inactive)" : ""}
                                {isPrimary && (
                                  <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600">
                                    Primary
                                  </span>
                                )}
                              </span>
                            );
                          })}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openStorePicker(manager)}
                            disabled={rowBusy}
                            aria-label={`Edit stores for ${displayName}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                          >
                            <StoreIcon className="h-3 w-3" />
                            Edit stores
                          </button>
                          {isUpdatingStore ? (
                            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                              <SpinnerIcon className="h-3 w-3" />
                              Saving...
                            </span>
                          ) : !manager.explicitlyAssigned ? (
                            <span className="text-[11px] font-medium text-amber-600">
                              Default store — not assigned yet
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 pt-5 text-slate-600">
                        <span className="break-all">
                          {manager.email || "—"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 pt-5">
                        <AccountStatusBadge active={isActive} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 pt-5 sm:px-6">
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
            sign-in until you activate the account again. Their assigned stores,
            products and orders are kept.
          </p>
        </section>
      )}

      {storePicker && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget && !updatingManagerId) {
              closeStorePicker();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="store-picker-title"
            aria-describedby="store-picker-description"
            className="w-full max-w-lg rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <StoreIcon className="h-5 w-5" />
            </span>
            <h2
              id="store-picker-title"
              className="mt-4 text-lg font-extrabold text-slate-900 sm:text-xl"
            >
              Manage stores for {pickerName}
            </h2>
            <p
              id="store-picker-description"
              className="mt-2 text-sm leading-relaxed text-slate-500"
            >
              Tick every store this manager should be able to manage. The first
              ticked store is their{" "}
              <span className="font-semibold text-slate-700">primary store</span>{" "}
              — the one their dashboard opens on first and where new products
              go by default.
            </p>

            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
              {pickerStores.length === 0 ? (
                <p className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-500">
                  No stores exist yet. Add a store from Manage Stores first.
                </p>
              ) : (
                pickerStores.map((store) => {
                  const checked = pickerSelectedIds.includes(store.storeId);
                  const isPrimary =
                    checked && pickerSelectedIds[0] === store.storeId;
                  const inactive = store.active === false;
                  const lockedInactive = inactive && !checked;

                  return (
                    <div
                      key={store.storeId}
                      className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                        checked
                          ? "border-emerald-200 bg-emerald-50/60"
                          : "border-slate-200 bg-white"
                      } ${lockedInactive ? "opacity-60" : ""}`}
                    >
                      <label
                        className={`flex min-w-0 flex-1 items-center gap-3 ${
                          lockedInactive ? "cursor-not-allowed" : "cursor-pointer"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={lockedInactive}
                          onChange={() => togglePickerStore(store.storeId)}
                          aria-label={`Manage ${store.storeName}`}
                          className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-emerald-600 focus:ring-emerald-500 disabled:cursor-not-allowed"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-slate-900">
                            {store.storeName}
                            {inactive ? " (inactive)" : ""}
                          </span>
                          <span className="block truncate text-[11px] text-slate-500">
                            {inactive
                              ? checked
                                ? "Inactive — stays assigned, but can't be made primary or receive products."
                                : "Inactive stores can't be newly assigned."
                              : store.storeId}
                          </span>
                        </span>
                      </label>

                      {isPrimary ? (
                        <span className="shrink-0 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                          Primary
                        </span>
                      ) : checked ? (
                        <button
                          type="button"
                          onClick={() => makePickerPrimary(store.storeId)}
                          disabled={inactive}
                          title={
                            inactive
                              ? "Inactive stores can't be the primary store."
                              : "Make this the manager's primary store"
                          }
                          className="shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                        >
                          Make primary
                        </button>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>

            {pickerSelectedIds.length === 0 && (
              <p className="mt-3 text-xs font-medium text-amber-700">
                Choose at least one store for this manager.
              </p>
            )}

            {pickerError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-700"
              >
                {pickerError}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeStorePicker}
                disabled={Boolean(updatingManagerId)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitStorePicker}
                disabled={pickerSelectedIds.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              >
                Review changes
              </button>
            </div>
          </div>
        </div>
      )}

      {storeToAssign && (
        <ConfirmDialog
          title={`Update stores for ${pendingAssignName}?`}
          description={
            <>
              {pendingAddedIds.length > 0 && (
                <>
                  Adds{" "}
                  <span className="font-bold text-slate-900">
                    {joinStoreNames(pendingAddedIds)}
                  </span>
                  .{" "}
                </>
              )}
              {pendingRemovedIds.length > 0 && (
                <>
                  Removes{" "}
                  <span className="font-bold text-slate-900">
                    {joinStoreNames(pendingRemovedIds)}
                  </span>
                  .{" "}
                </>
              )}
              {pendingPrimaryChanged ? (
                <>
                  Their primary store changes from{" "}
                  <span className="font-bold text-slate-900">
                    {pendingPrevPrimaryName || "their current primary store"}
                  </span>{" "}
                  to{" "}
                  <span className="font-bold text-slate-900">
                    {pendingNextPrimaryName}
                  </span>
                  , and their dashboard opens on it.{" "}
                </>
              ) : (
                <>
                  Their primary store stays{" "}
                  <span className="font-bold text-slate-900">
                    {pendingNextPrimaryName}
                  </span>
                  .{" "}
                </>
              )}
              They will only see products, orders, and analytics for the stores
              assigned to them, and can switch between them in the dashboard
              header. You can change this again anytime.
            </>
          }
          icon={<StoreIcon className="h-5 w-5" />}
          confirmLabel="Yes, Save Stores"
          busyLabel="Saving..."
          busy={updatingManagerId === pendingAssignManager?.id}
          error={assignError}
          onConfirm={handleConfirmStoreChange}
          onClose={closeStoreDialog}
        >
          <ul className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
            {pendingNextIds.map((storeId, index) => (
              <li
                key={storeId}
                className="flex items-center justify-between gap-2"
              >
                <span className="font-semibold text-slate-800">
                  {storeNameFor(stores, pendingAssignManager, storeId)}
                </span>
                {index === 0 && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Primary
                  </span>
                )}
              </li>
            ))}
          </ul>
        </ConfirmDialog>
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
              in again until you activate their account. Their assigned stores,
              products and orders stay exactly as they are.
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
