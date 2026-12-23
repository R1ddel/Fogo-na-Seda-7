"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { useCart } from "@/context/CartContext";

type NavItem = {
  href: string;
  label: string;
  chevron?: boolean;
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
    chevron: true,
    isActive: (pathname, hash) =>
      pathname.startsWith("/categoria") ||
      pathname.startsWith("/produto") ||
      (pathname === "/" && hash === "#departamentos"),
  },
  {
    href: "/#destaques",
    label: "Promoções",
    isActive: (pathname, hash) =>
      pathname === "/" && hash === "#destaques",
  },
  {
    href: "/#loja",
    label: "Sobre",
    isActive: (pathname, hash) => pathname === "/" && hash === "#loja",
  },
];

export function Header({
  showSearch = false,
}: {
  showSearch?: boolean;
  onSearch?: (q: string) => void;
  searchValue?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const read = () => setHash(window.location.hash || "");
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [pathname]);

  function goSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/categoria/tabacaria?q=${encodeURIComponent(q)}` : "/categoria/tabacaria");
  }

  return (
    <header className="home-header">
      <div className="home-header-inner">
        <button
          type="button"
          className="home-header-menu"
          aria-label="Abrir menu"
          onClick={() => setOpen((v) => !v)}
        >
          <MenuIcon />
        </button>

        <Logo size="sm" />

        <nav className="home-nav">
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
                className={`home-nav-link${active ? " is-active" : ""}`}
              >
                {item.label}
                {item.chevron ? <ChevronIcon /> : null}
              </Link>
            );
          })}
        </nav>

        <div className="home-header-tools">
          {showSearch ? (
            <form className="home-search" onSubmit={goSearch}>
              <SearchIcon />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar produtos..."
                aria-label="Buscar produtos"
              />
            </form>
          ) : null}

          <Link href="/entrar" className="home-icon-btn" aria-label="Conta">
            <UserIcon />
          </Link>

          <a
            href="/carrinho"
            className="home-icon-btn home-cart-btn"
            aria-label={`Carrinho com ${count} itens`}
            onClick={(e) => {
              e.preventDefault();
              window.location.assign("/carrinho");
            }}
          >
            <CartIcon />
            <span className="home-cart-badge">{count}</span>
          </a>
        </div>
      </div>

      {open ? (
        <div className="home-header-drawer">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/entrar" onClick={() => setOpen(false)}>
            Conta
          </Link>
        </div>
      ) : null}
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

function UserIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55">
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 19.2c1.4-3 3.8-4.5 6.5-4.5s5.1 1.5 6.5 4.5" strokeLinecap="round" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55">
      <path d="M6 7h15l-1.5 9h-12L6 7z" strokeLinejoin="round" />
      <path d="M6 7 5 4H2" strokeLinecap="round" />
      <circle cx="9" cy="20" r="1.15" fill="currentColor" />
      <circle cx="17" cy="20" r="1.15" fill="currentColor" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
