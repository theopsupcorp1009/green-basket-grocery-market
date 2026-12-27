"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { useManagerStore } from "@/context/ManagerStoreContext";
import { ErrorState, PageHeader } from "@/components/dashboard/States";
import {
  ChevronDownIcon,
  SpinnerIcon,
  UploadIcon,
} from "@/components/dashboard/icons";
import {
  PRODUCT_FIELD_ORDER,
  toFormNumber,
  validateProductForm,
} from "@/lib/productRules";
import {
  IMAGE_ACCEPT,
  MAX_IMAGE_MB,
  isImgBBImage,
  uploadImage,
  validateImageFile,
} from "@/lib/upload";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Same defaults as the Add Product design so the manager only fills in the rest.
// The category starts empty and is set to the first approved category from the API.
const EMPTY_FORM = {
  name: "",
  category: "",
  price: "",
  discountPrice: "",
  unit: "500g",
  stock: "20",
  image: "",
  description: "",
};

const EMPTY_ERRORS = {
  name: "",
  category: "",
  price: "",
  discountPrice: "",
  unit: "",
  stock: "",
  image: "",
  description: "",
};

// Admin helper: first store that can receive new products
const firstActiveStoreId = (stores) => {
  if (!Array.isArray(stores)) return "";
  const active = stores.find((store) => store && store.active !== false);
  return active?.storeId || "";
};

// Admin helper: first store in the list, active or not
const firstStoreId = (stores) => {
  if (!Array.isArray(stores) || stores.length === 0) return "";
  return stores[0]?.storeId || "";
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

const FormSkeleton = () => (
  <div className="mt-6 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="space-y-2">
          <div className="h-3.5 w-24 rounded-full bg-slate-200" />
          <div className="h-11 w-full rounded-xl bg-slate-100" />
        </div>
      ))}
    </div>
    <div className="mt-5 h-40 rounded-2xl bg-slate-100" />
    <div className="mt-5 h-24 rounded-xl bg-slate-100" />
    <div className="mt-6 flex gap-3 border-t border-slate-100 pt-5">
      <div className="h-11 w-36 rounded-xl bg-slate-200" />
      <div className="h-11 w-24 rounded-xl bg-slate-100" />
    </div>
  </div>
);

// Shared Add / Edit Product form for store managers and admins.
// Managers add to the store selected in their store switcher and can pick
// another of their stores right in the form (a product can never be moved to a
// store the manager does not manage). Admins pick any store in the form.
// The product image is uploaded as a real file to imgbb through our API.
// initialStoreId is an optional admin shortcut (?storeId= from Manage Stores).
const ProductForm = ({
  mode = "add",
  productId = "",
  scope = "manager",
  initialStoreId = "",
}) => {
  const router = useRouter();
  const isEdit = mode === "edit";
  const isAdmin = scope === "admin";
  const listHref = isAdmin ? "/dashboard/admin/products" : "/dashboard/manager/my-store";
  const listLabel = isAdmin ? "Back to Products" : "Back to My Store";
  const categoriesHref = isAdmin
    ? "/dashboard/admin/categories"
    : "/dashboard/manager/categories";

  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  // Managers get their store list + selected store from the dashboard header
  // switcher; the provider is only mounted on manager dashboard pages.
  const managerStore = useManagerStore();
  const managerStores = managerStore?.stores || [];
  const selectedManagerStoreId = managerStore?.selectedStoreId || "";
  const storesLoading = isAdmin ? false : managerStore?.loading ?? false;
  // Only an add-mode manager form follows the switcher selection. An edit form
  // opens the product in its own store, wherever the switcher is pointing.
  const managerAddStoreId = !isAdmin && !isEdit ? selectedManagerStoreId : "";

  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState(EMPTY_ERRORS);
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);

  const [storeName, setStoreName] = useState("");
  // The store this product belongs to + every store to choose from (all stores
  // for admins, the manager's assigned stores for managers)
  const [storeId, setStoreId] = useState("");
  const [originalStoreId, setOriginalStoreId] = useState("");
  const [storeError, setStoreError] = useState("");
  const [stores, setStores] = useState([]);
  const loadedOnceRef = useRef(false);
  // Approved categories are loaded from the backend with the product form data
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [missingProduct, setMissingProduct] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Product image upload state
  const [imagePreview, setImagePreview] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const imageInputRef = useRef(null);

  // Load the product context: all stores + products for admins, the selected
  // store's catalog for a manager adding a product, or the product's own store
  // for a manager editing a product.
  useEffect(() => {
    if (sessionPending || !userId) return;
    // Wait for the manager's store list so the add form starts in the store
    // selected in the switcher.
    if (storesLoading) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;
    // Changing the store in the manager's own Store dropdown (add mode) is a
    // background refresh: keep the form on screen instead of flashing a
    // skeleton, since the typed product details must stay visible.
    const isManagerStoreSwitch =
      !isAdmin && !isEdit && loadedOnceRef.current && !isRetry;

    const loadFormContext = async () => {
      if (!isManagerStoreSwitch) {
        setLoading(true);
      }
      setLoadError("");
      setMissingProduct(false);

      try {
        let requestUrl;
        if (isAdmin) {
          requestUrl = `${API_URL}/api/admin/products`;
        } else if (isEdit) {
          requestUrl = `${API_URL}/api/manager/products/${encodeURIComponent(
            productId
          )}`;
        } else {
          requestUrl = managerAddStoreId
            ? `${API_URL}/api/manager/products?storeId=${encodeURIComponent(
                managerAddStoreId
              )}`
            : `${API_URL}/api/manager/products`;
        }

        const response = await apiFetch(requestUrl, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data?.message ||
              (isAdmin
                ? "Failed to load stores and products"
                : "Failed to load store details")
          );
        }

        const nextCategories = Array.isArray(data?.categories)
          ? data.categories
          : [];
        setCategories(nextCategories);

        const responseStores = Array.isArray(data?.stores) ? data.stores : [];

        if (isAdmin) {
          setStores(responseStores);
        } else {
          // Managers only ever see stores assigned to them from the API
          setStores(responseStores);
          setStoreName(data?.store?.storeName || "");
          if (!isEdit) {
            setStoreId(
              data?.store?.storeId || managerAddStoreId || responseStores[0]?.storeId || ""
            );
            setStoreError("");
          }
        }

        if (isEdit) {
          const storeProducts = Array.isArray(data?.products)
            ? data.products
            : [];
          const existing = storeProducts.find(
            (item) => String(item._id) === String(productId)
          );

          if (!existing) {
            setMissingProduct(true);
            return;
          }

          setForm({
            name: existing.name || "",
            category: existing.category || nextCategories[0] || "",
            price: toFormNumber(existing.price),
            discountPrice: toFormNumber(existing.discountPrice),
            unit: existing.unit || "",
            stock: toFormNumber(existing.stock),
            image: existing.image || "",
            description: existing.description || "",
          });
          setFieldErrors(EMPTY_ERRORS);

          if (isAdmin) {
            // Keep the product's current store even when that store is inactive
            const existingStoreId = String(existing.storeId || "").trim();
            const knownStore = responseStores.some(
              (store) => store.storeId === existingStoreId
            );

            const nextStoreId = existingStoreId || firstStoreId(responseStores);
            setStoreId(nextStoreId);
            setOriginalStoreId(nextStoreId);
            if (existingStoreId && !knownStore) {
              setStores((prev) => [
                ...prev,
                {
                  storeId: existingStoreId,
                  storeName: existing.storeName || existingStoreId,
                  active: true,
                },
              ]);
            }
            setStoreError("");
          } else {
            // A manager's edit form always shows the product's own store
            setStoreId(data?.store?.storeId || existing.storeId || "");
          }

          if (isRetry) {
            toast.success("Product details refreshed.");
          }
        } else {
          // New products default to the first approved category in the list
          setForm((prev) => ({
            ...prev,
            category: nextCategories.includes(prev.category)
              ? prev.category
              : nextCategories[0] || "",
          }));
          setFieldErrors((prev) =>
            prev.category ? { ...prev, category: "" } : prev
          );

          if (isAdmin) {
            // New products open in the store chosen from Manage Stores
            // (?storeId=) when it is active, otherwise the first active store.
            const preferredStoreId = String(initialStoreId || "").trim();
            const preferredIsUsable = responseStores.some(
              (store) =>
                store.storeId === preferredStoreId && store.active !== false
            );
            setStoreId(
              preferredIsUsable
                ? preferredStoreId
                : firstActiveStoreId(responseStores)
            );
            setStoreError("");
          }
          if (isRetry) {
            toast.success(
              isAdmin ? "Stores refreshed." : "Store details refreshed."
            );
          }
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message ||
              "Could not load the product form. Please try again.";

        setLoadError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          loadedOnceRef.current = true;
          setLoading(false);
        }
      }
    };

    loadFormContext();

    return () => controller.abort();
    // managerAddStoreId is intentionally a trigger: picking another store in
    // the form reloads its catalog details, and the typed product fields stay
    // in state across that refresh.
  }, [
    userId,
    sessionPending,
    isEdit,
    productId,
    reloadKey,
    isAdmin,
    storesLoading,
    managerAddStoreId,
    initialStoreId,
  ]);

  const updateField = (field) => (event) => {
    const { value } = event.target;

    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
    setSubmitError("");
  };

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];
    // Reset the input so choosing the same file again still triggers onChange
    event.target.value = "";

    if (!file || uploadingImage) return;

    setImageError("");

    const validationError = validateImageFile(file);

    if (validationError) {
      setImageError(validationError);
      toast.error(validationError);
      return;
    }

    // Show the chosen file instantly while it uploads to imgbb
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
    setUploadingImage(true);

    try {
      const uploaded = await uploadImage(file, "product");

      setForm((prev) => ({ ...prev, image: uploaded.url }));
      setFieldErrors((prev) => ({ ...prev, image: "" }));
      setImageError("");
      toast.success("Product image uploaded successfully.");
    } catch (err) {
      const message =
        err?.message || "Image upload failed. Please try again.";
      setImageError(message);
      toast.error(message);
    } finally {
      URL.revokeObjectURL(previewUrl);
      setImagePreview("");
      setUploadingImage(false);
    }
  };

  const handleRemoveImage = () => {
    if (uploadingImage || saving) return;
    if (!form.image && !imagePreview) return;

    setForm((prev) => ({ ...prev, image: "" }));
    setImageError("");
    toast.info("Product image removed. Upload a new one before saving.");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving || uploadingImage) return;

    setSubmitError("");

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setSubmitError(message);
      toast.error(message);
      return;
    }

    // A store is required when adding: admins choose any store, managers add
    // to one of the stores assigned to them.
    const needsStore = isAdmin || (!isAdmin && !isEdit);
    if (needsStore && !storeId) {
      let message;
      if (isAdmin) {
        message =
          stores.length === 0
            ? "Add a store first from Manage Stores, then come back to add a product."
            : "Please choose a store for this product.";
      } else {
        message =
          managerStoreChoices.length === 0
            ? "No store is assigned to your account yet. Ask an admin to assign one."
            : "Please choose which of your stores this product belongs to.";
      }
      setStoreError(message);
      toast.error(message);
      document.getElementById("product-storeId")?.focus();
      return;
    }

    const errors = validateProductForm(form, categories);
    setFieldErrors(errors);

    const firstInvalid = PRODUCT_FIELD_ORDER.find((field) => errors[field]);

    if (firstInvalid) {
      toast.error(errors[firstInvalid]);
      const targetId =
        firstInvalid === "image"
          ? "product-image-upload"
          : `product-${firstInvalid}`;
      document.getElementById(targetId)?.focus();
      return;
    }

    setSaving(true);

    const fields = {
      name: form.name.trim(),
      category: form.category,
      price: form.price.trim(),
      discountPrice: form.discountPrice.trim(),
      unit: form.unit.trim(),
      stock: form.stock.trim(),
      image: form.image.trim(),
      description: form.description.trim(),
    };
    // Admins (add + edit) and managers adding a product send the store.
    // A manager editing a product keeps it in its own store.
    const payload =
      isAdmin || !isEdit ? { storeId, ...fields } : fields;

    try {
      const response = await apiFetch(
        isAdmin
          ? isEdit
            ? `${API_URL}/api/admin/products/${encodeURIComponent(productId)}`
            : `${API_URL}/api/admin/products`
          : isEdit
            ? `${API_URL}/api/products/${encodeURIComponent(productId)}`
            : `${API_URL}/api/products`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.product) {
        const message =
          data?.message ||
          `Could not ${isEdit ? "update" : "add"} the product. Please try again.`;
        setSubmitError(message);
        toast.error(message);
        return;
      }

      toast.success(
        data.message ||
          (isEdit
            ? "Product updated successfully."
            : "Product added successfully.")
      );
      router.push(listHref);
    } catch {
      const message = "Could not reach the server. Please try again.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const heading = isEdit ? "Edit Product" : "Add Product";
  const submitLabel = isEdit ? "Save Changes" : "Add Product";
  const busy = saving || uploadingImage;

  // Edit pages: the product id from the URL is not in the API response for
  // this store. Hand off to the dashboard-scoped 404 page.
  if (missingProduct && !loading && !loadError) {
    notFound();
  }

  // Stay on the skeleton until the session and the store details are ready
  const showSkeleton = (sessionPending || !userId || loading) && !loadError && !missingProduct;
  const showForm = Boolean(userId) && !sessionPending && !loading && !loadError && !missingProduct;
  const previewSrc = imagePreview || form.image;
  const imageMessage = imageError || fieldErrors.image;
  const categoryOptions =
    form.category && !categories.includes(form.category)
      ? [form.category, ...categories]
      : categories;

  // Stores a manager can pick from in the form (their assigned stores only)
  const managerStoreChoices =
    managerStores.length > 0 ? managerStores : stores;
  const showManagerStorePicker =
    !isAdmin && !isEdit && managerStoreChoices.length > 1;
  const showStorePicker = isAdmin || showManagerStorePicker;
  const displayStoreName =
    (storeId && stores.find((store) => store.storeId === storeId)?.storeName) ||
    storeName;

  const handleStorePick = (value) => {
    setStoreId(value);
    setStoreError("");
    setSubmitError("");

    if (!isAdmin) {
      // Keep the selected store in sync with the dashboard header switcher
      const picked = managerStoreChoices.find((store) => store.storeId === value);
      if (picked) setStoreName(picked.storeName);
      managerStore?.setSelectedStore(value);
    }
  };

  return (
    <div className="w-full">
      <PageHeader
        title={heading}
        subtitle={
          isAdmin ? (
            "Choose a store and fill in the product details."
          ) : displayStoreName ? (
            <>
              Store:{" "}
              <span className="font-semibold text-slate-700">
                {displayStoreName}
              </span>
            </>
          ) : (
            "Fill in the details below to update your store catalog."
          )
        }
      />

      {loadError && !loading && (
        <ErrorState
          message={loadError}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {showSkeleton && <FormSkeleton />}

      {showForm && (
          <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            <form onSubmit={handleSubmit} noValidate>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Store: admins pick any store; managers with more than one
                    store can pick which of their stores receives the product */}
                {showStorePicker && (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="product-storeId"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Store
                    </label>
                    <div className="relative">
                      <select
                        id="product-storeId"
                        name="storeId"
                        value={storeId}
                        onChange={(event) => handleStorePick(event.target.value)}
                        aria-invalid={storeError ? "true" : "false"}
                        aria-describedby={
                          storeError
                            ? "product-storeId-error"
                            : "product-storeId-help"
                        }
                        className={`${inputClass(
                          Boolean(storeError)
                        )} cursor-pointer appearance-none pr-10`}
                      >
                        {isAdmin && stores.length === 0 && (
                          <option value="">No stores available</option>
                        )}
                        {!isAdmin && managerStoreChoices.length === 0 && (
                          <option value="">No stores available</option>
                        )}
                        {(isAdmin ? stores : managerStoreChoices).map((store) => {
                          const inactive = store.active === false;
                          // Products already in an inactive store can stay there
                          const canKeep = isEdit && store.storeId === originalStoreId;

                          return (
                            <option
                              key={store.storeId}
                              value={store.storeId}
                              disabled={inactive && !canKeep}
                            >
                              {store.storeName}
                              {inactive ? " (inactive)" : ""}
                            </option>
                          );
                        })}
                      </select>
                      <ChevronDownIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>
                    {storeError ? (
                      <p
                        id="product-storeId-error"
                        className="mt-1.5 text-xs text-rose-600"
                      >
                        {storeError}
                      </p>
                    ) : (
                      <p
                        id="product-storeId-help"
                        className="mt-1.5 text-xs text-slate-500"
                      >
                        {isAdmin
                          ? "Inactive stores can't receive new products. Manage stores from the Manage Stores page."
                          : "Choose which of your stores this product belongs to. You can manage each store separately from the store switcher."}
                      </p>
                    )}
                  </div>
                )}

                {/* Product Name */}
                <div>
                  <label
                    htmlFor="product-name"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Product Name
                  </label>
                  <input
                    id="product-name"
                    name="name"
                    type="text"
                    autoComplete="off"
                    maxLength={100}
                    value={form.name}
                    onChange={updateField("name")}
                    placeholder="e.g. Organic Honeycrisp Apples"
                    aria-invalid={fieldErrors.name ? "true" : "false"}
                    aria-describedby={
                      fieldErrors.name ? "product-name-error" : undefined
                    }
                    className={inputClass(Boolean(fieldErrors.name))}
                  />
                  <FieldError
                    id="product-name-error"
                    message={fieldErrors.name}
                  />
                </div>

                {/* Category */}
                <div>
                  <label
                    htmlFor="product-category"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Category
                  </label>
                  <div className="relative">
                    <select
                      id="product-category"
                      name="category"
                      value={form.category}
                      onChange={updateField("category")}
                      aria-invalid={fieldErrors.category ? "true" : "false"}
                      aria-describedby={
                        fieldErrors.category
                          ? "product-category-error"
                          : undefined
                      }
                      className={`${inputClass(
                        Boolean(fieldErrors.category)
                      )} cursor-pointer appearance-none pr-10 disabled:cursor-not-allowed disabled:bg-slate-50`}
                      disabled={categories.length === 0}
                    >
                      {categories.length === 0 ? (
                        <option value="">No approved categories available</option>
                      ) : (
                        categoryOptions.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))
                      )}
                    </select>
                    <ChevronDownIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                  <FieldError
                    id="product-category-error"
                    message={fieldErrors.category}
                  />
                  {categories.length === 0 && !fieldErrors.category && (
                    <p className="mt-1.5 text-xs text-amber-700">
                      No approved categories yet.{" "}
                      <Link
                        href={categoriesHref}
                        className="font-semibold underline underline-offset-2 hover:text-amber-800"
                      >
                        Request a category
                      </Link>{" "}
                      and wait for admin approval.
                    </p>
                  )}
                </div>

                {/* Regular Price */}
                <div>
                  <label
                    htmlFor="product-price"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Regular Price ($)
                  </label>
                  <input
                    id="product-price"
                    name="price"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={form.price}
                    onChange={updateField("price")}
                    placeholder="0.00"
                    aria-invalid={fieldErrors.price ? "true" : "false"}
                    aria-describedby={
                      fieldErrors.price ? "product-price-error" : undefined
                    }
                    className={inputClass(Boolean(fieldErrors.price))}
                  />
                  <FieldError
                    id="product-price-error"
                    message={fieldErrors.price}
                  />
                </div>

                {/* Discount Price */}
                <div>
                  <label
                    htmlFor="product-discountPrice"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Discount Price ($ optional)
                  </label>
                  <input
                    id="product-discountPrice"
                    name="discountPrice"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={form.discountPrice}
                    onChange={updateField("discountPrice")}
                    placeholder="Optional"
                    aria-invalid={
                      fieldErrors.discountPrice ? "true" : "false"
                    }
                    aria-describedby={
                      fieldErrors.discountPrice
                        ? "product-discountPrice-error"
                        : undefined
                    }
                    className={inputClass(Boolean(fieldErrors.discountPrice))}
                  />
                  <FieldError
                    id="product-discountPrice-error"
                    message={fieldErrors.discountPrice}
                  />
                </div>

                {/* Unit */}
                <div>
                  <label
                    htmlFor="product-unit"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Unit
                  </label>
                  <input
                    id="product-unit"
                    name="unit"
                    type="text"
                    autoComplete="off"
                    maxLength={20}
                    value={form.unit}
                    onChange={updateField("unit")}
                    placeholder="e.g. 500g, 1kg, 12 pcs"
                    aria-invalid={fieldErrors.unit ? "true" : "false"}
                    aria-describedby={
                      fieldErrors.unit ? "product-unit-error" : undefined
                    }
                    className={inputClass(Boolean(fieldErrors.unit))}
                  />
                  <FieldError
                    id="product-unit-error"
                    message={fieldErrors.unit}
                  />
                </div>

                {/* Stock Quantity */}
                <div>
                  <label
                    htmlFor="product-stock"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Stock Quantity
                  </label>
                  <input
                    id="product-stock"
                    name="stock"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={form.stock}
                    onChange={updateField("stock")}
                    placeholder="0"
                    aria-invalid={fieldErrors.stock ? "true" : "false"}
                    aria-describedby={
                      fieldErrors.stock ? "product-stock-error" : undefined
                    }
                    className={inputClass(Boolean(fieldErrors.stock))}
                  />
                  <FieldError
                    id="product-stock-error"
                    message={fieldErrors.stock}
                  />
                </div>

                {/* Product Image (real file upload to imgbb) */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="product-image"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Product Image
                  </label>
                  <input
                    ref={imageInputRef}
                    id="product-image"
                    name="image"
                    type="file"
                    accept={IMAGE_ACCEPT}
                    onChange={handleImageChange}
                    disabled={busy}
                    className="sr-only"
                    aria-describedby={
                      imageMessage ? "product-image-error" : "product-image-help"
                    }
                  />

                  <div
                    className={`flex flex-col gap-4 rounded-2xl border border-dashed p-4 sm:flex-row sm:items-center sm:p-5 ${
                      imageMessage
                        ? "border-rose-300 bg-rose-50/40"
                        : "border-slate-300 bg-slate-50/60"
                    }`}
                  >
                    <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                      {previewSrc ? (
                        <Image
                          src={previewSrc}
                          alt="Product image preview"
                          fill
                          sizes="112px"
                          unoptimized={
                            Boolean(imagePreview) ||
                            isImgBBImage(previewSrc)
                          }
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400">
                          <UploadIcon className="h-6 w-6" />
                          <span className="text-[11px] font-medium">
                            No image yet
                          </span>
                        </span>
                      )}

                      {uploadingImage && (
                        <span className="absolute inset-0 flex items-center justify-center bg-slate-900/45 text-white">
                          <SpinnerIcon className="h-6 w-6" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          id="product-image-upload"
                          onClick={() => imageInputRef.current?.click()}
                          disabled={busy}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 shadow-sm transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                        >
                          {uploadingImage ? (
                            <SpinnerIcon />
                          ) : (
                            <UploadIcon />
                          )}
                          {uploadingImage
                            ? "Uploading..."
                            : previewSrc
                              ? "Change Image"
                              : "Upload Image"}
                        </button>

                        {previewSrc && !uploadingImage && (
                          <button
                            type="button"
                            onClick={handleRemoveImage}
                            disabled={saving}
                            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      {imageMessage ? (
                        <p
                          id="product-image-error"
                          role="alert"
                          className="mt-2 text-xs font-medium text-rose-600"
                        >
                          {imageMessage}
                        </p>
                      ) : (
                        <p
                          id="product-image-help"
                          className="mt-2 text-xs text-slate-500"
                        >
                          Upload a real image file — JPG, PNG, WEBP or GIF, up
                          to {MAX_IMAGE_MB} MB. The picture is stored on imgbb
                          and shown to customers right after saving.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="sm:col-span-2">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="product-description"
                      className="text-sm font-medium text-slate-700"
                    >
                      Description
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {form.description.trim().length}/600
                    </span>
                  </div>
                  <textarea
                    id="product-description"
                    name="description"
                    rows={4}
                    maxLength={600}
                    value={form.description}
                    onChange={updateField("description")}
                    placeholder="Describe the product, freshness, origin or size."
                    aria-invalid={fieldErrors.description ? "true" : "false"}
                    aria-describedby={
                      fieldErrors.description
                        ? "product-description-error"
                        : undefined
                    }
                    className={`${inputClass(
                      Boolean(fieldErrors.description)
                    )} resize-y`}
                  />
                  <FieldError
                    id="product-description-error"
                    message={fieldErrors.description}
                  />
                </div>
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
                >
                  {submitError}
                </p>
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:min-w-36"
                >
                  {saving ? (
                    <>
                      <SpinnerIcon />
                      Saving...
                    </>
                  ) : uploadingImage ? (
                    <>
                      <SpinnerIcon />
                      Uploading image...
                    </>
                  ) : (
                    submitLabel
                  )}
                </button>
                <Link
                  href={listHref}
                  aria-disabled={busy}
                  onClick={(event) => {
                    if (busy) event.preventDefault();
                  }}
                  className={`inline-flex items-center justify-center rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 ${
                    busy ? "pointer-events-none opacity-60" : ""
                  }`}
                >
                  Cancel
                </Link>
              </div>
            </form>
          </section>
        )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default ProductForm;
