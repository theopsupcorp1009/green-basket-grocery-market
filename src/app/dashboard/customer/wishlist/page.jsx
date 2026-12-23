"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { formatCurrency } from "@/lib/format";
import { isImgBBImage } from "@/lib/upload";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const FALLBACK_IMAGE =
  "https://placehold.co/400x300/ECFDF5/059669?text=Fresh+Item";

const getFinalPrice = (product) => {
  const price = Number(product.price) || 0;
  const discountPrice =
    product.discountPrice != null ? Number(product.discountPrice) : null;

  return discountPrice !== null && discountPrice < price
    ? discountPrice
    : price;
};

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

const PlusIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const CartIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="9" cy="20" r="1.5" fill="currentColor" />
    <circle cx="17" cy="20" r="1.5" fill="currentColor" />
    <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L20 8H6" />
  </svg>
);

const TrashIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
    <path d="M10 11v6M14 11v6" />
  </svg>
);

const CheckIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

const HeartIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
  </svg>
);

const ImageOffIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <path d="M3 3l18 18" />
    <path d="M10.5 5H19a2 2 0 0 1 2 2v8.5M21 19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2" />
    <path d="m3 17 5-5 3 3M14 13l2-2 5 5" />
  </svg>
);

const ArrowRightIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const WishlistSkeletonCard = () => (
  <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <div className="aspect-[4/3] bg-slate-200" />
    <div className="space-y-3 p-4 sm:p-5">
      <div className="h-4 w-2/3 rounded-full bg-slate-200" />
      <div className="h-3 w-1/3 rounded-full bg-slate-100" />
      <div className="h-7 w-24 rounded-full bg-slate-200" />
      <div className="flex gap-2 pt-1">
        <div className="h-10 flex-1 rounded-xl bg-slate-200" />
        <div className="h-10 w-10 rounded-xl bg-slate-100" />
      </div>
    </div>
  </div>
);

const WishlistPage = () => {
  const {
    wishlistIds,
    wishlistCount,
    wishlistLoading,
    removeFromWishlist,
  } = useWishlist();
  const { addToCart, cartItems } = useCart();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [itemToRemove, setItemToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/products`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();
        setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err?.name === "AbortError") return;

        setProducts([]);
        setError("Could not load your wishlist products. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => controller.abort();
  }, [reloadKey]);

  const productsById = new Map(
    products.map((product) => [String(product._id || product.id), product])
  );

  // Keep the saved order; a missing product becomes an "unavailable" placeholder card
  const savedEntries = wishlistIds.map((id) => ({
    id: String(id),
    product: productsById.get(String(id)) || null,
  }));

  const handleMoveToCart = async (product) => {
    if (!product) {
      toast.error("This product is no longer available.");
      return;
    }

    const productId = product._id || product.id;
    const alreadyInCart = cartItems.some(
      (item) => String(item._id) === String(productId)
    );

    if (alreadyInCart) {
      toast.info(
        `${product.name} is already in your cart. Adjust the quantity from the cart page.`
      );
      return;
    }

    if ((Number(product.stock) || 0) <= 0) {
      toast.error(`${product.name} is out of stock.`);
      return;
    }

    const addResult = await addToCart(product);
    if (!addResult.ok) return;

    const removeResult = await removeFromWishlist(productId);

    if (removeResult.ok) {
      toast.success(`${product.name} moved to cart.`);
    } else {
      toast.success(`${product.name} added to your cart.`);
    }
  };

  const closeRemoveDialog = () => {
    if (removing) return;
    setItemToRemove(null);
    setRemoveError("");
  };

  const handleConfirmRemove = async () => {
    if (!itemToRemove || removing) return;

    setRemoving(true);
    setRemoveError("");

    const result = await removeFromWishlist(itemToRemove.id);

    if (result.ok) {
      toast.success(`${itemToRemove.name} removed from wishlist.`);
      setItemToRemove(null);
    } else {
      setRemoveError(
        result.message || "Could not remove this item from your wishlist."
      );
    }

    setRemoving(false);
  };

  const hasSavedItems = wishlistIds.length > 0;
  const showLoading = loading || wishlistLoading;
  const showEmptyState = !hasSavedItems && !showLoading;

  return (
    <div className="w-full">
      {/* Page Heading */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            My Wishlist
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {wishlistLoading
              ? "Loading your saved products..."
              : `${wishlistCount} saved ${
                  wishlistCount === 1 ? "product" : "products"
                }.`}
          </p>
        </div>

        <Link
          href="/shop"
          className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          <PlusIcon />
          Add More Items
        </Link>
      </header>

      {/* Error State */}
      {error && (
        <section
          role="alert"
          className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 px-6 py-12 text-center"
        >
          <h2 className="text-base font-bold text-rose-800 sm:text-lg">
            Something went wrong
          </h2>
          <p className="mt-1 max-w-md text-sm text-rose-600">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            Try Again
          </button>
        </section>
      )}

      {/* Loading State */}
      {!error && showLoading && (hasSavedItems || wishlistLoading) && (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {Array.from({
            length: Math.min(Math.max(wishlistIds.length || 2, 2), 4),
          }).map((_, index) => (
            <WishlistSkeletonCard key={index} />
          ))}
        </div>
      )}

      {/* Empty Wishlist */}
      {!error && showEmptyState && (
        <section
          aria-labelledby="empty-wishlist-heading"
          className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-sm sm:py-20"
        >
          <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <HeartIcon className="h-9 w-9" />
          </span>
          <h2
            id="empty-wishlist-heading"
            className="mt-5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
          >
            Your wishlist is empty
          </h2>
          <p className="mt-2 max-w-sm text-sm text-slate-500">
            Tap the heart on any product to save it here for later.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            Browse Shop
            <ArrowRightIcon />
          </Link>
        </section>
      )}

      {/* Saved Products */}
      {!error && !showLoading && hasSavedItems && (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {savedEntries.map(({ id, product }) => {
            if (!product) {
              return (
                <article
                  key={id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-white shadow-sm"
                >
                  <div className="relative flex aspect-[4/3] items-center justify-center bg-slate-100">
                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-500 shadow-sm">
                      Unavailable
                    </span>
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <ImageOffIcon className="h-8 w-8" />
                      <span className="text-xs font-semibold">
                        Product no longer listed
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <h3 className="text-base font-bold text-slate-900">
                      Product unavailable
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      This saved product is no longer available in the
                      marketplace.
                    </p>

                    <div className="mt-4 flex flex-1 items-end gap-2">
                      <button
                        type="button"
                        disabled
                        className="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-200 px-4 py-2.5 text-sm font-bold text-slate-400"
                      >
                        <CartIcon />
                        Move to Cart
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setItemToRemove({
                            id,
                            name: "Unavailable product",
                          })
                        }
                        aria-label="Remove unavailable product from wishlist"
                        title="Remove from wishlist"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:bg-rose-100 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                </article>
              );
            }

            const price = Number(product.price) || 0;
            const finalPrice = getFinalPrice(product);
            const hasDiscount = finalPrice < price;
            const discountPercent = hasDiscount
              ? Math.round(((price - finalPrice) / price) * 100)
              : 0;
            const inStock = (Number(product.stock) || 0) > 0;
            const inCart = cartItems.some(
              (item) => String(item._id) === String(id)
            );

            return (
              <article
                key={id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
              >
                <Link
                  href={`/shop/${id}`}
                  className="relative block aspect-[4/3] overflow-hidden bg-slate-100"
                >
                  <Image
                    src={product.image || FALLBACK_IMAGE}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    unoptimized={
                      !product.image || isImgBBImage(product.image)
                    }
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-sm">
                    {product.storeName || "GreenBasket Store"}
                  </span>
                  {!inStock && (
                    <span className="absolute right-3 top-3 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                      Out of Stock
                    </span>
                  )}
                </Link>

                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <h3 className="text-base font-bold leading-snug text-slate-900">
                    <Link
                      href={`/shop/${id}`}
                      className="transition-colors hover:text-emerald-700"
                    >
                      {product.name}
                    </Link>
                  </h3>

                  <p className="mt-1 text-xs">
                    <span className="text-slate-500">
                      {product.unit || "each"}
                    </span>
                    <span className="mx-1.5 text-slate-400">•</span>
                    <span
                      className={
                        inStock
                          ? "font-semibold text-emerald-600"
                          : "font-semibold text-rose-600"
                      }
                    >
                      {inStock ? "In Stock" : "Out of Stock"}
                    </span>
                  </p>

                  <div className="mt-3 flex flex-wrap items-baseline gap-2">
                    <span className="text-2xl font-extrabold tracking-tight text-slate-900">
                      {formatCurrency(finalPrice)}
                    </span>
                    {hasDiscount && (
                      <>
                        <span className="text-sm text-slate-400 line-through">
                          {formatCurrency(price)}
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                          -{discountPercent}%
                        </span>
                      </>
                    )}
                  </div>

                  <div className="mt-4 flex flex-1 items-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleMoveToCart(product)}
                      disabled={!inStock || inCart}
                      title={
                        !inStock
                          ? "Out of stock"
                          : inCart
                            ? "Already in your cart. Adjust the quantity from the cart page."
                            : `Move ${product.name} to your cart`
                      }
                      className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                        !inStock
                          ? "cursor-not-allowed bg-slate-200 text-slate-400"
                          : inCart
                            ? "cursor-default bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                            : "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700"
                      }`}
                    >
                      {inCart && inStock ? <CheckIcon /> : <CartIcon />}
                      {inCart && inStock ? "In Cart" : "Move to Cart"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setItemToRemove({ id, name: product.name })
                      }
                      aria-label={`Remove ${product.name} from wishlist`}
                      title="Remove from wishlist"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:bg-rose-100 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {itemToRemove && (
        <ConfirmDialog
          title={`Remove "${itemToRemove.name}" from your wishlist?`}
          description="This product will be removed from your saved wishlist. You can save it again from the shop anytime."
          icon={<TrashIcon className="h-5 w-5" />}
          confirmLabel="Yes, Remove Item"
          busyLabel="Removing..."
          busy={removing}
          error={removeError}
          onConfirm={handleConfirmRemove}
          onClose={closeRemoveDialog}
        />
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default WishlistPage;
