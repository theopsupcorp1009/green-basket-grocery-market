"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
  PackageIcon,
  PencilIcon,
  PlusIcon,
  SpinnerIcon,
  StoreIcon,
  TrashIcon,
} from "@/components/dashboard/icons";
import { formatCount, formatCurrency } from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const EMPTY_FORM = { storeName: "", description: "" };
const EMPTY_ERRORS = { storeName: "", description: "" };

const sortStores = (list) =>
  [...list].sort((a, b) => a.storeName.localeCompare(b.storeName));

const validateStoreForm = (values) => {
  const errors = { storeName: "", description: "" };
  const storeName = String(values.storeName ?? "").trim();

  if (storeName.length < 2 || storeName.length > 60) {
    errors.storeName = "Store name must be between 2 and 60 characters.";
  }

  if (String(values.description ?? "").trim().length > 200) {
    errors.description = "Description cannot be longer than 200 characters.";
  }

  return errors;
};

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

const AdminStoresPage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Shared create / edit form. formMode is "create", "edit" or null (hidden).
  const [formMode, setFormMode] = useState(null);
  const [editingStoreId, setEditingStoreId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState(EMPTY_ERRORS);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Row actions
  const [togglingStoreId, setTogglingStoreId] = useState(null);
  const [storeToDeactivate, setStoreToDeactivate] = useState(null);
  const [toggleError, setToggleError] = useState("");
  const [storeToDelete, setStoreToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Load every store with its managers, products, orders and revenue
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadStores = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `${API_URL}/api/admin/stores`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load stores");
        }

        setStores(
          sortStores(Array.isArray(data?.stores) ? data.stores : [])
        );

        if (isRetry) {
          toast.success("Stores refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message || "Could not load the stores. Please try again.";

        setStores([]);
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadStores();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  const resetForm = () => {
    setFormMode(null);
    setEditingStoreId(null);
    setForm(EMPTY_FORM);
    setFieldErrors(EMPTY_ERRORS);
    setFormError("");
  };

  const openCreateForm = () => {
    if (saving) return;
    setFormMode("create");
    setEditingStoreId(null);
    setForm(EMPTY_FORM);
    setFieldErrors(EMPTY_ERRORS);
    setFormError("");
  };

  const openEditForm = (store) => {
    if (saving) return;
    setFormMode("edit");
    setEditingStoreId(store.storeId);
    setForm({
      storeName: store.storeName || "",
      description: store.description || "",
    });
    setFieldErrors(EMPTY_ERRORS);
    setFormError("");

    window.requestAnimationFrame(() => {
      document
        .getElementById("store-form-card")
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const updateField = (field) => (event) => {
    const { value } = event.target;

    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setFormError("");

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setFormError(message);
      toast.error(message);
      return;
    }

    const errors = validateStoreForm(form);
    setFieldErrors(errors);

    const firstInvalid = ["storeName", "description"].find(
      (field) => errors[field]
    );

    if (firstInvalid) {
      toast.error(errors[firstInvalid]);
      document.getElementById(`store-${firstInvalid}`)?.focus();
      return;
    }

    const isEditing = formMode === "edit";
    setSaving(true);

    try {
      const response = await apiFetch(
        isEditing
          ? `${API_URL}/api/admin/stores/${encodeURIComponent(editingStoreId)}`
          : `${API_URL}/api/admin/stores`,
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            storeName: form.storeName.trim(),
            description: form.description.trim(),
          }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.store) {
        const message =
          data?.message ||
          `Could not ${isEditing ? "update" : "create"} the store. Please try again.`;
        setFormError(message);
        toast.error(message);
        return;
      }

      const savedStore = data.store;

      setStores((prevStores) =>
        sortStores(
          isEditing
            ? prevStores.map((item) =>
                item.storeId === savedStore.storeId ? savedStore : item
              )
            : [...prevStores, savedStore]
        )
      );
      resetForm();
      toast.success(
        data.message ||
          (isEditing
            ? `Store "${savedStore.storeName}" updated successfully.`
            : `Store "${savedStore.storeName}" created successfully.`)
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // Flips a store between active and inactive. Inactive stores are hidden from the storefront.
  const handleToggleActive = async (store) => {
    if (togglingStoreId || deleting || saving) return;

    if (!userId) {
      toast.error("Your session has expired. Please sign in again.");
      return;
    }

    setTogglingStoreId(store.storeId);
    setToggleError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/stores/${encodeURIComponent(store.storeId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active: !store.active }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.store) {
        const message =
          data?.message ||
          `Could not update store ${store.storeName}. Please try again.`;
        setToggleError(message);
        toast.error(message);
        return;
      }

      const updatedStore = data.store;

      setStores((prevStores) =>
        sortStores(
          prevStores.map((item) =>
            item.storeId === updatedStore.storeId ? updatedStore : item
          )
        )
      );
      setStoreToDeactivate(null);
      toast.success(
        data.message ||
          `Store "${updatedStore.storeName}" is now ${
            updatedStore.active ? "active" : "inactive"
          }.`
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setToggleError(message);
      toast.error(message);
    } finally {
      setTogglingStoreId(null);
    }
  };

  const openDeactivateDialog = (store) => {
    if (togglingStoreId || deleting || saving) return;
    setToggleError("");
    setStoreToDeactivate(store);
  };

  const closeDeactivateDialog = () => {
    if (togglingStoreId) return;
    setStoreToDeactivate(null);
    setToggleError("");
  };

  const openDeleteDialog = (store) => {
    if (togglingStoreId || deleting || saving) return;
    setDeleteError("");
    setStoreToDelete(store);
  };

  const closeDeleteDialog = () => {
    if (deleting) return;
    setStoreToDelete(null);
    setDeleteError("");
  };

  const handleConfirmDelete = async () => {
    if (!storeToDelete || !userId || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/admin/stores/${encodeURIComponent(storeToDelete.storeId)}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          data?.message || "Could not delete this store. Please try again.";
        setDeleteError(message);
        toast.error(message);
        return;
      }

      setStores((prevStores) =>
        prevStores.filter((item) => item.storeId !== storeToDelete.storeId)
      );
      setStoreToDelete(null);
      toast.success(
        data?.message ||
          `Store "${storeToDelete.storeName}" deleted successfully.`
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setDeleteError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const hasStores = stores.length > 0;
  const rowBusy = Boolean(togglingStoreId) || deleting || saving;
  const formOpen = formMode !== null;
  const isEditing = formMode === "edit";

  return (
    <div className="w-full">
      <PageHeader
        title="Manage Stores"
        subtitle="Add new stores, open each store's products to manage them individually, control which ones are live, and remove empty stores."
      >
        <button
          type="button"
          onClick={() =>
            formMode === "create" ? resetForm() : openCreateForm()
          }
          disabled={saving}
          aria-expanded={formMode === "create"}
          aria-controls="store-form-card"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          {formMode !== "create" && <PlusIcon />}
          {formMode === "create" ? "Close Form" : "Add Store"}
        </button>
      </PageHeader>

      {/* Create / Edit Store Form */}
      {formOpen && (
        <section
          id="store-form-card"
          aria-labelledby="store-form-heading"
          className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
        >
          <h2
            id="store-form-heading"
            className="text-base font-bold text-slate-900 sm:text-lg"
          >
            {isEditing ? "Edit Store" : "Add Store"}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            {isEditing
              ? "Renaming a store also updates the store name on its products and manager accounts."
              : "New stores start active and can receive products right away from Manage Products."}
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="store-storeName"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Store Name
                </label>
                <input
                  id="store-storeName"
                  name="storeName"
                  type="text"
                  autoComplete="off"
                  maxLength={60}
                  value={form.storeName}
                  onChange={updateField("storeName")}
                  placeholder="e.g. GreenBasket Fresh"
                  aria-invalid={fieldErrors.storeName ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.storeName ? "store-storeName-error" : undefined
                  }
                  className={inputClass(Boolean(fieldErrors.storeName))}
                />
                <FieldError
                  id="store-storeName-error"
                  message={fieldErrors.storeName}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="store-description"
                    className="text-sm font-medium text-slate-700"
                  >
                    Description (optional)
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {form.description.trim().length}/200
                  </span>
                </div>
                <input
                  id="store-description"
                  name="description"
                  type="text"
                  autoComplete="off"
                  maxLength={200}
                  value={form.description}
                  onChange={updateField("description")}
                  placeholder="e.g. Fresh local produce delivered daily"
                  aria-invalid={fieldErrors.description ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.description
                      ? "store-description-error"
                      : undefined
                  }
                  className={inputClass(Boolean(fieldErrors.description))}
                />
                <FieldError
                  id="store-description-error"
                  message={fieldErrors.description}
                />
              </div>
            </div>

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
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:min-w-40"
              >
                {saving ? (
                  <>
                    <SpinnerIcon />
                    Saving...
                  </>
                ) : isEditing ? (
                  "Save Changes"
                ) : (
                  "Create Store"
                )}
              </button>
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="inline-flex items-center justify-center rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={4} />}

      {!loading && !sessionPending && !error && !hasStores && (
        <EmptyState
          icon={<StoreIcon className="h-8 w-8" />}
          title="No stores yet"
          description="Add your first store and start assigning products and store managers to it."
        >
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            <PlusIcon />
            Add Store
          </button>
        </EmptyState>
      )}

      {!loading && !sessionPending && !error && hasStores && (
        <section
          aria-labelledby="stores-table-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <h2 id="stores-table-heading" className="sr-only">
            All stores
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] text-left text-sm">
              <caption className="sr-only">
                Stores with their managers, products, orders, revenue, status
                and actions
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Store
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    Managers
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
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stores.map((store) => {
                  const isToggling = togglingStoreId === store.storeId;
                  const isActive = store.active !== false;

                  return (
                    <tr
                      key={store.storeId}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                            <StoreIcon className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="whitespace-nowrap font-bold text-slate-900">
                              {store.storeName}
                            </p>
                            <p className="mt-0.5 max-w-[260px] truncate text-xs text-slate-500">
                              {store.description || store.storeId}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-700">
                        {formatCount(store.managerCount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-700">
                        {formatCount(store.productCount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-700">
                        {formatCount(store.orderCount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-slate-900">
                        {formatCurrency(store.revenue)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            isActive
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/dashboard/admin/products?storeId=${encodeURIComponent(
                              store.storeId
                            )}`}
                            aria-label={`View products in ${store.storeName}`}
                            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                          >
                            <PackageIcon className="h-3 w-3" />
                            Products
                          </Link>
                          <Link
                            href={`/dashboard/admin/products/add?storeId=${encodeURIComponent(
                              store.storeId
                            )}`}
                            aria-label={`Add product to ${store.storeName}`}
                            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                          >
                            <PlusIcon className="h-3 w-3" />
                            Add Product
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditForm(store)}
                            disabled={rowBusy}
                            aria-label={`Edit store ${store.storeName}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                          >
                            <PencilIcon className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              isActive
                                ? openDeactivateDialog(store)
                                : handleToggleActive(store)
                            }
                            disabled={rowBusy}
                            aria-label={`${
                              isActive ? "Deactivate" : "Activate"
                            } store ${store.storeName}`}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                              isActive
                                ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 focus-visible:ring-amber-400"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 focus-visible:ring-emerald-500"
                            }`}
                          >
                            {isToggling && (
                              <SpinnerIcon className="h-3 w-3" />
                            )}
                            {isToggling
                              ? "Saving..."
                              : isActive
                                ? "Deactivate"
                                : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteDialog(store)}
                            disabled={rowBusy}
                            aria-label={`Delete store ${store.storeName}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
                          >
                            <TrashIcon className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] leading-relaxed text-slate-500 sm:px-6">
            Showing {formatCount(stores.length)}{" "}
            {stores.length === 1 ? "store" : "stores"}. Deactivating a store
            hides its products from the storefront and blocks new orders for
            them — managers, products and past orders are kept. A store can only
            be deleted when no managers, products or orders belong to it.
          </p>
        </section>
      )}

      {storeToDeactivate && (
        <ConfirmDialog
          title={`Deactivate store "${storeToDeactivate.storeName}"?`}
          description="Its products will be hidden from the storefront and customers won't be able to place new orders for them. Managers, products, and past orders are kept, and you can reactivate the store anytime."
          icon={<StoreIcon className="h-5 w-5" />}
          confirmLabel="Yes, Deactivate Store"
          busyLabel="Deactivating..."
          busy={togglingStoreId === storeToDeactivate.storeId}
          error={toggleError}
          onConfirm={() => handleToggleActive(storeToDeactivate)}
          onClose={closeDeactivateDialog}
        />
      )}

      {storeToDelete && (
        <ConfirmDialog
          title={`Delete store "${storeToDelete.storeName}"?`}
          description={
            <>
              This permanently removes the store. Stores that still have store
              managers, products or order history can&apos;t be deleted — if the
              store is only empty for now, you can deactivate it instead. This
              action can&apos;t be undone.
            </>
          }
          icon={<TrashIcon className="h-5 w-5" />}
          confirmLabel="Yes, Delete Store"
          busyLabel="Deleting..."
          busy={deleting}
          error={deleteError}
          onConfirm={handleConfirmDelete}
          onClose={closeDeleteDialog}
        />
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default AdminStoresPage;
