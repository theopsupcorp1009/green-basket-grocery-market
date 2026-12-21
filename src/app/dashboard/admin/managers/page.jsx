"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import {
  ChevronDownIcon,
  InfoIcon,
  SpinnerIcon,
  UsersIcon,
} from "@/components/dashboard/icons";
import { formatCount, formatCurrency } from "@/lib/format";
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

  // Load all store managers plus the list of stores they can be assigned to
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadManagers = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/admin/managers?adminId=${encodeURIComponent(
            userId
          )}`,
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

  const handleStoreChange = async (manager, nextStoreId) => {
    if (updatingManagerId || nextStoreId === manager.storeId) return;

    if (!userId) {
      toast.error("Your session has expired. Please sign in again.");
      return;
    }

    setUpdatingManagerId(manager.id);
    setPendingStoreId(nextStoreId);

    try {
      const response = await fetch(
        `${API_URL}/api/admin/managers/${manager.id}/store`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ adminId: userId, storeId: nextStoreId }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.manager) {
        const message =
          data?.message || "Could not assign the store. Please try again.";
        toast.error(message);
        return;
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
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setUpdatingManagerId(null);
      setPendingStoreId("");
    }
  };

  const hasManagers = managers.length > 0;
  const anyUpdating = Boolean(updatingManagerId);

  return (
    <div className="w-full">
      <PageHeader
        title="Store Managers"
        subtitle="See every store manager and choose which store they run."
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
          description="When someone creates an account as a Store Manager, they will appear here so you can assign them to a store."
        />
      )}

      {!loading && !sessionPending && !error && hasManagers && (
        <>
          <p className="mt-6 flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-xs leading-relaxed text-emerald-900 sm:text-sm">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              New team members join as managers by choosing{" "}
              <span className="font-semibold">Store Manager</span> when they
              sign up. Use the{" "}
              <span className="font-semibold">Assigned Store</span> column to
              move a manager to a different store — their products, orders and
              overview follow the new store right away.
            </span>
          </p>

          <section
            aria-labelledby="store-managers-heading"
            className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
          >
            <h2 id="store-managers-heading" className="sr-only">
              Store managers and their assigned stores
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <caption className="sr-only">
                  Store managers with contact details, store activity and
                  assigned store selector
                </caption>
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th scope="col" className="px-5 py-3.5 sm:px-6">
                      Manager
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Phone
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-right">
                      Products
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-right">
                      Orders
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-right">
                      Revenue
                    </th>
                    <th scope="col" className="px-5 py-3.5 sm:px-6">
                      Assigned Store
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {managers.map((manager) => {
                    const isUpdating = updatingManagerId === manager.id;
                    const selectValue = isUpdating
                      ? pendingStoreId
                      : manager.storeId;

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
                              <p className="font-bold text-slate-900">
                                {manager.name || "Unnamed manager"}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {manager.email || "—"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                          {manager.phone || "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-700">
                          {formatCount(manager.productCount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-700">
                          {formatCount(manager.orderCount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-slate-900">
                          {formatCurrency(manager.revenue)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 sm:px-6">
                          <div className="relative w-56 max-w-full">
                            <select
                              value={selectValue}
                              onChange={(event) =>
                                handleStoreChange(manager, event.target.value)
                              }
                              disabled={anyUpdating}
                              aria-label={`Assigned store for ${
                                manager.name || manager.email || "manager"
                              }`}
                              className={`w-full appearance-none rounded-xl border py-2 pl-3.5 pr-9 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 ${
                                isUpdating
                                  ? "cursor-wait border-emerald-300 bg-white text-slate-900 focus:border-emerald-500 focus:ring-emerald-500/20"
                                  : "cursor-pointer border-slate-200 bg-white text-slate-900 hover:border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                              }`}
                            >
                              {stores.map((store) => (
                                <option key={store.storeId} value={store.storeId}>
                                  {store.storeName}
                                </option>
                              ))}
                            </select>
                            <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                          </div>

                          {isUpdating ? (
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
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] text-slate-500 sm:px-6">
              Showing {formatCount(managers.length)}{" "}
              {managers.length === 1 ? "store manager" : "store managers"}.
              Managers only see and edit products and orders for their assigned
              store.
            </p>
          </section>
        </>
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default AdminManagersPage;
