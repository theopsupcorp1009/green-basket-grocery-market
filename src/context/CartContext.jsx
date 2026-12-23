"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  getScopedStorageKey,
  readStoredArray,
  writeStoredArray,
} from "@/lib/scopedStorage";

const CartContext = createContext(null);

const LEGACY_CART_STORAGE_KEY = "greenbasket-cart";

const getProductPrice = (product) => {
  const price = Number(product.price) || 0;
  const discountPrice =
    product.discountPrice != null ? Number(product.discountPrice) : null;

  return discountPrice !== null && discountPrice < price
    ? discountPrice
    : price;
};

export const CartProvider = ({ children }) => {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user?.id ? String(session.user.id) : null;

  const [cartItems, setCartItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const activeKeyRef = useRef(null);

  // Load the cart for the current account (or guest), and merge any guest cart
  // into the signed-in account once so items added before login are not lost.
  useEffect(() => {
    if (isPending) return;

    const guestKey = getScopedStorageKey("cart", null);
    const key = getScopedStorageKey("cart", userId);
    let nextItems = readStoredArray(key, userId ? null : LEGACY_CART_STORAGE_KEY);

    if (userId) {
      const guestItems = readStoredArray(guestKey, LEGACY_CART_STORAGE_KEY);

      if (guestItems.length > 0) {
        const existingIds = new Set(nextItems.map((item) => String(item._id)));
        const additions = guestItems.filter(
          (item) => !existingIds.has(String(item._id))
        );

        if (additions.length > 0) {
          nextItems = [...nextItems, ...additions];
          writeStoredArray(key, nextItems);
        }

        writeStoredArray(guestKey, []);
      }
    }

    activeKeyRef.current = key;
    // One-time hydration from localStorage after session resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCartItems(nextItems);
    setLoaded(true);
  }, [isPending, userId]);

  // Save the cart under the active account's key whenever it changes
  useEffect(() => {
    if (!loaded || !activeKeyRef.current) return;
    writeStoredArray(activeKeyRef.current, cartItems);
  }, [cartItems, loaded]);

  const addToCart = (product) => {
    const productId = product._id || product.id;
    const stock = Number(product.stock) || 0;

    if (stock <= 0) return;

    setCartItems((prevItems) => {
      const existingItem = prevItems.find((item) => item._id === productId);

      // A product can only be added to the cart once. Its quantity is adjusted
      // from the cart page, so keep the existing quantity and only refresh the
      // latest price/stock from the product listing.
      if (existingItem) {
        return prevItems.map((item) =>
          item._id === productId
            ? {
                ...item,
                price: getProductPrice(product),
                stock,
              }
            : item
        );
      }

      return [
        ...prevItems,
        {
          _id: productId,
          name: product.name,
          storeName: product.storeName,
          category: product.category,
          unit: product.unit,
          image: product.image,
          price: getProductPrice(product),
          stock,
          quantity: 1,
        },
      ];
    });
  };

  const increaseQuantity = (productId) => {
    setCartItems((prevItems) =>
      prevItems.map((item) => {
        if (item._id !== productId) return item;

        const stock = Number(item.stock);
        const maxQuantity = Number.isFinite(stock) && stock > 0 ? stock : 99;
        const currentQuantity = Number(item.quantity) || 1;

        return {
          ...item,
          quantity: Math.min(currentQuantity + 1, maxQuantity),
        };
      })
    );
  };

  const decreaseQuantity = (productId) => {
    setCartItems((prevItems) =>
      prevItems.map((item) =>
        item._id === productId
          ? {
              ...item,
              quantity: Math.max(1, (Number(item.quantity) || 1) - 1),
            }
          : item
      )
    );
  };

  const removeFromCart = (productId) => {
    setCartItems((prevItems) =>
      prevItems.filter((item) => item._id !== productId)
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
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
