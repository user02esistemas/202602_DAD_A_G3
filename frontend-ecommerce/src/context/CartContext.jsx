import React, { createContext, useContext, useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "./AuthContext";
import { useStockSocket } from "../hooks/useStockSocket";

const CART_KEY = "perunec_anonymous_cart";
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    } catch (e) {
      localStorage.removeItem(CART_KEY);
      return [];
    }
  });
  const [toast, setToast] = useState("");

  const persistAnonymous = (next) => {
    localStorage.setItem(CART_KEY, JSON.stringify(next));
    setItems(next);
  };

  const normalizeBackendCart = (cart) =>
    (cart.items || []).map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      product: {
        id: item.productId,
        name: item.name,
        brandName: item.brandName,
        imageUrl: item.imageUrl,
        salePrice: item.unitPrice,
        stock: item.stock,
        badges: item.badges || [],
        freeShipping: item.freeShipping ?? false,
        shippingCost: item.shippingCost ?? 0,
      },
    }));

  const loadBackendCart = async () => {
    if (!user) return;
    const { data } = await api.get("/carrito");
    setItems(normalizeBackendCart(data));
  };

  const mergeAnonymousCart = async () => {
    if (!user) return;
    let anonymous = [];
    try {
      anonymous = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    } catch (e) {
      localStorage.removeItem(CART_KEY);
    }
    if (anonymous.length) {
      await api.post(
        "/carrito/fusionar",
        anonymous.map((item) => ({ productId: item.productId, quantity: item.quantity }))
      );
      localStorage.removeItem(CART_KEY);
    }
    await loadBackendCart();
  };

  // Real-time stock update in the cart
  useStockSocket((message) => {
    setItems((currentItems) =>
      currentItems.map((item) => {
        if (Number(item.productId) === Number(message.productId)) {
          return {
            ...item,
            product: { ...item.product, stock: message.stock },
          };
        }
        return item;
      })
    );
  });

  useEffect(() => {
    if (user) {
      loadBackendCart().catch(() => {});
    } else {
      try {
        setItems(JSON.parse(localStorage.getItem(CART_KEY) || "[]"));
      } catch (e) {
        localStorage.removeItem(CART_KEY);
        setItems([]);
      }
    }
  }, [user]);

  const syncItem = async (productId, quantity) => {
    if (user) {
      const { data } = await api.put("/carrito/items", { productId, quantity });
      setItems(normalizeBackendCart(data));
      return;
    }
    persistAnonymous(
      items
        .map((item) => (item.productId === productId ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const add = async (product, quantity = 1) => {
    const current = items.find((item) => item.productId === product.id);
    const nextQuantity = Math.min((current?.quantity || 0) + quantity, product.stock || quantity);
    if (user) {
      const { data } = await api.put("/carrito/items", { productId: product.id, quantity: nextQuantity });
      setItems(normalizeBackendCart(data));
    } else {
      const next = current
        ? items.map((item) => (item.productId === product.id ? { ...item, quantity: nextQuantity } : item))
        : [...items, { productId: product.id, product, quantity: nextQuantity }];
      persistAnonymous(next);
    }
    setToast("¡Producto añadido con éxito!");
    window.setTimeout(() => setToast(""), 2200);
  };

  const remove = (productId) => syncItem(productId, 0);
  const clear = async () => {
    if (user) {
      await api.delete("/carrito");
    } else {
      localStorage.removeItem(CART_KEY);
    }
    setItems([]);
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.quantity * Number(item.product.salePrice || 0), 0);
  // Sum shippingCost only for products that don't have free shipping
  const productShippingTotal = items.reduce((sum, item) => {
    if (item.product.freeShipping) return sum;
    return sum + Number(item.product.shippingCost || 0);
  }, 0);

  return (
    <CartContext.Provider value={{ items, add, syncItem, remove, clear, totalItems, subtotal, productShippingTotal, mergeAnonymousCart }}>
      {children}
      {toast && <div className="toast">{toast}</div>}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
