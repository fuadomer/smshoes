"use client";

import type { Product } from "@/types";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface CartItem {
  product: Product;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  addToCart: (
    product: Product,
    selectedSize: string,
    selectedColor: string,
    quantity?: number
  ) => void;
  removeFromCart: (
    productId: string,
    selectedSize: string,
    selectedColor: string
  ) => void;
  updateQuantity: (
    productId: string,
    selectedSize: string,
    selectedColor: string,
    quantity: number
  ) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  activeCategory: string;
  setActiveCategory: (category: string) => void;
}

const CART_STORAGE_KEY = "smshoes.store.cart";

const CartContext = createContext<CartContextValue | null>(null);

function isSameLine(
  item: CartItem,
  productId: string,
  selectedSize: string,
  selectedColor: string
) {
  return (
    item.product.id === productId &&
    item.selectedSize === selectedSize &&
    item.selectedColor === selectedColor
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // Ignore malformed cart storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  const addToCart = useCallback(
    (
      product: Product,
      selectedSize: string,
      selectedColor: string,
      quantity = 1
    ) => {
      const safeSize = selectedSize || product.sizes[0] || "38";
      const safeColor =
        selectedColor || product.colors[0]?.name || "Signature";
      const safeQty = Math.max(1, quantity);

      setItems((prev) => {
        const index = prev.findIndex((item) =>
          isSameLine(item, product.id, safeSize, safeColor)
        );
        if (index === -1) {
          return [
            ...prev,
            {
              product,
              selectedSize: safeSize,
              selectedColor: safeColor,
              quantity: safeQty,
            },
          ];
        }
        return prev.map((item, idx) =>
          idx === index
            ? { ...item, quantity: item.quantity + safeQty }
            : item
        );
      });
      setIsCartOpen(true);
    },
    []
  );

  const removeFromCart = useCallback(
    (productId: string, selectedSize: string, selectedColor: string) => {
      setItems((prev) =>
        prev.filter(
          (item) => !isSameLine(item, productId, selectedSize, selectedColor)
        )
      );
    },
    []
  );

  const updateQuantity = useCallback(
    (
      productId: string,
      selectedSize: string,
      selectedColor: string,
      quantity: number
    ) => {
      if (quantity <= 0) {
        removeFromCart(productId, selectedSize, selectedColor);
        return;
      }
      setItems((prev) =>
        prev.map((item) =>
          isSameLine(item, productId, selectedSize, selectedColor)
            ? { ...item, quantity }
            : item
        )
      );
    },
    [removeFromCart]
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const cartCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      ),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      cartCount,
      subtotal,
      isCartOpen,
      setIsCartOpen,
      searchQuery,
      setSearchQuery,
      activeCategory,
      setActiveCategory,
    }),
    [
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      cartCount,
      subtotal,
      isCartOpen,
      searchQuery,
      activeCategory,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider.");
  }
  return context;
}
