"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { apiFetch, redirectToSignIn } from "@/lib/api";
import { globalToastOptions } from "@/lib/toast";

const CartContext = createContext(null);

const MAX_QUANTITY = 99;

const failed = (message = "") => ({ ok: false, message });

// Send guests to sign-in and bring them back to the page they were on.
const goToSignIn = () => {
  if (typeof window === "undefined") {
    redirectToSignIn();
    return;
  }

  redirectToSignIn(`${window.location.pathname}${window.location.search}`);
};

export const CartProvider = ({ children }) => {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user?.id ? String(session.user.id) : null;

  const [cartItems, setCartItems] = useState([]);
  const [cartLoading, setCartLoading] = useState(true);
  const operationRef = useRef(false);
  const versionRef = useRef(0);

  // Load the signed-in account's cart from the database. Guests start empty
  // until they sign in; once they do, the account's saved cart is loaded.
  useEffect(() => {
    if (isPending) return;

    const controller = new AbortController();

    const loadCart = async () => {
      if (!userId) {
        versionRef.current += 1;
        setCartItems([]);
        setCartLoading(false);
        return;
      }

      const version = versionRef.current;
      setCartLoading(true);

      try {
        const response = await apiFetch("/api/cart", {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data?.message || "Could not load your cart. Please try again."
          );
        }

        // Ignore a stale response if the cart changed while it was loading
        if (!controller.signal.aborted && versionRef.current === version) {
          setCartItems(Array.isArray(data.items) ? data.items : []);
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        if (!controller.signal.aborted) {
          setCartItems([]);
          toast.error(
            err?.message || "Could not load your cart. Please try again.",
            globalToastOptions
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCartLoading(false);
        }
      }
    };

    loadCart();

    return () => controller.abort();
  }, [isPending, userId]);

  // Every cart change is saved in the database and answers with the fresh cart
  const requestCart = async (path, options = {}) => {
    if (!userId) {
      goToSignIn();
      return failed();
    }

    if (operationRef.current) return failed();

    operationRef.current = true;

    try {
      const response = await apiFetch(path, options);
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          data?.message || "Could not update your cart. Please try again.";
        toast.error(message, globalToastOptions);
        return failed(message);
      }

      versionRef.current += 1;
      setCartItems(Array.isArray(data.items) ? data.items : []);
      return { ok: true, message: data.message || "" };
    } catch (err) {
      const message =
        err?.message || "Could not reach the server. Please try again.";
      toast.error(message, globalToastOptions);
      return failed(message);
    } finally {
      operationRef.current = false;
    }
  };

  const addToCart = async (product) => {
    const productId = String(product?._id || product?.id || "").trim();

    if (!productId || (Number(product?.stock) || 0) <= 0) return failed();

    return requestCart("/api/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
  };

  const changeQuantity = (productId, quantity) =>
    requestCart(`/api/cart/items/${encodeURIComponent(String(productId))}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });

  const increaseQuantity = async (productId) => {
    if (operationRef.current) return failed();

    const item = cartItems.find(
      (entry) => String(entry._id) === String(productId)
    );
    if (!item) return failed();

    const stock = Number(item.stock);
    const maxQuantity =
      Number.isFinite(stock) && stock > 0
        ? Math.min(stock, MAX_QUANTITY)
        : MAX_QUANTITY;
    const currentQuantity = Number(item.quantity) || 1;

    if (currentQuantity >= maxQuantity) return failed();

    return changeQuantity(productId, currentQuantity + 1);
  };

  const decreaseQuantity = async (productId) => {
    if (operationRef.current) return failed();

    const item = cartItems.find(
      (entry) => String(entry._id) === String(productId)
    );
    if (!item) return failed();

    const currentQuantity = Number(item.quantity) || 1;
    if (currentQuantity <= 1) return failed();

    return changeQuantity(productId, currentQuantity - 1);
  };

  const removeFromCart = (productId) => {
    if (!userId) {
      goToSignIn();
      return Promise.resolve(failed());
    }

    return requestCart(
      `/api/cart/items/${encodeURIComponent(String(productId))}`,
      { method: "DELETE" }
    );
  };

  const clearCart = () => {
    if (!userId) return Promise.resolve(failed());
    return requestCart("/api/cart", { method: "DELETE" });
  };

  const cartCount = cartItems.reduce(
    (total, item) => total + (Number(item.quantity) || 0),
    0
  );

  const cartSubtotal = cartItems.reduce(
    (total, item) =>
      total + (Number(item.price) || 0) * (Number(item.quantity) || 0),
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        cartSubtotal,
        cartLoading,
        addToCart,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }

  return context;
};
