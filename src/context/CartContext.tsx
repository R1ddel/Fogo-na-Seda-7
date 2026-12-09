"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Product } from "@/data/products";
import { useAuth } from "@/context/AuthContext";
import { useCatalog } from "@/context/CatalogContext";

export type CartItem = {
  productId: string;
  quantity: number;
  note?: string;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  addItem: (
    productId: string,
    quantity?: number,
    note?: string,
  ) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
  getLine: (productId: string) => { product: Product; item: CartItem } | null;
};

const CartContext = createContext<CartContextValue | null>(null);
const GUEST_CART_KEY = "fogo-na-seda-cart-v1";
const DELIVERY_FEE = 5;

function readGuestCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { ready, user, serverCart } = useAuth();
  const { getProduct } = useCatalog();
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const lastUserId = useRef<string | null>(null);
  const skipNextPersist = useRef(false);
  const itemsRef = useRef<CartItem[]>(items);
  itemsRef.current = items;

  // Load guest cache before paint (same on server/client initial state = []).
  useLayoutEffect(() => {
    const fromLs = readGuestCart();
    if (!fromLs.length) return;
    skipNextPersist.current = true;
    itemsRef.current = fromLs;
    setItems(fromLs);
  }, []);

  useEffect(() => {
    if (!ready) return;

    if (user) {
      if (lastUserId.current !== user.id) {
        skipNextPersist.current = true;
        const fromServer = serverCart ?? [];
        // Keep guest-cache items if server cart has not caught up yet.
        const fallback = readGuestCart();
        setItems(fromServer.length ? fromServer : fallback);
        lastUserId.current = user.id;
      } else if (serverCart && lastUserId.current === user.id && !hydrated) {
        skipNextPersist.current = true;
        const fallback = readGuestCart();
        setItems(serverCart.length ? serverCart : fallback);
      }
      setHydrated(true);
      return;
    }

    // Guest
    if (lastUserId.current !== null) {
      // Just logged out — restore guest cache.
      skipNextPersist.current = true;
      setItems(readGuestCart());
      lastUserId.current = null;
    } else if (!hydrated) {
      const fromLs = readGuestCart();
      skipNextPersist.current = true;
      // Never clobber newer in-memory adds that beat hydration.
      setItems((prev) => (prev.length > 0 ? prev : fromLs));
    }
    setHydrated(true);
  }, [ready, user, serverCart, hydrated]);

  useEffect(() => {
    if (!hydrated || !ready) return;
    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }

    if (user) {
      void fetch("/api/user/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ items }),
      });
      writeGuestCart(items);
      return;
    }

    writeGuestCart(items);
  }, [items, hydrated, ready, user]);

  const addItem = useCallback(
    async (productId: string, quantity = 1, note?: string) => {
      const prev = itemsRef.current;
      const existing = prev.find((i) => i.productId === productId);
      const next = existing
        ? prev.map((i) =>
            i.productId === productId
              ? {
                  ...i,
                  quantity: i.quantity + quantity,
                  note: note ?? i.note,
                }
              : i,
          )
        : [...prev, { productId, quantity, note }];
      itemsRef.current = next;
      // Sync persist so hard navigation still shows the item.
      writeGuestCart(next);
      if (user) {
        try {
          await fetch("/api/user/cart", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ items: next }),
          });
        } catch {
          /* guest cache already written */
        }
      }
      setItems(next);
    },
    [user],
  );

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((i) => i.productId !== productId);
      return prev.map((i) =>
        i.productId === productId ? { ...i, quantity } : i,
      );
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const getLine = useCallback(
    (productId: string) => {
      const item = items.find((i) => i.productId === productId);
      const product = getProduct(productId);
      if (!item || !product) return null;
      return { product, item };
    },
    [items, getProduct],
  );

  const { count, subtotal } = useMemo(() => {
    let c = 0;
    let s = 0;
    for (const item of items) {
      const product = getProduct(item.productId);
      if (!product) continue;
      c += item.quantity;
      s += product.price * item.quantity;
    }
    return { count: c, subtotal: s };
  }, [items, getProduct]);

  const deliveryFee = items.length > 0 ? DELIVERY_FEE : 0;
  const total = subtotal + deliveryFee;

  const value = useMemo(
    () => ({
      items,
      count,
      subtotal,
      deliveryFee,
      total,
      addItem,
      setQuantity,
      removeItem,
      clear,
      getLine,
    }),
    [
      items,
      count,
      subtotal,
      deliveryFee,
      total,
      addItem,
      setQuantity,
      removeItem,
      clear,
      getLine,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
