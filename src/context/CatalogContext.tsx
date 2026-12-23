"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getProduct as getSeedProduct,
  products as seedProducts,
  type Product,
} from "@/data/products";

export type CatalogProduct = Product & { stock?: number };

type CatalogContextValue = {
  ready: boolean;
  products: CatalogProduct[];
  getProduct: (id: string) => CatalogProduct | undefined;
  refresh: () => Promise<void>;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<CatalogProduct[]>(seedProducts);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/catalog", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        products?: CatalogProduct[];
      };
      if (data.ok && Array.isArray(data.products) && data.products.length) {
        setProducts(data.products);
      }
    } catch {
      /* keep seed */
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(), 20000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const map = useMemo(() => {
    const m = new Map<string, CatalogProduct>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  const getProduct = useCallback(
    (id: string) => map.get(id) ?? getSeedProduct(id),
    [map],
  );

  const value = useMemo(
    () => ({ ready, products, getProduct, refresh }),
    [ready, products, getProduct, refresh],
  );

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used within CatalogProvider");
  return ctx;
}
