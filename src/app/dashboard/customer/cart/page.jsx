"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import { useCart } from "@/context/CartContext";
import { formatCount, formatCurrency } from "@/lib/format";

const FALLBACK_IMAGE =
  "https://placehold.co/400x300/ECFDF5/059669?text=Fresh+Item";

// Matches the stock cap used by CartContext (fallback when stock is unknown)
const getMaxQuantity = (item) => {
  const stock = Number(item.stock);
  return Number.isFinite(stock) && stock > 0 ? stock : 99;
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

const CartDownIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="9" cy="20" r="1.5" fill="currentColor" />
    <circle cx="17" cy="20" r="1.5" fill="currentColor" />
    <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L20 8H6" />
    <path d="M12.5 9.5v4m0 0-1.8-1.8m1.8 1.8 1.8-1.8" />
  </svg>
);

const ArrowRightIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const MinusIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M5 12h14" />
  </svg>
);

const PlusIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const TrashIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
    <path d="M10 11v6M14 11v6" />
  </svg>
);

const StoreIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
    <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
    <path d="M9 20v-5h6v5" />
  </svg>
);

const CartPage = () => {
  const { data: session } = authClient.useSession();
  const [itemToRemove, setItemToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const {
    cartItems,
    cartCount,
    cartSubtotal,
    cartLoading,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
  } = useCart();

  const isEmpty = cartItems.length === 0;
  const canCheckout =
    String(session?.user?.role || "customer").toLowerCase() === "customer";

  const handleIncrease = async (item) => {
    const quantity = Number(item.quantity) || 1;
    const maxQuantity = getMaxQuantity(item);

    if (quantity >= maxQuantity) {
      toast.warning(
        `Only ${maxQuantity} of ${item.name} ${
          maxQuantity === 1 ? "is" : "are"
        } in stock.`
      );
      return;
    }

    const result = await increaseQuantity(item._id);
    if (result.ok) {
      toast.success(`${item.name} quantity increased to ${quantity + 1}.`);
    }
  };

  const handleDecrease = async (item) => {
    const quantity = Number(item.quantity) || 1;

    if (quantity <= 1) {
      toast.info(
        `Minimum quantity is 1. Use Remove to take ${item.name} out of your cart.`
      );
      return;
    }

    const result = await decreaseQuantity(item._id);
    if (result.ok) {
      toast.success(`${item.name} quantity decreased to ${quantity - 1}.`);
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

    const result = await removeFromCart(itemToRemove._id);

    if (result.ok) {
      toast.success(`${itemToRemove.name} removed from cart.`);
      setItemToRemove(null);
    } else {
      setRemoveError(
        result.message || "Could not remove this item from your cart."
      );
    }

    setRemoving(false);
  };

  return (
    <div className="w-full">
      {/* Page Heading */}
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          My Cart
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {cartLoading
            ? "Loading your saved cart..."
            : isEmpty
              ? "Your basket is waiting to be filled with fresh groceries."
              : `${formatCount(cartCount)} ${
                  cartCount === 1 ? "item" : "items"
                } ready for checkout. Review quantities before you continue.`}
        </p>
      </header>

      {cartLoading ? (
        <section
          aria-label="Loading cart"
          className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm"
        >
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Loading your cart...
          </p>
        </section>
      ) : isEmpty ? (
        /* Empty Cart */
        <section
          aria-labelledby="empty-cart-heading"
          className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-sm sm:py-20"
        >
          <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <CartDownIcon className="h-9 w-9" />
          </span>
          <h2
            id="empty-cart-heading"
            className="mt-5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
          >
            Your shopping cart is empty
          </h2>
          <p className="mt-2 max-w-sm text-sm text-slate-500">
            Add fresh products from the marketplace to continue.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            Browse Shop
            <ArrowRightIcon />
          </Link>
        </section>
      ) : (
        /* Cart Items + Summary */
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
          <section
            aria-labelledby="cart-items-heading"
            className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm xl:col-span-2"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="cart-items-heading"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  Cart Items
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Adjust quantities or remove items before checkout.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                {formatCount(cartCount)}{" "}
                {cartCount === 1 ? "item" : "items"}
              </span>
            </div>

            <ul className="divide-y divide-slate-100">
              {cartItems.map((item) => {
                const price = Number(item.price) || 0;
                const quantity = Number(item.quantity) || 1;
                const maxQuantity = getMaxQuantity(item);
                const atMaxStock = quantity >= maxQuantity;
                const lineTotal = price * quantity;

                return (
                  <li
                    key={item._id}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6"
                  >
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 sm:h-20 sm:w-20">
                      <Image
                        src={item.image || FALLBACK_IMAGE}
                        alt={item.name || "Cart product"}
                        fill
                        sizes="96px"
                        loading="eager"
                        unoptimized
                        className="object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/shop/${item._id}`}
                        className="text-sm font-bold text-slate-900 transition-colors hover:text-emerald-700 sm:text-base"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <StoreIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {item.storeName || "GreenBasket Store"}
                        </span>
                      </p>
                      <p className="mt-2 text-sm font-bold text-emerald-700">
                        {formatCurrency(price)}
                        <span className="ml-1 text-xs font-medium text-slate-500">
                          / {item.unit || "item"}
                        </span>
                      </p>

                      <button
                        type="button"
                        onClick={() => setItemToRemove(item)}
                        aria-label={`Remove ${item.name} from cart`}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-center sm:gap-3">
                      <div
                        role="group"
                        aria-label={`Quantity for ${item.name}`}
                        className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"
                      >
                        <button
                          type="button"
                          onClick={() => handleDecrease(item)}
                          disabled={quantity <= 1}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm transition-colors hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-slate-300 disabled:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        >
                          <MinusIcon />
                        </button>
                        <span
                          aria-live="polite"
                          className="w-8 text-center text-sm font-bold text-slate-900"
                        >
                          {formatCount(quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleIncrease(item)}
                          disabled={atMaxStock}
                          aria-label={`Increase quantity of ${item.name}`}
                          title={
                            atMaxStock ? `Only ${maxQuantity} in stock` : undefined
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm transition-colors hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-slate-300 disabled:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        >
                          <PlusIcon />
                        </button>
                      </div>

                      <p className="text-base font-extrabold text-slate-900 sm:text-right">
                        {formatCurrency(lineTotal)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <aside className="xl:sticky xl:top-24 xl:self-start">
            <section
              aria-labelledby="cart-summary-heading"
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
            >
              <h2
                id="cart-summary-heading"
                className="text-base font-bold text-slate-900 sm:text-lg"
              >
                Cart Summary
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                A quick total before you head to checkout.
              </p>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-600">Total Quantity</dt>
                  <dd className="font-bold text-slate-900">
                    {formatCount(cartCount)}{" "}
                    {cartCount === 1 ? "item" : "items"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-600">Total Price</dt>
                  <dd className="text-base font-extrabold text-slate-900">
                    {formatCurrency(cartSubtotal)}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 rounded-xl bg-emerald-50/80 px-3.5 py-3 text-xs leading-relaxed text-emerald-800">
                Delivery and coupon discounts are calculated at checkout, so the
                final total may be lower than the subtotal above.
              </p>

              {canCheckout ? (
                <Link
                  href="/dashboard/customer/checkout"
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                >
                  Proceed to Checkout
                  <ArrowRightIcon />
                </Link>
              ) : (
                <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
                  Checkout is available for customer accounts. You can still
                  review or update the items in this cart.
                </p>
              )}

              <Link
                href="/shop"
                className="mt-3 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              >
                Continue Shopping
              </Link>
            </section>
          </aside>
        </div>
      )}

      {itemToRemove && (
        <ConfirmDialog
          title={`Remove "${itemToRemove.name}" from your cart?`}
          description="This item and its selected quantity will be removed from your cart. You can add it again from the shop anytime."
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

export default CartPage;
