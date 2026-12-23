"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  getScopedStorageKey,
  readStoredArray,
  writeStoredArray,
} from "@/lib/scopedStorage";

const WishlistContext = createContext(null);

const LEGACY_WISHLIST_STORAGE_KEY = "greenbasket-wishlist";

export const WishlistProvider = ({ children }) => {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user?.id ? String(session.user.id) : null;

  const [wishlistIds, setWishlistIds] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const activeKeyRef = useRef(null);

  // Load the wishlist for the current account (or guest), merging a guest
  // wishlist into the signed-in account once.
  useEffect(() => {
    if (isPending) return;

    const guestKey = getScopedStorageKey("wishlist", null);
    const key = getScopedStorageKey("wishlist", userId);
    let nextIds = readStoredArray(
      key,
      userId ? null : LEGACY_WISHLIST_STORAGE_KEY
    ).map(String);

    if (userId) {
      const guestIds = readStoredArray(
        guestKey,
        LEGACY_WISHLIST_STORAGE_KEY
      ).map(String);

      if (guestIds.length > 0) {
        const merged = [...new Set([...nextIds, ...guestIds])];

        if (merged.length !== nextIds.length) {
          nextIds = merged;
          writeStoredArray(key, nextIds);
        }

        writeStoredArray(guestKey, []);
      }
    }

    activeKeyRef.current = key;
    // One-time hydration from localStorage after session resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWishlistIds(nextIds);
    setLoaded(true);
  }, [isPending, userId]);

  // Save the wishlist under the active account's key whenever it changes
  useEffect(() => {
    if (!loaded || !activeKeyRef.current) return;
    writeStoredArray(activeKeyRef.current, wishlistIds);
  }, [wishlistIds, loaded]);

  const toggleWishlist = (productId) => {
    const id = String(productId);

    setWishlistIds((prevIds) =>
      prevIds.includes(id)
        ? prevIds.filter((item) => item !== id)
        : [...prevIds, id]
    );
  };

  const isWishlisted = (productId) =>
    wishlistIds.includes(String(productId));

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistCount: wishlistIds.length,
        toggleWishlist,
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
