"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { useQueryFilter } from "@/lib/useQueryFilter";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TableSkeleton,
} from "@/components/dashboard/States";
import {
  ChevronDownIcon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/dashboard/icons";
import { formatCount, formatCurrency } from "@/lib/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/productRules";
import { isImgBBImage } from "@/lib/upload";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const FALLBACK_IMAGE =
  "https://placehold.co/112x112/ECFDF5/059669?text=Item";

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

const AdminProductsContent = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [lowStockThreshold, setLowStockThreshold] = useState(
    LOW_STOCK_THRESHOLD
  );
  // ?storeId=... preselects a store, so "Products" links on Manage Stores open
  // the list already filtered to that store. "all" keeps the URL clean.
  const [storeFilter, setStoreFilter] = useQueryFilter("storeId", "all", null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [productToDelete, setProductToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Load every product on the platform plus the stores they belong to
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(
          `${API_URL}/api/admin/products`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load products");
        }

        setProducts(Array.isArray(data?.products) ? data.products : []);
        setStores(Array.isArray(data?.stores) ? data.stores : []);
        setLowStockThreshold(
          Number(data?.lowStockThreshold) || LOW_STOCK_THRESHOLD
        );

        if (isRetry) {
          toast.success("Products refreshed.");
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        const message =
          err instanceof TypeError
            ? "Could not reach the server. Please try again."
            : err?.message ||
              "Could not load the products. Please try again.";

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
  }, [userId, sessionPending, reloadKey]);

  // Counts always come from the products returned by the API
  const countByStore = products.reduce((counts, product) => {
    const key = product.storeId || "";
    counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {});

  // If the selected store no longer exists (for example after a refresh), fall
  // back to showing every product instead of an empty table.
  const activeFilter = stores.some((store) => store.storeId === storeFilter)
    ? storeFilter
    : "all";

  const filteredProducts =
    activeFilter === "all"
      ? products
      : products.filter((product) => product.storeId === activeFilter);

  // A product can also belong to a store that is not in the store list yet
  const storeOptions = [...stores];
  for (const product of products) {
    const storeId = product.storeId || "";
    if (storeId && !storeOptions.some((store) => store.storeId === storeId)) {
      storeOptions.push({
        storeId,
        storeName: product.storeName || storeId,
        active: true,
      });
    }
  }

  const selectedStore =
    activeFilter === "all"
      ? null
      : stores.find((store) => store.storeId === activeFilter) || null;
  const filterLabel = selectedStore ? selectedStore.storeName : "All Stores";

  const openDeleteDialog = (product) => {
    if (deleting) return;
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
        `${API_URL}/api/admin/products/${encodeURIComponent(
          productToDelete._id
        )}`,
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
        data?.message || `"${productToDelete.name}" was deleted successfully.`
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
  // "Add Product" keeps the store filter, so a store picked on Manage Stores
  // is preselected in the add form as well.
  const addProductHref =
    activeFilter !== "all"
      ? `/dashboard/admin/products/add?storeId=${encodeURIComponent(
          activeFilter
        )}`
      : "/dashboard/admin/products/add";

  return (
    <div className="w-full">
      <PageHeader
        title="Manage Products"
        subtitle="View every product across all stores, move products between stores, and add or remove items."
      >
        <div className="relative">
          <select
            value={activeFilter}
            onChange={(event) => setStoreFilter(event.target.value)}
            aria-label="Filter products by store"
            className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm font-semibold text-slate-900 shadow-sm transition-colors hover:border-slate-300 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:w-56"
          >
            <option value="all">All Stores ({formatCount(products.length)})</option>
            {storeOptions.map((store) => (
              <option key={store.storeId} value={store.storeId}>
                {store.storeName} ({formatCount(countByStore[store.storeId] || 0)})
                {store.active === false ? " — Inactive" : ""}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>

        <Link
          href={addProductHref}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          <PlusIcon />
          Add Product
        </Link>
      </PageHeader>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {(loading || sessionPending) && !error && <TableSkeleton rows={6} />}

      {!loading && !sessionPending && !error && !hasProducts && (
        <EmptyState
          icon={<PackageIcon className="h-8 w-8" />}
          title="No products yet"
          description="Add the first product to any of your stores and it will appear here and on the storefront right away."
        >
          <Link
            href={addProductHref}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            <PlusIcon />
            Add Product
          </Link>
        </EmptyState>
      )}

      {!loading && !sessionPending && !error && hasProducts && (
        <section
          aria-labelledby="admin-products-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2
                id="admin-products-heading"
                className="text-base font-bold text-slate-900 sm:text-lg"
              >
                {filterLabel}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Showing {formatCount(filteredProducts.length)} of{" "}
                {formatCount(products.length)}{" "}
                {products.length === 1 ? "product" : "products"}.
              </p>
            </div>
            {activeFilter !== "all" && (
              <button
                type="button"
                onClick={() => setStoreFilter("all")}
                className="rounded-lg px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              >
                Clear filter
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <caption className="sr-only">
                All products with their store, category, price, stock and
                actions
              </caption>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Product
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Store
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
                {filteredProducts.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-sm text-slate-500 sm:px-6"
                    >
                      This store has no products yet. Use Add Product to create
                      the first one.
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
                  const productStore = storeOptions.find(
                    (store) => store.storeId === product.storeId
                  );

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
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900">
                              {product.name}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {product.unit || "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="block whitespace-nowrap font-semibold text-slate-700">
                          {product.storeName || "—"}
                        </span>
                        {productStore?.active === false && (
                          <span className="mt-0.5 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                            Store inactive
                          </span>
                        )}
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
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/dashboard/admin/products/${product._id}/edit`}
                            aria-label={`Edit ${product.name}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                          >
                            <PencilIcon className="h-3 w-3" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => openDeleteDialog(product)}
                            disabled={deleting}
                            aria-label={`Delete ${product.name}`}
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
            Showing {formatCount(filteredProducts.length)} of{" "}
            {formatCount(products.length)}{" "}
            {products.length === 1 ? "product" : "products"}. Products in an
            inactive store are hidden from customers until the store is
            activated again. Deleting a product keeps the item details on past
            orders.
          </p>
        </section>
      )}

      {productToDelete && (
        <ConfirmDialog
          title="Delete this product?"
          description={
            <>
              <span className="font-bold text-slate-900">
                {productToDelete.name}
              </span>{" "}
              will be permanently removed from{" "}
              {productToDelete.storeName || "its store"}. Past orders keep their
              saved item details. This action can&apos;t be undone.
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

// useQueryFilter reads useSearchParams, which needs a Suspense boundary when
// the page is pre-rendered.
const AdminProductsPage = () => (
  <Suspense
    fallback={
      <div className="w-full">
        <TableSkeleton rows={6} />
      </div>
    }
  >
    <AdminProductsContent />
  </Suspense>
);

export default AdminProductsPage;
