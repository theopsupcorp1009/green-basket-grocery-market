"use client";

import { useEffect } from "react";
import { SpinnerIcon, TrashIcon } from "@/components/dashboard/icons";

// Accessible confirmation dialog used before destructive or irreversible
// actions (delete, deactivate, cancel, sign out, save changes, remove, ...).
// Render it conditionally: {itemToDelete && <ConfirmDialog ... />}
const ConfirmDialog = ({
  title,
  description,
  confirmLabel = "Delete",
  busyLabel = "Deleting...",
  busy = false,
  error = "",
  icon,
  tone = "danger",
  children,
  onConfirm,
  onClose,
}) => {
  const isPrimary = tone === "primary";
  // Close with Escape unless a request is already running
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [busy, onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl"
      >
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
            isPrimary
              ? "bg-emerald-50 text-emerald-600"
              : "bg-rose-50 text-rose-600"
          }`}
        >
          {icon || <TrashIcon className="h-5 w-5" />}
        </span>
        <h2
          id="confirm-dialog-title"
          className="mt-4 text-lg font-extrabold text-slate-900 sm:text-xl"
        >
          {title}
        </h2>
        <p
          id="confirm-dialog-description"
          className="mt-2 text-sm leading-relaxed text-slate-500"
        >
          {description}
        </p>

        {/* Optional extra fields (for example a rejection reason) */}
        {children && <div className="mt-4">{children}</div>}

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-700"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-colors disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
              isPrimary
                ? "bg-emerald-600 shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 disabled:bg-emerald-300 focus-visible:ring-emerald-500"
                : "bg-rose-600 shadow-sm shadow-rose-600/20 hover:bg-rose-700 disabled:bg-rose-300 focus-visible:ring-rose-500"
            }`}
          >
            {busy ? (
              <>
                <SpinnerIcon />
                {busyLabel}
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
