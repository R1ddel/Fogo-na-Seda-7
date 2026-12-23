"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { clearLegacyLocalAccounts } from "@/lib/clientStore";

export type PublicProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  street: string;
  number: string;
  neighborhood: string;
  city: string;
  cep: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  complement: string;
  referencePoint: string;
  nickname: string;
  contactPref: string;
  lat: number | null;
  lng: number | null;
  locationAccuracy: number | null;
  locationUpdatedAt: string;
};

export type ServerOrder = {
  id: string;
  createdAt: string;
  total: number;
  itemCount: number;
  fulfillment: string;
  payment: string;
  items: unknown[];
};

export type ServerCartItem = {
  productId: string;
  quantity: number;
  note?: string;
};

export type ServerCheckout = {
  name: string;
  whatsapp: string;
  street: string;
  neighborhood: string;
  complement: string;
  fulfillment?: "entrega" | "retirada";
  payment?: "pix" | "cartao" | "dinheiro";
};

type AuthResult = { ok: true } | { ok: false; error: string };

type AuthContextValue = {
  ready: boolean;
  user: PublicProfile | null;
  favorites: string[];
  orders: ServerOrder[];
  checkoutDraft: ServerCheckout | null;
  serverCart: ServerCartItem[] | null;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<AuthResult>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<Omit<PublicProfile, "id" | "email">>) => Promise<AuthResult>;
  saveLocation: (input: {
    lat: number;
    lng: number;
    accuracy?: number | null;
  }) => Promise<AuthResult>;
  uploadMedia: (
    kind: "avatar" | "cover",
    file?: File | null,
    url?: string,
  ) => Promise<AuthResult & { url?: string }>;
  toggleFavorite: (productId: string) => Promise<void>;
  isFavorite: (productId: string) => boolean;
  refreshMe: () => Promise<void>;
  saveCheckoutDraft: (draft: ServerCheckout) => Promise<void>;
  placeOrder: (input: {
    total: number;
    itemCount: number;
    fulfillment: string;
    payment: string;
    items: unknown[];
  }) => Promise<AuthResult>;
  applyServerCart: (items: ServerCartItem[] | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type MePayload = {
  ok?: boolean;
  error?: string;
  user?: PublicProfile | null;
  favorites?: string[];
  cart?: ServerCartItem[];
  checkout?: ServerCheckout | null;
  orders?: ServerOrder[];
};

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    credentials: "include",
    cache: "no-store",
  });
  return (await res.json()) as T;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<PublicProfile | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [orders, setOrders] = useState<ServerOrder[]>([]);
  const [checkoutDraft, setCheckoutDraft] = useState<ServerCheckout | null>(
    null,
  );
  const [serverCart, setServerCart] = useState<ServerCartItem[] | null>(null);
  const bootId = useRef(0);
  const hasSessionUser = useRef(false);

  const applyBundle = useCallback((data: MePayload) => {
    if (!data.user) {
      hasSessionUser.current = false;
      setUser(null);
      setFavorites([]);
      setOrders([]);
      setCheckoutDraft(null);
      setServerCart(null);
      return;
    }
    hasSessionUser.current = true;
    setUser({
      street: "",
      number: "",
      neighborhood: "",
      city: "",
      cep: "",
      bio: "",
      avatarUrl: "",
      coverUrl: "",
      complement: "",
      referencePoint: "",
      nickname: "",
      contactPref: "",
      lat: null,
      lng: null,
      locationAccuracy: null,
      locationUpdatedAt: "",
      ...data.user,
    });
    setFavorites(data.favorites ?? []);
    setOrders(data.orders ?? []);
    setCheckoutDraft(data.checkout ?? null);
    setServerCart(data.cart ?? []);
  }, []);

  const refreshMe = useCallback(async () => {
    const id = ++bootId.current;
    const data = await apiJson<MePayload>("/api/auth/me");
    // Ignore stale /me that would wipe a just-completed register/login.
    if (id !== bootId.current) return;
    if (!data.user && hasSessionUser.current) return;
    applyBundle(data);
  }, [applyBundle]);

  useEffect(() => {
    clearLegacyLocalAccounts();
    let cancelled = false;
    (async () => {
      try {
        const data = await apiJson<MePayload>("/api/auth/me");
        if (!cancelled) applyBundle(data);
      } catch {
        if (!cancelled) applyBundle({ user: null });
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyBundle]);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      bootId.current += 1;
      const data = await apiJson<MePayload>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!data.ok || !data.user) {
        return { ok: false, error: data.error || "Falha ao entrar." };
      }
      applyBundle(data);
      return { ok: true };
    },
    [applyBundle],
  );

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      phone: string;
      password: string;
    }): Promise<AuthResult> => {
      const data = await apiJson<MePayload & { created?: boolean }>(
        "/api/auth/register",
        {
          method: "POST",
          body: JSON.stringify(input),
        },
      );
      if (!data.ok || !data.user) {
        return { ok: false, error: data.error || "Falha ao criar conta." };
      }
      // Do not apply session — signup redirects to /entrar for explicit login.
      return { ok: true };
    },
    [],
  );

  const logout = useCallback(async () => {
    bootId.current += 1;
    await apiJson("/api/auth/logout", { method: "POST" });
    applyBundle({ user: null });
  }, [applyBundle]);

  const updateProfile = useCallback(
    async (
      patch: Partial<Omit<PublicProfile, "id" | "email">>,
    ): Promise<AuthResult> => {
      const data = await apiJson<MePayload>("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      if (!data.ok || !data.user) {
        return { ok: false, error: data.error || "Falha ao salvar." };
      }
      applyBundle(data);
      return { ok: true };
    },
    [applyBundle],
  );

  const saveLocation = useCallback(
    async (input: {
      lat: number;
      lng: number;
      accuracy?: number | null;
    }): Promise<AuthResult> => {
      return updateProfile({
        lat: input.lat,
        lng: input.lng,
        locationAccuracy:
          input.accuracy === undefined ? null : input.accuracy,
        locationUpdatedAt: new Date().toISOString(),
      });
    },
    [updateProfile],
  );

  const uploadMedia = useCallback(
    async (
      kind: "avatar" | "cover",
      file?: File | null,
      url?: string,
    ): Promise<AuthResult & { url?: string }> => {
      const body = new FormData();
      body.set("kind", kind);
      if (file) body.set("file", file);
      if (url) body.set("url", url);
      const res = await fetch("/api/user/media", {
        method: "POST",
        body,
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json()) as MePayload & {
        ok?: boolean;
        error?: string;
        url?: string;
      };
      if (!data.ok || !data.user) {
        return { ok: false, error: data.error || "Falha no upload." };
      }
      applyBundle(data);
      return { ok: true, url: data.url };
    },
    [applyBundle],
  );

  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!user) return;
      const next = favorites.includes(productId)
        ? favorites.filter((id) => id !== productId)
        : [...favorites, productId];
      setFavorites(next);
      await apiJson("/api/user/favorites", {
        method: "PUT",
        body: JSON.stringify({ productIds: next }),
      });
    },
    [user, favorites],
  );

  const isFavorite = useCallback(
    (productId: string) => favorites.includes(productId),
    [favorites],
  );

  const saveCheckoutDraft = useCallback(
    async (draft: ServerCheckout) => {
      setCheckoutDraft(draft);
      if (!user) return;
      await apiJson("/api/user/checkout", {
        method: "PUT",
        body: JSON.stringify(draft),
      });
    },
    [user],
  );

  const placeOrder = useCallback(
    async (input: {
      total: number;
      itemCount: number;
      fulfillment: string;
      payment: string;
      items: unknown[];
    }): Promise<AuthResult> => {
      if (!user) {
        return { ok: false, error: "Faça login para salvar o pedido na conta." };
      }
      const data = await apiJson<MePayload & { ok?: boolean; error?: string }>(
        "/api/user/orders",
        {
          method: "POST",
          body: JSON.stringify({ ...input, clearCart: true }),
        },
      );
      if (!data.ok) {
        return { ok: false, error: data.error || "Falha ao registrar pedido." };
      }
      if (data.orders) setOrders(data.orders);
      setServerCart([]);
      return { ok: true };
    },
    [user],
  );

  const applyServerCart = useCallback((items: ServerCartItem[] | null) => {
    setServerCart(items);
  }, []);

  const value = useMemo(
    () => ({
      ready,
      user,
      favorites,
      orders,
      checkoutDraft,
      serverCart,
      login,
      register,
      logout,
      updateProfile,
      saveLocation,
      uploadMedia,
      toggleFavorite,
      isFavorite,
      refreshMe,
      saveCheckoutDraft,
      placeOrder,
      applyServerCart,
    }),
    [
      ready,
      user,
      favorites,
      orders,
      checkoutDraft,
      serverCart,
      login,
      register,
      logout,
      updateProfile,
      saveLocation,
      uploadMedia,
      toggleFavorite,
      isFavorite,
      refreshMe,
      saveCheckoutDraft,
      placeOrder,
      applyServerCart,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
