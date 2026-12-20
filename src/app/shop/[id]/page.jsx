"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { useCart } from "@/context/CartContext";
import { isImgBBImage } from "@/lib/upload";
import ProductCard from "@/components/shop/ProductCard";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const FALLBACK_IMAGE =
  "https://placehold.co/600x450/ECFDF5/059669?text=Fresh+Item";

const ArrowLeftIcon = () => (
  <svg
    className="h-4 w-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

const StarIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2l-5-4.9 6.9-1L12 2Z" />
  </svg>
);

const CartIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 2h2.2c.4 0 .8.3.9.7L6.4 4H21a1 1 0 0 1 1 1.2l-1.6 8.1a2 2 0 0 1-2 1.7H8.4a2 2 0 0 1-2-1.6L4.1 4H3V2Z" />
  </svg>
);

const CheckIcon = () => (
  <svg
    className="h-4 w-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

const StoreIcon = () => (
  <svg
    className="h-4 w-4 text-emerald-600"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
    <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
    <path d="M9 20v-5h6v5" />
  </svg>
);

const ProductDetailsSkeleton = () => (
  <div className="min-h-screen w-full bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-7xl animate-pulse">
      <div className="h-4 w-28 rounded-full bg-slate-200" />
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="aspect-[4/3] rounded-3xl bg-slate-200" />
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
          <div className="h-6 w-24 rounded-full bg-slate-200" />
          <div className="mt-4 h-8 w-3/4 rounded-full bg-slate-200" />
          <div className="mt-3 h-4 w-1/2 rounded-full bg-slate-200" />
          <div className="mt-6 h-10 w-1/3 rounded-full bg-slate-200" />
          <div className="mt-6 space-y-2">
            <div className="h-4 w-full rounded-full bg-slate-200" />
            <div className="h-4 w-5/6 rounded-full bg-slate-200" />
          </div>
          <div className="mt-6 h-24 w-full rounded-2xl bg-slate-200" />
          <div className="mt-6 h-12 w-full rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  </div>
);

const ProductDetails = () => {
  const params = useParams();
  const id = params?.id;
  const pathname = usePathname();
  const router = useRouter();
  const { addToCart, cartItems } = useCart();

  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Fetch the catalogue in the background; the skeleton shows on first mount
  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      try {
        const response = await fetch(`${API_URL}/products`);

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        if (cancelled) return;

        setProducts(Array.isArray(data) ? data : []);
        setError("");
      } catch {
        if (cancelled) return;

        setError("Could not load product details. Please try again.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  // Redirect guests to login first, then bring them back to this product
  useEffect(() => {
    if (!isPending && !user) {
      const redirectPath = pathname || `/shop/${id}`;
      router.replace(`/sign-in?redirect=${encodeURIComponent(redirectPath)}`);
    }
  }, [isPending, user, pathname, id, router]);

  if (isPending || loading) {
    return <ProductDetailsSkeleton />;
  }

  if (!user) {
    return (
      <div className="flex min-h-[60vh] w-full flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
        <p className="mt-4 text-sm font-medium text-slate-600">
          Redirecting to login...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] w-full flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">
          Something went wrong
        </h1>
        <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
          >
            Try Again
          </button>
          <Link
            href="/shop"
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700"
          >
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  const product = products.find(
    (item) => String(item._id || item.id) === String(id)
  );

  if (!product) {
    return (
      <div className="flex min-h-[60vh] w-full flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <StoreIcon />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
          Product not found
        </h1>
        <p className="mt-1 max-w-md text-sm text-slate-500">
          This product may have been removed or the link is incorrect.
        </p>
        <Link
          href="/shop"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
        >
          <ArrowLeftIcon />
          Back to Shop
        </Link>
      </div>
    );
  }

  const productId = product._id || product.id;
  const inCart = cartItems.some((item) => String(item._id) === String(productId));
  const price = Number(product.price) || 0;
  const discountPrice =
    product.discountPrice != null ? Number(product.discountPrice) : null;
  const hasDiscount = discountPrice !== null && discountPrice < price;
  const finalPrice = hasDiscount ? discountPrice : price;
  const discountPercent = hasDiscount
    ? Math.round(((price - discountPrice) / price) * 100)
    : 0;

  const stock = Number(product.stock) || 0;
  const inStock = stock > 0;
  const lowStock = inStock && stock <= 5;
  const rating = (Number(product.rating) || 0).toFixed(1);
  const reviewCount = product.reviewCount ?? 0;

  const relatedProducts = products
    .filter(
      (item) =>
        String(item._id || item.id) !== String(productId) &&
        item.category === product.category &&
        Number(item.stock) > 0
    )
    .slice(0, 4);

  const availabilityClass = !inStock
    ? "bg-rose-100 text-rose-700"
    : lowStock
      ? "bg-amber-100 text-amber-700"
      : "bg-emerald-100 text-emerald-700";

  const availabilityText = !inStock
    ? "Out of Stock"
    : lowStock
      ? `Only ${stock} left`
      : "In Stock";

  const handleAddToCart = () => {
    if (!inStock) {
      toast.error(`${product.name} is out of stock.`);
      return;
    }

    if (inCart) {
      toast.info(
        `${product.name} is already in your cart. Adjust the quantity from the cart page.`
      );
      return;
    }

    addToCart(product);
    toast.success(`${product.name} added to cart.`);
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Back link */}
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition-colors hover:text-emerald-700"
        >
          <ArrowLeftIcon />
          Back to Shop
        </Link>

        {/* Main Product Card */}
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Image */}
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
            <Image
              src={product.image || FALLBACK_IMAGE}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              unoptimized={isImgBBImage(product.image)}
              className="object-cover"
            />

            <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
                {product.storeName}
              </span>
              {hasDiscount && (
                <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white shadow-sm">
                  -{discountPercent}% OFF
                </span>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex flex-col rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {product.category}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${availabilityClass}`}
              >
                {availabilityText}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <span className="flex items-center gap-1 font-semibold text-amber-500">
                <StarIcon />
                {rating}
              </span>
              <span className="text-slate-400">
                ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500">Unit: {product.unit}</span>
            </div>

            {/* Price */}
            <div className="mt-5 flex flex-wrap items-end gap-3 border-b border-slate-100 pb-5">
              <span className="text-3xl font-extrabold text-slate-900">
                ${finalPrice.toFixed(2)}
              </span>
              {hasDiscount && (
                <>
                  <span className="pb-1 text-base text-slate-400 line-through">
                    ${price.toFixed(2)}
                  </span>
                  <span className="mb-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                    Save {discountPercent}%
                  </span>
                </>
              )}
              <span className="ml-auto pb-1 text-xs text-slate-500">
                per {product.unit}
              </span>
            </div>

            {/* Description */}
            <p className="mt-5 text-sm leading-relaxed text-slate-600 sm:text-base">
              {product.description ||
                "No description available for this product."}
            </p>

            {/* Store & Product Info */}
            <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Store
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <StoreIcon />
                  {product.storeName}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Unit
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {product.unit}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Category
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {product.category}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Availability
                </p>
                <p
                  className={`mt-1 text-sm font-bold ${
                    !inStock
                      ? "text-rose-600"
                      : lowStock
                        ? "text-amber-600"
                        : "text-emerald-700"
                  }`}
                >
                  {inStock ? `${stock} in stock` : "Out of Stock"}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!inStock || inCart}
                title={
                  inCart && inStock
                    ? "Already in your cart. Adjust the quantity from the cart page."
                    : undefined
                }
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                  !inStock
                    ? "cursor-not-allowed bg-slate-200 text-slate-500"
                    : inCart
                      ? "cursor-default bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                      : "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700"
                }`}
              >
                {inCart && inStock ? <CheckIcon /> : <CartIcon />}
                {!inStock
                  ? "Out of Stock"
                  : inCart
                    ? "Added to Cart"
                    : "Add to Cart"}
              </button>

              <Link
                href="/shop"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700"
              >
                Continue Shopping
              </Link>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              Fast home delivery • Secure payment options available
            </p>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-10">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  You May Also Like
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  More in {product.category}
                </h2>
              </div>

              <Link
                href="/shop"
                className="shrink-0 text-sm font-semibold text-emerald-700 transition-colors hover:text-emerald-800"
              >
                View All
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {relatedProducts.map((item) => (
                <ProductCard key={item._id || item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default ProductDetails;
