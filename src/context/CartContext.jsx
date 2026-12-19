"use client";

import { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext(null);

const CART_STORAGE_KEY = "greenbasket-cart";

const getProductPrice = (product) => {
  const price = Number(product.price) || 0;
  const discountPrice =
    product.discountPrice != null ? Number(product.discountPrice) : null;

  return discountPrice !== null && discountPrice < price
    ? discountPrice
    : price;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // Load saved cart from localStorage once on the client
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsedCart = JSON.parse(savedCart);
        if (Array.isArray(parsedCart)) {
          // One-time hydration from localStorage after mount (avoids SSR mismatch)
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setCartItems(parsedCart);
        }
      }
    } catch {
      // Ignore invalid cart data
    }
    setLoaded(true);
  }, []);

  // Save cart whenever it changes
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  }, [cartItems, loaded]);

  const addToCart = (product) => {
    const productId = product._id || product.id;
    const stock = Number(product.stock) || 0;

    if (stock <= 0) return;

    setCartItems((prevItems) => {
      const existingItem = prevItems.find((item) => item._id === productId);

      if (existingItem) {
        return prevItems.map((item) =>
          item._id === productId
            ? {
                ...item,
                quantity: Math.min(item.quantity + 1, stock),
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
      value={{ cartItems, cartCount, cartSubtotal, addToCart }}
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
