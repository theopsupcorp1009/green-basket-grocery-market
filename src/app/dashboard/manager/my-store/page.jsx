"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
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

const MyStorePage = () => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [lowStockThreshold, setLowStockThreshold] = useState(
    LOW_STOCK_THRESHOLD
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [productToDelete, setProductToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Load only the products that belong to this manager's store
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();
    const isRetry = reloadKey > 0;

    const loadProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/manager/products?managerId=${encodeURIComponent(
            userId
          )}`,
          { signal: controller.signal }
        );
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
  }, [userId, sessionPending, reloadKey]);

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
      const response = await fetch(
        `${API_URL}/api/products/${productToDelete._id}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ managerId: userId }),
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
        <section
          aria-labelledby="store-products-heading"
          className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          <h2 id="store-products-heading" className="sr-only">
            Products in {storeName || "your store"}
          </h2>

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
                {products.map((product) => {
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
            Showing {formatCount(products.length)}{" "}
            {products.length === 1 ? "product" : "products"} in{" "}
            {storeName || "your store"}. Products are visible to customers as
            soon as they are added.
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

export default MyStorePage;
