"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import {
  BellIcon,
  CheckCheckIcon,
  SpinnerIcon,
} from "@/components/dashboard/icons";
import {
  STORE_REQUEST_STATUS_META,
  STORE_REQUEST_TYPE_META,
} from "@/components/dashboard/storeRequests";
import { formatDateTime } from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const POLL_INTERVAL_MS = 20000;
const REFRESH_EVENT = "gb:notifications-changed";

const requestNotifications = async () => {
  const response = await apiFetch(`${API_URL}/api/notifications`);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.message || "Failed to load notifications");
  }

  return data;
};

const getNotificationsError = (err) =>
  err instanceof TypeError
    ? "Could not reach the server. Please try again."
    : err?.message || "Could not load notifications.";

// Icon tone follows the notification event: submitted requests use the request
// type colour, outcomes use their decision colour.
const getEventTone = (notification) => {
  if (notification.event === "rejected" || notification.requestType === "delete") {
    return "bg-rose-50 text-rose-600";
  }
  if (notification.event === "accepted") {
    return "bg-emerald-50 text-emerald-600";
  }
  if (notification.event === "reviewing") {
    return "bg-indigo-50 text-indigo-600";
  }
  if (notification.requestType === "update") {
    return "bg-sky-50 text-sky-600";
  }
  return "bg-emerald-50 text-emerald-600";
};

// Bell + dropdown shown to admins and store managers. Notifications come from
// the MongoDB notifications collection: admins are notified when a manager
// sends a store request, managers when an admin reviews theirs.
const NotificationBell = ({ role }) => {
  const router = useRouter();
  const pathname = usePathname();
  const isAdmin = role === "admin";

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);
  const containerRef = useRef(null);
  const requestRef = useRef(0);

  // Manual refresh used by the dropdown (opening it, Try Again, rollback).
  // Mount loading and polling are handled inside the effect below.
  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++requestRef.current;

    try {
      const data = await requestNotifications();

      if (requestId !== requestRef.current) return;

      setNotifications(
        Array.isArray(data?.notifications) ? data.notifications : []
      );
      setUnreadCount(Number(data?.unreadCount) || 0);
      setError("");
    } catch (err) {
      if (requestId !== requestRef.current) return;

      if (!silent) {
        setError(getNotificationsError(err));
      }
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // Initial load, 20 second polling, refetch on tab focus and whenever a page
  // fires the shared refresh event (for example after sending/reviewing a request).
  useEffect(() => {
    let cancelled = false;

    const fetchAndApply = async (silent) => {
      const requestId = ++requestRef.current;

      try {
        const data = await requestNotifications();
        if (cancelled || requestId !== requestRef.current) return;

        setNotifications(
          Array.isArray(data?.notifications) ? data.notifications : []
        );
        setUnreadCount(Number(data?.unreadCount) || 0);
        setError("");
      } catch (err) {
        if (cancelled || requestId !== requestRef.current) return;
        if (!silent) setError(getNotificationsError(err));
      } finally {
        if (!cancelled && requestId === requestRef.current) {
          setLoading(false);
        }
      }
    };

    fetchAndApply(false);

    const intervalId = window.setInterval(() => {
      fetchAndApply(true);
    }, POLL_INTERVAL_MS);

    const handleRefresh = () => fetchAndApply(true);

    window.addEventListener("focus", handleRefresh);
    window.addEventListener(REFRESH_EVENT, handleRefresh);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener(REFRESH_EVENT, handleRefresh);
    };
  }, []);

  // Close the dropdown on outside click or Escape while it is open
  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const toggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) loadNotifications({ silent: true });
      return next;
    });
  };

  const handleNotificationClick = (notification) => {
    const href =
      notification.href ||
      (isAdmin ? "/dashboard/admin/requests" : "/dashboard/manager/my-store");

    if (!notification.read) {
      // Optimistically mark it read, then persist the change
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notification.id ? { ...item, read: true } : item
        )
      );
      setUnreadCount((prev) => Math.max(prev - 1, 0));

      apiFetch(
        `${API_URL}/api/notifications/${encodeURIComponent(notification.id)}/read`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
        }
      )
        .then((response) => response.json().catch(() => ({})))
        .then((data) => {
          if (typeof data?.unreadCount === "number") {
            setUnreadCount(Math.max(data.unreadCount, 0));
          }
        })
        .catch(() => {});
    }

    setOpen(false);

    if (pathname === href) {
      // Already on the target page: reload so the page shows the latest data
      window.location.assign(href);
    } else {
      router.push(href);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;

    setMarkingAll(true);
    const previous = notifications;

    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
    setUnreadCount(0);

    try {
      const response = await apiFetch(`${API_URL}/api/notifications/read-all`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.message || "Could not update notifications.");
      }

      setError("");
    } catch (err) {
      setNotifications(previous);
      setError(
        err instanceof TypeError
          ? "Could not reach the server. Please try again."
          : err?.message || "Could not update notifications."
      );
      loadNotifications({ silent: true });
    } finally {
      setMarkingAll(false);
    }
  };

  const panelId = "dashboard-notifications-panel";
  const footerHref = isAdmin
    ? "/dashboard/admin/requests"
    : "/dashboard/manager/my-store";

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={toggleOpen}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
      >
        <BellIcon className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold leading-none text-white ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Notifications
              </h2>
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                  {unreadCount} new
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0 || markingAll}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {markingAll ? (
                <SpinnerIcon className="h-3 w-3 animate-spin" />
              ) : (
                <CheckCheckIcon className="h-3.5 w-3.5" />
              )}
              Mark all as read
            </button>
          </div>

          <div className="max-h-[22rem] overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500">
                <SpinnerIcon className="h-4 w-4 animate-spin text-emerald-600" />
                Loading notifications...
              </div>
            ) : error && notifications.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-rose-600">{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    loadNotifications({ silent: false });
                  }}
                  className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  Try Again
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                  <BellIcon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No notifications yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {isAdmin
                    ? "New store requests from managers will appear here."
                    : "Updates about your store requests will appear here."}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {notifications.map((notification) => {
                  const statusMeta =
                    STORE_REQUEST_STATUS_META[notification.requestStatus] ||
                    null;
                  const typeMeta =
                    STORE_REQUEST_TYPE_META[notification.requestType] || null;

                  return (
                    <li key={notification.id}>
                      <button
                        type="button"
                        onClick={() => handleNotificationClick(notification)}
                        className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:bg-emerald-50/60 ${
                          notification.read ? "" : "bg-emerald-50/50"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${getEventTone(
                            notification
                          )}`}
                        >
                          <BellIcon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span
                              className={`text-sm leading-snug ${
                                notification.read
                                  ? "font-semibold text-slate-700"
                                  : "font-bold text-slate-900"
                              }`}
                            >
                              {notification.title}
                            </span>
                            {!notification.read && (
                              <span
                                aria-label="Unread"
                                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                              />
                            )}
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                            {notification.message}
                          </span>
                          <span className="mt-2 flex flex-wrap items-center gap-1.5">
                            {typeMeta && (
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${typeMeta.className}`}
                              >
                                {typeMeta.label}
                              </span>
                            )}
                            {statusMeta && (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusMeta.className}`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`}
                                />
                                {statusMeta.label}
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400">
                              {formatDateTime(notification.createdAt)}
                            </span>
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <Link
            href={footerHref}
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
          >
            {isAdmin ? "Open Manage Requests" : "Open My Store"}
          </Link>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
