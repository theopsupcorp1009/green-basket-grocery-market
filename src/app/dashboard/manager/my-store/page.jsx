"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { useManagerStore } from "@/context/ManagerStoreContext";
import { useQueryFilter } from "@/lib/useQueryFilter";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import StoreRequestPanel from "@/components/dashboard/StoreRequestPanel";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import {
  PlusIcon,
  StoreIcon,
  TrashIcon,
} from "@/components/dashboard/icons";
import { formatCount, formatCurrency } from "@/lib/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/productRules";
import { isImgBBImage } from "@/lib/upload";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const FALLBACK_IMAGE =
  "https://placehold.co/112x112/ECFDF5/059669?text=Item";

// Stock filter tabs shown above the store products table. The keys match the
// overview cards: ?stock=available / low / out.
const STOCK_FILTERS = [
  { key: "all", label: "All Products" },
  { key: "available", label: "Available" },
  { key: "low", label: "Low Stock" },
  { key: "out", label: "Out of Stock" },
];
const STOCK_KEYS = STOCK_FILTERS.map((filter) => filter.key);

// Same rules as the manager overview API: out = 0 or less, low = 1..threshold,
// available = anything above 0 (so Available includes the low stock products,
// which is why Available + Out of Stock always equals Total Products).
const isOutOfStock = (product) => (Number(product?.stock) || 0) <= 0;

const isLowStock = (product, threshold) => {
  const stock = Number(product?.stock) || 0;
  return stock > 0 && stock <= threshold;
};

const matchesStockFilter = (product, filter, threshold) => {
  if (filter === "available") return !isOutOfStock(product);
  if (filter === "low") return isLowStock(product, threshold);
  if (filter === "out") return isOutOfStock(product);
  return true;
};

const getFinalPrice = (product) => {
  const price = Number(product?.price) || 0;
  const discount = Number(product?.discountPrice);

  if (
    product?.discountPrice !== null &&
    product?.discountPrice !== undefined &&
    Number.isFinite(discount) &&
    discount > 0 &&
    discount < price
  ) {
    return { finalPrice: discount, hasDiscount: true };
  }

  return { finalPrice: price, hasDiscount: false };
};

const MyStoreContent = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;
  const managerStore = useManagerStore();
  const selectedStoreId = managerStore?.selectedStoreId || "";
  const storesLoading = managerStore?.loading ?? false;

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  // Stock filter lives in the URL (?stock=low) so overview cards can link here
  const [stockFilter, setStockFilter] = useQueryFilter("stock", "all", STOCK_KEYS);
  const [lowStockThreshold, setLowStockThreshold] = useState(
    LOW_STOCK_THRESHOLD
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [productToDelete, setProductToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Load only the products that belong to the manager's selected store
  useEffect(() => {
    if (sessionPending || !userId || storesLoading) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;
    const productsUrl = selectedStoreId
      ? `${API_URL}/api/manager/products?storeId=${encodeURIComponent(
          selectedStoreId
        )}`
      : `${API_URL}/api/manager/products`;

    const loadProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(productsUrl, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load store products");
        }

        setStore(data?.store || null);
        setProducts(Array.isArray(data?.products) ? data.products : []);
        setLowStockThreshold(
          Number(data?.lowStockThreshold) || LOW_STOCK_THRESHOLD
        );

        if (isRetry) {
          toast.success("Store products refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message || "Could not load your store products. Please try again.";

        setProducts([]);
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey, selectedStoreId, storesLoading]);

  const storeName = store?.storeName || "";

  const openDeleteDialog = (product) => {
    setDeleteError("");
    setProductToDelete(product);
  };

  const closeDeleteDialog = () => {
    if (deleting) return;
    setProductToDelete(null);
    setDeleteError("");
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete || !userId || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      const response = await apiFetch(
        `${API_URL}/api/products/${productToDelete._id}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          data?.message || "Could not delete this product. Please try again.";
        setDeleteError(message);
        toast.error(message);
        return;
      }

      setProducts((prevProducts) =>
        prevProducts.filter((item) => item._id !== productToDelete._id)
      );
      setProductToDelete(null);
      toast.success(
        data?.message ||
          `"${productToDelete.name}" was deleted from your store.`
      );
    } catch {
      const message = "Could not reach the server. Please try again.";
      setDeleteError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const hasProducts = products.length > 0;

  // Counts always come from the products returned by the API
  const stockCounts = products.reduce(
    (counts, product) => {
      counts.all += 1;
      if (!isOutOfStock(product)) counts.available += 1;
      if (isLowStock(product, lowStockThreshold)) counts.low += 1;
      if (isOutOfStock(product)) counts.out += 1;
      return counts;
    },
    { all: 0, available: 0, low: 0, out: 0 }
  );

  const activeStock =
    STOCK_FILTERS.find((filter) => filter.key === stockFilter) ||
    STOCK_FILTERS[0];

  const filteredProducts = products.filter((product) =>
    matchesStockFilter(product, stockFilter, lowStockThreshold)
  );

  const hasFilteredProducts = filteredProducts.length > 0;
  const productWord = products.length === 1 ? "product" : "products";

  return (
    <div className="w-full">
      <PageHeader
        title={storeName ? `My Store — ${storeName}` : "My Store"}
        subtitle="Manage products belonging exclusively to your store."
      >
        <Link
          href="/dashboard/manager/add-product"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          <PlusIcon />
          Add Product
        </Link>
      </PageHeader>

      {/* Store details + add/update/delete requests sent to the admin. Keyed by
          store so switching stores starts fresh drafts for the new store. */}
      <StoreRequestPanel key={selectedStoreId || "primary"} storeId={selectedStoreId} />

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={6} />}

      {!loading && !sessionPending && !error && !hasProducts && (
        <EmptyState
          icon={<StoreIcon className="h-8 w-8" />}
          title="No products in your store yet"
          description="Add your first product and it will appear here for customers to order."
        >
          <Link
            href="/dashboard/manager/add-product"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            <PlusIcon />
            Add Product
          </Link>
        </EmptyState>
      )}

      {!loading && !sessionPending && !error && hasProducts && (
        <>
          {/* Stock filter pills with live counts */}
          <div
            role="group"
            aria-label="Filter products by stock"
            className="mt-6 flex flex-wrap items-center gap-2"
          >
            {STOCK_FILTERS.map((filter) => {
              const active = activeStock.key === filter.key;

              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setStockFilter(filter.key)}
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
                    {formatCount(stockCounts[filter.key] || 0)}
                  </span>
                </button>
              );
            })}
          </div>

          <section
            aria-labelledby="store-products-heading"
            className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="store-products-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  {stockFilter === "all"
                    ? `Products in ${storeName || "your store"}`
                    : `${activeStock.label} in ${storeName || "your store"}`}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Showing {formatCount(filteredProducts.length)} of{" "}
                  {formatCount(products.length)} {productWord}.
                </p>
              </div>

              {stockFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setStockFilter("all")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:text-sm"
                >
                  View All Products
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <caption className="sr-only">
                Products in {storeName || "your store"} with price, stock and
                actions
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Product
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Price
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Stock
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!hasFilteredProducts && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center sm:px-6"
                    >
                      <p className="text-sm font-semibold text-slate-700">
                        No {activeStock.label.toLowerCase()} products
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        None of the products in {storeName || "your store"}{" "}
                        match this stock filter right now.
                      </p>
                      <button
                        type="button"
                        onClick={() => setStockFilter("all")}
                        className="mt-4 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-emerald-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                      >
                        View All Products
                      </button>
                    </td>
                  </tr>
                )}

                {filteredProducts.map((product) => {
                  const imageSrc = product.image || FALLBACK_IMAGE;
                  const { finalPrice, hasDiscount } = getFinalPrice(product);
                  const stock = Number(product.stock) || 0;
                  const isOutOfStock = stock <= 0;
                  const isLowStock =
                    !isOutOfStock && stock <= lowStockThreshold;
                  const stockTextClass = isOutOfStock
                    ? "text-rose-600"
                    : isLowStock
                      ? "text-amber-600"
                      : "text-slate-900";

                  return (
                    <tr
                      key={product._id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-3.5">
                          <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200/70">
                            <Image
                              src={imageSrc}
                              alt={product.name || "Product image"}
                              fill
                              sizes="56px"
                              unoptimized={isImgBBImage(imageSrc)}
                              className="object-cover"
                            />
                          </span>
                          <span className="min-w-0 font-bold text-slate-900">
                            {product.name}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-500">
                        {product.category || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="block font-bold text-slate-900">
                          {formatCurrency(finalPrice)}
                        </span>
                        {hasDiscount && (
                          <span className="block text-xs text-slate-400 line-through">
                            {formatCurrency(product.price)}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className={`block font-semibold ${stockTextClass}`}>
                          {formatCount(stock)} {product.unit}
                        </span>
                        {isOutOfStock && (
                          <span className="block text-[11px] font-semibold text-rose-600">
                            Out of stock
                          </span>
                        )}
                        {isLowStock && (
                          <span className="block text-[11px] font-semibold text-amber-600">
                            Low stock
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-4">
                          <Link
                            href={`/dashboard/manager/my-store/${product._id}/edit`}
                            aria-label={`Edit ${product.name}`}
                            className="rounded text-sm font-bold text-emerald-600 transition-colors hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => openDeleteDialog(product)}
                            aria-label={`Delete ${product.name}`}
                            className="rounded text-sm font-bold text-rose-500 transition-colors hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
                          >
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

            <p className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] text-slate-500 sm:px-6">
              Showing {formatCount(filteredProducts.length)} of{" "}
              {formatCount(products.length)} {productWord} in{" "}
              {storeName || "your store"}. Products are visible to customers as
              soon as they are added.
            </p>
          </section>
        </>
      )}

      {productToDelete && (
        <ConfirmDialog
          title="Delete this product?"
          description={
            <>
              <span className="font-bold text-slate-900">
                {productToDelete.name}
              </span>{" "}
              will be permanently removed from {storeName || "your store"}.
              Past orders keep their saved item details. This action can&apos;t
              be undone.
            </>
          }
          icon={<TrashIcon className="h-5 w-5" />}
          confirmLabel="Yes, Delete Product"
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

const MyStorePage = () => (
  <Suspense
    fallback={
      <div className="w-full">
        <TableSkeleton rows={6} />
      </div>
    }
  >
    <MyStoreContent />
  </Suspense>
);

export default MyStorePage;
