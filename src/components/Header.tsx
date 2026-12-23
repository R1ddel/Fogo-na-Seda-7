"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

type NavItem = {
  href: string;
  label: string;
  isActive: (pathname: string, hash: string) => boolean;
};

const nav: NavItem[] = [
  {
    href: "/",
    label: "Início",
    isActive: (pathname, hash) =>
      pathname === "/" && (!hash || hash === "#" || hash === "#top"),
  },
  {
    href: "/#departamentos",
    label: "Produtos",
    isActive: (pathname, hash) =>
      pathname.startsWith("/categoria") ||
      pathname.startsWith("/produto") ||
      (pathname === "/" && hash === "#departamentos"),
  },
  {
    href: "/#destaques",
    label: "Ofertas",
    isActive: (pathname, hash) =>
      pathname === "/" && hash === "#destaques",
  },
  {
    href: "/#loja",
    label: "A loja",
    isActive: (pathname, hash) => pathname === "/" && hash === "#loja",
  },
];

function navLinkClass(active: boolean) {
  return active
    ? "gold-underline font-semibold text-gold"
    : "text-muted hover:text-ink";
}

export function Header({
  showSearch = false,
  onSearch,
  searchValue,
}: {
  showSearch?: boolean;
  onSearch?: (q: string) => void;
  searchValue?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { count } = useCart();
  const { ready, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState("");
  const [localQuery, setLocalQuery] = useState("");
  const query = searchValue ?? localQuery;

  useEffect(() => {
    const read = () => setHash(window.location.hash || "");
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [pathname]);

  function updateQuery(q: string) {
    if (onSearch) onSearch(q);
    else setLocalQuery(q);
  }

  function submitSearch() {
    const q = query.trim();
    router.push(q ? `/categoria/tabacaria?q=${encodeURIComponent(q)}` : "/categoria/tabacaria");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border-soft bg-bg/90 backdrop-blur-md">
      <div className="flex h-[var(--header-h)] w-full items-center gap-3 px-4 md:gap-6 md:px-6">
        <button
          type="button"
          className="md:hidden -ml-1 rounded-lg p-2 text-ink hover:bg-surface"
          aria-label="Abrir menu"
          onClick={() => setOpen((v) => !v)}
        >
          <MenuIcon />
        </button>

        <Logo size="sm" />

        <nav className="ml-4 hidden items-center gap-6 md:flex">
          {nav.map((item) => {
            const active = item.isActive(pathname, hash);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  const nextHash = item.href.includes("#")
                    ? `#${item.href.split("#")[1]}`
                    : "";
                  setHash(nextHash);
                }}
                className={`text-sm transition-colors ${navLinkClass(active)}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 md:gap-3">
          {showSearch && (
            <label className="relative hidden w-56 lg:block xl:w-72">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                <SearchIcon />
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => updateQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitSearch();
                  }
                }}
                placeholder="Buscar..."
                className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted"
              />
            </label>
          )}

          {ready && user ? (
            <div className="flex items-center gap-1">
              <Link
                href="/conta"
                className={`rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-surface ${
                  pathname.startsWith("/conta")
                    ? "font-semibold text-gold"
                    : "text-muted hover:text-ink"
                }`}
              >
                Minha conta
              </Link>
              <button
                type="button"
                onClick={() => {
                  void logout().then(() => {
                    window.location.assign("/");
                  });
                }}
                className="hidden rounded-lg px-2.5 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-gold sm:inline-flex"
              >
                Sair
              </button>
            </div>
          ) : ready ? (
            <Link
              href="/entrar"
              className={`inline-flex rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-surface ${
                pathname.startsWith("/entrar") || pathname.startsWith("/criar-conta")
                  ? "font-semibold text-gold"
                  : "text-muted hover:text-ink"
              }`}
            >
              Entrar
            </Link>
          ) : (
            <Link
              href="/entrar"
              className="inline-flex rounded-lg px-2.5 py-2 text-sm text-muted transition-colors hover:bg-surface"
            >
              Entrar
            </Link>
          )}

          <a
            href="/carrinho"
            className="relative z-10 rounded-lg p-2 text-gold transition-colors hover:bg-surface"
            aria-label={`Carrinho com ${count} itens`}
            onClick={(e) => {
              e.preventDefault();
              window.location.assign("/carrinho");
            }}
          >
            <CartIcon />
            {count > 0 && (
              <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-black">
                {count}
              </span>
            )}
          </a>
        </div>
      </div>

      {open && (
        <div className="border-t border-border-soft bg-bg-elevated px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {nav.map((item) => {
              const active = item.isActive(pathname, hash);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    const nextHash = item.href.includes("#")
                      ? `#${item.href.split("#")[1]}`
                      : "";
                    setHash(nextHash);
                    setOpen(false);
                  }}
                  className={`rounded-lg px-3 py-2.5 text-sm hover:bg-surface ${navLinkClass(active)}`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/categoria/lazer"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm text-gold hover:bg-surface"
            >
              Cardápio · Espetinhos
            </Link>
            {ready && user ? (
              <>
                <Link
                  href="/conta"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-surface"
                >
                  Minha conta
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    void logout().then(() => router.push("/"));
                  }}
                  className="rounded-lg px-3 py-2.5 text-left text-sm text-muted hover:bg-surface hover:text-gold"
                >
                  Sair
                </button>
              </>
            ) : (
              <Link
                href="/entrar"
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm text-gold hover:bg-surface"
              >
                Entrar
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3-3" strokeLinecap="round" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 7h15l-1.5 9h-12L6 7z" strokeLinejoin="round" />
      <path d="M6 7l-1-3H2" strokeLinecap="round" />
      <circle cx="9" cy="20" r="1.2" fill="currentColor" />
      <circle cx="17" cy="20" r="1.2" fill="currentColor" />
    </svg>
  );
}
