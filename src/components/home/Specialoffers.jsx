"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { toast } from "react-toastify";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { isImgBBImage } from "@/lib/upload";

const MotionLink = motion.create(Link);
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const FALLBACK_IMAGE =
  "https://placehold.co/600x450/ECFDF5/059669?text=Fresh+Item";

const ArrowRightIcon = () => (
  <svg
    className="h-4 w-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12h14M13 6l6 6-6 6" />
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

const HeartIcon = ({ filled = false }) => (
  <svg
    className="h-3.5 w-3.5"
    viewBox="0 0 24 24"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
  </svg>
);

const StarIcon = () => (
  <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
    <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2l-5-4.9 6.9-1L12 2Z" />
  </svg>
);

const Specialoffers = () => {
  const { cartItems, addToCart } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();

  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load today's real markdowns from the backend instead of hard-coded cards
  useEffect(() => {
    const controller = new AbortController();

    const loadOffers = async () => {
      try {
        const response = await fetch(`${API_URL}/products`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch offers");
        }

        const data = await response.json();
        const discounted = (Array.isArray(data) ? data : []).filter(
          (product) =>
            product.discountPrice != null &&
            Number(product.discountPrice) < Number(product.price) &&
            Number(product.stock) > 0
        );

        setOffers(discounted.slice(0, 4));
      } catch (err) {
        if (err?.name !== "AbortError") {
          setOffers([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadOffers();

    return () => controller.abort();
  }, []);

  // Nothing to promote right now — hide the section rather than show empty cards
  if (!loading && offers.length === 0) {
    return null;
  }

  return (
    <section className="w-full px-4 pb-6 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="rounded-3xl bg-slate-900 p-5 sm:p-8 lg:p-10"
      >
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-400">
              <svg
                className="h-3 w-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8Z" />
                <circle cx="7" cy="7" r="1.5" fill="currentColor" stroke="none" />
              </svg>
              Today&apos;s Market Markdowns
            </span>

            <h2 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
              Special Offers
            </h2>
          </div>

          <MotionLink
            href="/shop"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-600"
          >
            View All Deals
            <ArrowRightIcon />
          </MotionLink>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl bg-slate-800"
              >
                <div className="aspect-[4/3] animate-pulse bg-slate-700" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-1/3 animate-pulse rounded-full bg-slate-700" />
                  <div className="h-4 w-3/4 animate-pulse rounded-full bg-slate-700" />
                  <div className="h-3 w-1/2 animate-pulse rounded-full bg-slate-700" />
                  <div className="h-10 w-full animate-pulse rounded-xl bg-slate-700" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {offers.map((product, index) => {
              const productId = String(product._id || product.id);
              const price = Number(product.price) || 0;
              const discountPrice = Number(product.discountPrice) || 0;
              const discount =
                price > 0
                  ? Math.round(((price - discountPrice) / price) * 100)
                  : 0;
              const inCart = cartItems.some(
                (item) => String(item._id) === productId
              );
              const wishlisted = isWishlisted(productId);

              const handleAddToCart = async () => {
                if (inCart) {
                  toast.info(
                    `${product.name} is already in your cart. Adjust the quantity from the cart page.`
                  );
                  return;
                }

                const result = await addToCart(product);
                if (result.ok) toast.success(`${product.name} added to cart.`);
              };

              const handleToggleWishlist = async () => {
                const result = await toggleWishlist(productId);
                if (!result.ok) return;

                toast.success(
                  wishlisted
                    ? `${product.name} removed from wishlist.`
                    : `${product.name} added to wishlist.`
                );
              };

              return (
                <motion.article
                  key={productId}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.4,
                    delay: index * 0.06,
                    ease: "easeOut",
                  }}
                  whileHover={{
                    y: -6,
                    transition: { duration: 0.2, ease: "easeOut" },
                  }}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-shadow hover:shadow-lg"
                >
                  {/* Image */}
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    <Link
                      href={`/shop/${productId}`}
                      className="relative block h-full w-full"
                    >
                      <Image
                        src={product.image || FALLBACK_IMAGE}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        unoptimized={
                          !product.image || isImgBBImage(product.image)
                        }
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>

                    <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
                      <span className="max-w-[60%] truncate rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-sm">
                        {product.storeName}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                          -{discount}%
                        </span>
                        <motion.button
                          type="button"
                          onClick={handleToggleWishlist}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.88 }}
                          aria-label={
                            wishlisted
                              ? `Remove ${product.name} from wishlist`
                              : `Add ${product.name} to wishlist`
                          }
                          aria-pressed={wishlisted}
                          className={`flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm transition-colors ${
                            wishlisted
                              ? "text-rose-500"
                              : "text-slate-500 hover:text-rose-500"
                          }`}
                        >
                          <HeartIcon filled={wishlisted} />
                        </motion.button>
                      </div>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-slate-500">
                        {product.category}
                      </span>
                      <span className="flex shrink-0 items-center gap-1 text-xs">
                        <StarIcon />
                        <span className="font-semibold text-amber-500">
                          {(Number(product.rating) || 0).toFixed(1)}
                        </span>
                        <span className="text-slate-400">
                          ({product.reviewCount ?? 0})
                        </span>
                      </span>
                    </div>

                    <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-bold leading-5 text-slate-900">
                      <Link
                        href={`/shop/${productId}`}
                        className="transition-colors hover:text-emerald-700"
                      >
                        {product.name}
                      </Link>
                    </h3>

                    <p className="mt-1 text-xs">
                      <span className="text-slate-500">{product.unit}</span>
                      <span className="mx-1 text-slate-400">•</span>
                      <span className="font-semibold text-emerald-600">
                        In Stock
                      </span>
                    </p>

                    <div className="mt-3 flex flex-1 items-end justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-extrabold text-slate-900">
                          ${discountPrice.toFixed(2)}
                        </span>
                        <span className="text-xs text-slate-400 line-through">
                          ${price.toFixed(2)}
                        </span>
                      </div>

                      <Link
                        href={`/shop/${productId}`}
                        className="shrink-0 text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-800"
                      >
                        View Details
                      </Link>
                    </div>

                    <motion.button
                      type="button"
                      onClick={handleAddToCart}
                      disabled={inCart}
                      whileHover={inCart ? undefined : { scale: 1.02 }}
                      whileTap={inCart ? undefined : { scale: 0.97 }}
                      title={
                        inCart
                          ? "Already in your cart. Adjust the quantity from the cart page."
                          : undefined
                      }
                      className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                        inCart
                          ? "cursor-default bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                          : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      {inCart ? <CheckIcon /> : <CartIcon />}
                      {inCart ? "Added to Cart" : "Add to Cart"}
                    </motion.button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </motion.div>
    </section>
  );
};

export default Specialoffers;
