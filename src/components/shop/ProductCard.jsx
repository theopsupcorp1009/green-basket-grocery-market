"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "react-toastify";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { isImgBBImage } from "@/lib/upload";

const MotionLink = motion.create(Link);

const FALLBACK_IMAGE =
  "https://placehold.co/400x300/ECFDF5/059669?text=Fresh+Item";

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

const ProductCard = ({ product, index = 0 }) => {
  const { addToCart, cartItems } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();
  const shouldReduceMotion = useReducedMotion();
  const productId = product._id || product.id;
  const inCart = cartItems.some((item) => String(item._id) === String(productId));
  const wishlisted = isWishlisted(productId);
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
  const canAnimateButton = inStock && !inCart && !shouldReduceMotion;

  const handleAddToCart = async () => {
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

    const result = await addToCart(product);
    if (result.ok) toast.success(`${product.name} added to cart.`);
  };

  const handleToggleWishlist = async () => {
    const result = await toggleWishlist(productId);
    if (!result.ok) return;

    if (wishlisted) {
      toast.success(`${product.name} removed from wishlist.`);
    } else {
      toast.success(`${product.name} added to wishlist.`);
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.4,
        delay: Math.min(index, 7) * 0.05,
        ease: "easeOut",
      }}
      whileHover={
        shouldReduceMotion
          ? undefined
          : { y: -6, transition: { duration: 0.2, ease: "easeOut" } }
      }
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg"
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
            unoptimized={isImgBBImage(product.image)}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="max-w-[60%] truncate rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-sm">
            {product.storeName}
          </span>

          <div className="flex items-center gap-1.5">
            {hasDiscount && (
              <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                -{discountPercent}%
              </span>
            )}
            <motion.button
              type="button"
              onClick={handleToggleWishlist}
              whileHover={shouldReduceMotion ? undefined : { scale: 1.1 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.88 }}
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
            <span className="text-slate-400">({product.reviewCount ?? 0})</span>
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
          <span
            className={
              inStock
                ? lowStock
                  ? "font-semibold text-amber-600"
                  : "font-semibold text-emerald-600"
                : "font-semibold text-rose-600"
            }
          >
            {inStock
              ? lowStock
                ? `Only ${stock} left`
                : "In Stock"
              : "Out of Stock"}
          </span>
        </p>

        <div className="mt-3 flex flex-1 items-end justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-extrabold text-slate-900">
              ${finalPrice.toFixed(2)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-slate-400 line-through">
                ${price.toFixed(2)}
              </span>
            )}
          </div>

          <MotionLink
            href={`/shop/${productId}`}
            whileHover={shouldReduceMotion ? undefined : { x: 2 }}
            className="shrink-0 text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-800"
          >
            View Details
          </MotionLink>
        </div>

        <motion.button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock || inCart}
          whileHover={canAnimateButton ? { scale: 1.02 } : undefined}
          whileTap={canAnimateButton ? { scale: 0.97 } : undefined}
          title={
            inCart && inStock
              ? "Already in your cart. Adjust the quantity from the cart page."
              : undefined
          }
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
            !inStock
              ? "cursor-not-allowed bg-slate-200 text-slate-500"
              : inCart
                ? "cursor-default bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                : "bg-emerald-600 text-white hover:bg-emerald-700"
          }`}
        >
          {inCart && inStock ? <CheckIcon /> : <CartIcon />}
          {!inStock ? "Out of Stock" : inCart ? "Added to Cart" : "Add to Cart"}
        </motion.button>
      </div>
    </motion.article>
  );
};

export default ProductCard;
