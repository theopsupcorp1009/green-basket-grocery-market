"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { useQueryFilter } from "@/lib/useQueryFilter";
import AccountStatusBadge from "@/components/dashboard/AccountStatusBadge";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import { BanIcon, SpinnerIcon, UsersIcon } from "@/components/dashboard/icons";
import { formatCount, formatOrderDate } from "@/lib/format";
import { isImgBBImage } from "@/lib/upload";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Filter tabs shown above the table. Each one maps to a role value from the API.
const ROLE_FILTERS = [
  { key: "all", label: "All Users", role: "" },
  { key: "customer", label: "Customers", role: "customer" },
  { key: "manager", label: "Store Managers", role: "manager" },
  { key: "admin", label: "Admins", role: "admin" },
];

const ROLE_KEYS = ROLE_FILTERS.map((filter) => filter.key);

const ROLE_BADGES = {
  admin: { label: "Admin", className: "bg-indigo-100 text-indigo-700" },
  manager: { label: "Store Manager", className: "bg-sky-100 text-sky-700" },
  customer: { label: "Customer", className: "bg-slate-100 text-slate-600" },
};

const ROLE_AVATARS = {
  admin: "bg-indigo-100 text-indigo-700",
  manager: "bg-sky-100 text-sky-700",
  customer: "bg-emerald-100 text-emerald-700",
};

const getInitials = (name) => {
  if (!name) return "U";

  return name
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const AdminUsersContent = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [users, setUsers] = useState([]);
  // Role filter lives in the URL (?role=customer) so overview cards can link here
  const [roleFilter, setRoleFilter] = useQueryFilter("role", "all", ROLE_KEYS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Activate / deactivate in progress + the user waiting for confirmation
  const [togglingId, setTogglingId] = useState(null);
  const [userToDeactivate, setUserToDeactivate] = useState(null);
  const [statusError, setStatusError] = useState("");

  // Load every account (customers, store managers and admins)
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadUsers = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `${API_URL}/api/admin/users`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load users");
        }

        setUsers(Array.isArray(data?.users) ? data.users : []);

        if (isRetry) {
          toast.success("Users refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message || "Could not load the users. Please try again.";

        setUsers([]);
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadUsers();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  // Counts always come from the users returned by the API so they stay in sync
  const counts = users.reduce(
    (accumulator, user) => {
      accumulator.all += 1;
      accumulator[user.role] = (accumulator[user.role] || 0) + 1;
      if (!user.active) accumulator.deactivated += 1;
      return accumulator;
    },
    { all: 0, customer: 0, manager: 0, admin: 0, deactivated: 0 }
  );

  const activeFilter =
    ROLE_FILTERS.find((filter) => filter.key === roleFilter) || ROLE_FILTERS[0];

  const filteredUsers = activeFilter.role
    ? users.filter((user) => user.role === activeFilter.role)
    : users;

  // Activates or deactivates an account. Deactivated users are signed out by the API.
  const handleSetActive = async (user, nextActive) => {
    if (togglingId) return;

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setStatusError(message);
      toast.error(message);
      return;
    }

    setTogglingId(user.id);
    setStatusError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/users/${user.id}/status`,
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
          `Could not ${nextActive ? "activate" : "deactivate"} this user. Please try again.`;
        setStatusError(message);
        toast.error(message);
        return;
      }

      setUsers((prevUsers) =>
        prevUsers.map((item) =>
          item.id === user.id
            ? { ...item, active: Boolean(data.user.active) }
            : item
        )
      );
      setUserToDeactivate(null);
      toast.success(
        data.message ||
          `${user.name || user.email || "User"} has been ${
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

  const openDeactivateDialog = (user) => {
    if (togglingId) return;
    setStatusError("");
    setUserToDeactivate(user);
  };

  const closeDeactivateDialog = () => {
    if (togglingId) return;
    setUserToDeactivate(null);
    setStatusError("");
  };

  const hasUsers = users.length > 0;
  const rowBusy = Boolean(togglingId);

  return (
    <div className="w-full">
      <PageHeader
        title="Manage Users"
        subtitle="See every customer, store manager and admin, and control who can access the platform."
      />

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={5} />}

      {!loading && !sessionPending && !error && !hasUsers && (
        <EmptyState
          icon={<UsersIcon className="h-8 w-8" />}
          title="No users yet"
          description="Every customer, store manager and admin account will appear here as soon as it is created."
        />
      )}

      {!loading && !sessionPending && !error && hasUsers && (
        <>
          {/* Role filter tabs with live counts */}
          <div
            role="group"
            aria-label="Filter users by role"
            className="mt-6 flex flex-wrap items-center gap-2"
          >
            {ROLE_FILTERS.map((filter) => {
              const active = activeFilter.key === filter.key;
              const count = counts[filter.key] || 0;

              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setRoleFilter(filter.key)}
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
                    {formatCount(count)}
                  </span>
                </button>
              );
            })}
          </div>

          <section
            aria-labelledby="users-table-heading"
            className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="users-table-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  {activeFilter.label}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Showing {formatCount(filteredUsers.length)} of{" "}
                  {formatCount(users.length)}{" "}
                  {users.length === 1 ? "account" : "accounts"}
                  {counts.deactivated > 0
                    ? ` · ${formatCount(counts.deactivated)} deactivated`
                    : ""}
                  .
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-left text-sm">
                <caption className="sr-only">
                  All users with their role, store, join date, account status
                  and activate or deactivate action
                </caption>
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th scope="col" className="px-5 py-3.5 sm:px-6">
                      Name
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Email
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Role
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Store
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Joined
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
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-10 text-center text-sm text-slate-500 sm:px-6"
                      >
                        No {activeFilter.label.toLowerCase()} found.
                      </td>
                    </tr>
                  )}

                  {filteredUsers.map((user) => {
                    const isToggling = togglingId === user.id;
                    const isSelf = user.id === userId;
                    const badge = ROLE_BADGES[user.role] || ROLE_BADGES.customer;
                    const displayName = user.name || user.email || "user";

                    return (
                      <tr
                        key={user.id}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-3.5 sm:px-6">
                          <div className="flex items-center gap-3">
                            <span
                              className={`relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold ${
                                ROLE_AVATARS[user.role] || ROLE_AVATARS.customer
                              }`}
                            >
                              {user.image ? (
                                <Image
                                  src={user.image}
                                  alt={user.name || "User"}
                                  fill
                                  sizes="40px"
                                  unoptimized={isImgBBImage(user.image)}
                                  className="object-cover"
                                />
                              ) : (
                                getInitials(user.name)
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="flex items-center gap-2 whitespace-nowrap font-bold text-slate-900">
                                {user.name || "Unnamed user"}
                                {isSelf && (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-100">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {user.phone || "No phone number"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          <span className="break-all">{user.email || "—"}</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span
                            className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {user.role === "manager" &&
                          (user.storeNames?.length > 0 || user.storeName) ? (
                            <span className="flex max-w-[220px] flex-wrap gap-1">
                              {(user.storeNames?.length > 0
                                ? user.storeNames
                                : [user.storeName]
                              ).map((name, index) => (
                                <span
                                  key={`${name}-${index}`}
                                  title={
                                    index === 0 && user.storeNames?.length > 1
                                      ? "Primary store"
                                      : undefined
                                  }
                                  className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    index === 0
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {name}
                                </span>
                              ))}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-slate-500">
                          {formatOrderDate(user.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <AccountStatusBadge active={user.active} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 sm:px-6">
                          {isSelf ? (
                            <span className="text-xs font-medium text-slate-400">
                              Current account
                            </span>
                          ) : user.active ? (
                            <button
                              type="button"
                              onClick={() => openDeactivateDialog(user)}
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
                              onClick={() => handleSetActive(user, true)}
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
              Deactivating an account signs the user out everywhere, blocks
              their sign-in and rejects their API requests until you activate
              the account again. Deactivated store managers can not manage their
              store, and deactivated customers can not place new orders. Your
              own admin account can not be deactivated here.
            </p>
          </section>
        </>
      )}

      {userToDeactivate && (
        <ConfirmDialog
          title={`Deactivate ${
            userToDeactivate.name || userToDeactivate.email || "this user"
          }?`}
          description={
            <>
              They will be signed out immediately and will not be able to sign
              in or use their account until you activate it again. Their orders
              and data stay exactly as they are.
            </>
          }
          icon={<BanIcon className="h-5 w-5" />}
          confirmLabel="Yes, Deactivate"
          busyLabel="Deactivating..."
          busy={togglingId === userToDeactivate.id}
          error={statusError}
          onConfirm={() => handleSetActive(userToDeactivate, false)}
          onClose={closeDeactivateDialog}
        />
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

const AdminUsersPage = () => (
  <Suspense
    fallback={
      <div className="w-full">
        <TableSkeleton rows={5} />
      </div>
    }
  >
    <AdminUsersContent />
  </Suspense>
);

export default AdminUsersPage;
