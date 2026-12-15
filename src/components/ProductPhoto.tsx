import type { Product } from "@/data/products";

/** Dark/gold product photography placeholder */
export function ProductPhoto({
  product,
  className = "",
  large = false,
}: {
  product: Product;
  className?: string;
  large?: boolean;
}) {
  const accent = product.accent ?? "#e8b923";

  return (
    <div
      className={`product-photo relative overflow-hidden ${className}`}
      style={{
        background: `
          radial-gradient(circle at 32% 28%, ${accent}66, transparent 40%),
          radial-gradient(circle at 78% 18%, rgba(255, 220, 140, 0.12), transparent 28%),
          radial-gradient(circle at 70% 78%, rgba(0,0,0,0.7), transparent 48%),
          linear-gradient(155deg, #22170d 0%, #090909 52%, ${accent}33 100%)
        `,
      }}
    >
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(42deg, transparent, transparent 11px, rgba(232,185,35,0.035) 11px, rgba(232,185,35,0.035) 22px)",
        }}
      />
      <div className="product-photo-sheen" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
        <div className="relative">
          <div
            className="absolute left-1/2 top-1/2 -z-10 h-[140%] w-[140%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
            style={{ background: `${accent}33` }}
            aria-hidden
          />
          <Shape filter={product.filter} large={large} />
        </div>
        {!large && (
          <span className="max-w-[90%] truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-gold/55">
            {product.filter}
          </span>
        )}
      </div>
      <div className="product-photo-rim" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
    </div>
  );
}

function Shape({ filter, large }: { filter: string; large?: boolean }) {
  const size = large ? 72 : 44;
  const common = {
    width: size,
    height: size,
    className:
      "text-gold drop-shadow-[0_6px_24px_rgba(232,185,35,0.45)]",
    viewBox: "0 0 48 48",
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 1.55,
  };

  if (filter === "Espetinhos" || filter === "Combos") {
    return (
      <svg {...common}>
        <path d="M24 5v34" strokeLinecap="round" />
        <ellipse cx="24" cy="15" rx="9" ry="5.5" fill="currentColor" opacity="0.28" />
        <ellipse cx="24" cy="25" rx="9" ry="5.5" fill="currentColor" opacity="0.45" />
        <ellipse cx="24" cy="34" rx="7" ry="4" fill="currentColor" opacity="0.22" />
        <path d="M19 40h10" strokeLinecap="round" />
      </svg>
    );
  }
  if (filter === "Bebidas") {
    return (
      <svg {...common}>
        <path d="M16 9h16l-2.2 30H18.2L16 9z" />
        <path d="M18 18h12" opacity="0.45" />
        <path d="M19 28c2 3 8 3 10 0" opacity="0.55" />
        <circle cx="22" cy="24" r="1.4" fill="currentColor" />
        <circle cx="27" cy="31" r="1.1" fill="currentColor" />
      </svg>
    );
  }
  if (
    filter === "Dispositivos" ||
    filter === "Descartáveis" ||
    filter === "Pods" ||
    filter === "Acessórios"
  ) {
    return (
      <svg {...common}>
        <rect x="17" y="7" width="14" height="30" rx="5" />
        <path d="M21 12h6" strokeLinecap="round" />
        <circle cx="24" cy="28" r="2.4" fill="currentColor" />
        <path d="M20 36h8" opacity="0.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (
    filter === "Masculino" ||
    filter === "Feminino" ||
    filter === "Unissex" ||
    filter === "Kits"
  ) {
    return (
      <svg {...common}>
        <path
          d="M24 5c6.5 8.5 11 13 11 19.5a11 11 0 11-22 0C13 18 17.5 13.5 24 5z"
          fill="currentColor"
          opacity="0.22"
        />
        <path d="M24 9c5 6.5 8.2 10.2 8.2 15.2a8.2 8.2 0 11-16.4 0C15.8 19.2 19 15.5 24 9z" />
        <circle cx="24" cy="24" r="2.2" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="9" y="13" width="30" height="22" rx="4" />
      <path d="M13 19h22M13 26h14" strokeLinecap="round" opacity="0.7" />
      <circle cx="33" cy="26" r="2.6" fill="currentColor" />
      <path d="M15 33h10" opacity="0.35" strokeLinecap="round" />
    </svg>
  );
}
