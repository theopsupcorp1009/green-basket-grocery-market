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
