"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { apiFetch, redirectToSignIn } from "@/lib/api";
import { globalToastOptions } from "@/lib/toast";

const WishlistContext = createContext(null);

const failed = (message = "") => ({ ok: false, message });

// Send guests to sign-in and bring them back to the page they were on.
const goToSignIn = () => {
  if (typeof window === "undefined") {
    redirectToSignIn();
    return;
  }

  redirectToSignIn(`${window.location.pathname}${window.location.search}`);
};

export const WishlistProvider = ({ children }) => {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user?.id ? String(session.user.id) : null;

  const [wishlistIds, setWishlistIds] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const operationRef = useRef(false);
  const versionRef = useRef(0);

  // Load the signed-in account's wishlist from the database
  useEffect(() => {
    if (isPending) return;

    const controller = new AbortController();

    const loadWishlist = async () => {
      if (!userId) {
        versionRef.current += 1;
        setWishlistIds([]);
        setWishlistLoading(false);
        return;
      }

      const version = versionRef.current;
      setWishlistLoading(true);

      try {
        const response = await apiFetch("/api/wishlist", {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data?.message || "Could not load your wishlist. Please try again."
          );
        }

        // Ignore a stale response if the wishlist changed while it was loading
        if (!controller.signal.aborted && versionRef.current === version) {
          setWishlistIds(
            Array.isArray(data.productIds) ? data.productIds.map(String) : []
          );
        }
      } catch (err) {
        if (err?.name === "AbortError") return;

        if (!controller.signal.aborted) {
          setWishlistIds([]);
          toast.error(
            err?.message || "Could not load your wishlist. Please try again.",
            globalToastOptions
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setWishlistLoading(false);
        }
      }
    };

    loadWishlist();

    return () => controller.abort();
  }, [isPending, userId]);

  // Every wishlist change is saved in the database and answers with the fresh ids
  const requestWishlist = async (path, options = {}) => {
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
          data?.message || "Could not update your wishlist. Please try again.";
        toast.error(message, globalToastOptions);
        return failed(message);
      }

      versionRef.current += 1;
      setWishlistIds(
        Array.isArray(data.productIds) ? data.productIds.map(String) : []
      );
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

  const addToWishlist = (productId) =>
    requestWishlist("/api/wishlist/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: String(productId) }),
    });

  const removeFromWishlist = (productId) => {
    if (!userId) {
      goToSignIn();
      return Promise.resolve(failed());
    }

    return requestWishlist(
      `/api/wishlist/items/${encodeURIComponent(String(productId))}`,
      { method: "DELETE" }
    );
  };

  const toggleWishlist = async (productId) => {
    const id = String(productId);
    const wasSaved = wishlistIds.includes(id);

    if (wasSaved) {
      const result = await removeFromWishlist(id);
      return { ...result, added: false };
    }

    const result = await addToWishlist(id);
    return { ...result, added: true };
  };

  const isWishlisted = (productId) =>
    wishlistIds.includes(String(productId));

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistCount: wishlistIds.length,
        wishlistLoading,
        toggleWishlist,
        addToWishlist,
        removeFromWishlist,
        isWishlisted,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }

  return context;
};
