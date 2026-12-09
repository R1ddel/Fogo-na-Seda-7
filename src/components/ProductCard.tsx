"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { formatBRL, type Product } from "@/data/products";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { AgeBadge } from "./AgeBadge";
import { ProductPhoto } from "./ProductPhoto";

type Variant = "highlight" | "grid" | "menu" | "perfume";

export function ProductCard({
  product,
  variant = "grid",
}: {
  product: Product;
  variant?: Variant;
}) {
  const router = useRouter();
  const { addItem } = useCart();
  const { user, isFavorite, toggleFavorite } = useAuth();
  const favorited = isFavorite(product.id);
  const showAge = Boolean(product.ageRestricted);

  function onFavoriteClick(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      router.push("/entrar");
      return;
    }
    void toggleFavorite(product.id);
  }

  async function onAddToCart(e?: MouseEvent) {
    e?.preventDefault();
    e?.stopPropagation();
    await addItem(product.id, 1);
    // Hard navigation after persist so /carrinho always shows the item.
    window.location.assign("/carrinho");
  }

  if (variant === "highlight" || variant === "menu") {
    return (
      <article className="card-surface group relative flex flex-col">
        <Link
          href={`/produto/${product.id}`}
          className="card-media relative block aspect-[4/3] overflow-hidden"
        >
          <ProductPhoto product={product} className="h-full w-full" />
          {showAge ? (
            <AgeBadge className="absolute left-2 top-2 z-[1]" />
          ) : null}
          <button
            type="button"
            aria-label={favorited ? "Remover dos favoritos" : "Favoritar"}
            className={`absolute right-2 top-2 rounded-full bg-black/55 p-1.5 backdrop-blur-sm transition ${
              favorited ? "text-gold" : "text-white/70 hover:text-gold"
            }`}
            onClick={onFavoriteClick}
          >
            <HeartIcon filled={favorited} />
          </button>
        </Link>
        <div className="flex flex-1 items-end justify-between gap-2 p-3.5">
          <div className="min-w-0">
            <Link
              href={`/produto/${product.id}`}
              className="block truncate font-display text-sm font-semibold tracking-tight text-ink transition-colors hover:text-gold"
            >
              {product.name}
            </Link>
            <p className="mt-1 text-sm font-bold tabular-nums text-gold">
              {formatBRL(product.price)}
            </p>
          </div>
          <button
            type="button"
            aria-label={`Adicionar ${product.name}`}
            onClick={onAddToCart}
            className="btn-gold-pulse flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-lg font-bold text-black transition hover:bg-gold-bright"
          >
            +
          </button>
        </div>
      </article>
    );
  }

  if (variant === "perfume") {
    return (
      <article className="card-surface group flex flex-col">
        <Link
          href={`/produto/${product.id}`}
          className="card-media relative block aspect-square overflow-hidden"
        >
          <ProductPhoto product={product} className="h-full w-full" />
          {showAge ? (
            <AgeBadge className="absolute left-2 top-2 z-[1]" />
          ) : null}
          <button
            type="button"
            aria-label={favorited ? "Remover dos favoritos" : "Favoritar"}
            className={`absolute right-2 top-2 rounded-full bg-black/55 p-1.5 backdrop-blur-sm transition ${
              favorited ? "text-gold" : "text-white/70 hover:text-gold"
            }`}
            onClick={onFavoriteClick}
          >
            <HeartIcon filled={favorited} />
          </button>
        </Link>
        <div className="flex flex-1 flex-col gap-2 p-3.5">
          <div>
            <Link
              href={`/produto/${product.id}`}
              className="block font-display text-sm font-semibold leading-snug tracking-tight text-ink transition-colors hover:text-gold"
            >
              {product.name}
            </Link>
            {product.scent && (
              <p className="mt-0.5 text-xs text-muted">{product.scent}</p>
            )}
            <p className="mt-1.5 text-sm font-bold tabular-nums text-gold">
              {formatBRL(product.price)}
            </p>
          </div>
          <button
            type="button"
            onClick={onAddToCart}
            className="mt-auto w-full rounded-[var(--radius-sm)] bg-gold py-2.5 text-center text-xs font-bold tracking-wide text-black transition hover:bg-gold-bright"
          >
            Adicionar ›
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="card-surface group flex flex-col">
      <Link
        href={`/produto/${product.id}`}
        className="card-media relative block aspect-square overflow-hidden"
      >
        <ProductPhoto product={product} className="h-full w-full" />
        <button
          type="button"
          aria-label={favorited ? "Remover dos favoritos" : "Favoritar"}
          className={`absolute right-2 top-2 rounded-full bg-black/55 p-1.5 backdrop-blur-sm transition ${
            favorited ? "text-gold" : "text-white/70 hover:text-gold"
          }`}
          onClick={onFavoriteClick}
        >
          <HeartIcon filled={favorited} />
        </button>
        {showAge ? (
          <AgeBadge className="absolute left-2 top-2 z-[1]" />
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div>
          <Link
            href={`/produto/${product.id}`}
            className="block font-display text-sm font-semibold leading-snug tracking-tight text-ink transition-colors hover:text-gold"
          >
            {product.name}
          </Link>
          <p className="mt-1.5 text-sm font-bold tabular-nums text-gold">
            {formatBRL(product.price)}
          </p>
        </div>
        <Link
          href={`/produto/${product.id}`}
          className="mt-auto block w-full rounded-[var(--radius-sm)] bg-gold py-2.5 text-center text-xs font-bold tracking-wide text-black transition hover:bg-gold-bright"
        >
          Ver detalhes ›
        </Link>
      </div>
    </article>
  );
}

function HeartIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M12 20s-7-4.4-7-9.2A3.8 3.8 0 0112 8.2a3.8 3.8 0 017 2.6C19 15.6 12 20 12 20z" />
    </svg>
  );
}
