"use client";

import { createContext, useContext, useEffect, useState } from "react";

const WishlistContext = createContext(null);

const WISHLIST_STORAGE_KEY = "greenbasket-wishlist";

export const WishlistProvider = ({ children }) => {
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // Load saved wishlist from localStorage once on the client
  useEffect(() => {
    try {
      const savedWishlist = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedWishlist) {
        const parsedWishlist = JSON.parse(savedWishlist);
        if (Array.isArray(parsedWishlist)) {
          // One-time hydration from localStorage after mount (avoids SSR mismatch)
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setWishlistIds(parsedWishlist.map(String));
        }
      }
    } catch {
      // Ignore invalid wishlist data
    }
    setLoaded(true);
  }, []);

  // Save wishlist whenever it changes
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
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
