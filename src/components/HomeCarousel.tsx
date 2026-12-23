"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";

const W = 1672;
const H = 941;

type Hit = {
  href: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

const SLIDES = [
  {
    src: "/images/home/hero-slide-1.png",
    alt: "Fogo na Seda — Tudo para o seu rolê",
    hits: [
      { href: "/", label: "Fogo na Seda", x: 63, y: 16, w: 220, h: 62 },
      { href: "/", label: "Início", x: 460, y: 20, w: 92, h: 52 },
      { href: "/categoria/tabacaria", label: "Produtos", x: 560, y: 28, w: 110, h: 40 },
      { href: "/categoria/tabacaria", label: "Marcas", x: 690, y: 28, w: 90, h: 40 },
      { href: "/categoria/tabacaria", label: "Promoções", x: 792, y: 28, w: 110, h: 40 },
      { href: "/conta", label: "Contato", x: 920, y: 28, w: 90, h: 40 },
      { href: "/entrar", label: "Conta", x: 1468, y: 22, w: 48, h: 48 },
      { href: "/carrinho", label: "Carrinho", x: 1548, y: 22, w: 56, h: 48 },
      { href: "/categoria/tabacaria", label: "Ver Produtos", x: 82, y: 482, w: 257, h: 57 },
      { href: "/categoria/tabacaria", label: "Promoções", x: 345, y: 482, w: 243, h: 57 },
      { href: "/categoria/tabacaria", label: "Ver todas", x: 1470, y: 678, w: 150, h: 36 },
      { href: "/categoria/tabacaria", label: "Tabacos", x: 68, y: 732, w: 238, h: 168 },
      { href: "/categoria/tabacaria", label: "Sedas", x: 336, y: 732, w: 231, h: 168 },
      { href: "/categoria/tabacaria", label: "Narguilés", x: 597, y: 732, w: 230, h: 168 },
      { href: "/categoria/eletronicos", label: "Vapes", x: 857, y: 732, w: 230, h: 168 },
      { href: "/categoria/tabacaria", label: "Acessórios", x: 1117, y: 732, w: 231, h: 168 },
      { href: "/categoria/tabacaria", label: "Essências", x: 1378, y: 732, w: 230, h: 168 },
    ] satisfies Hit[],
    search: { x: 1120, y: 22, w: 335, h: 40 },
  },
  {
    src: "/images/home/hero-slide-2.png",
    alt: "Fogo na Seda — Tabacaria",
    hits: [
      { href: "/", label: "Fogo na Seda", x: 65, y: 14, w: 210, h: 76 },
      { href: "/", label: "Início", x: 430, y: 28, w: 80, h: 40 },
      { href: "/categoria/tabacaria", label: "Produtos", x: 520, y: 28, w: 120, h: 40 },
      { href: "/categoria/tabacaria", label: "Promoções", x: 660, y: 28, w: 120, h: 40 },
      { href: "/#loja", label: "Sobre", x: 800, y: 28, w: 80, h: 40 },
      { href: "/entrar", label: "Conta", x: 1470, y: 22, w: 48, h: 48 },
      { href: "/carrinho", label: "Carrinho", x: 1548, y: 22, w: 56, h: 48 },
      { href: "/categoria/tabacaria", label: "Ver Produtos", x: 113, y: 500, w: 280, h: 60 },
      { href: "/categoria/tabacaria", label: "Tabacos", x: 55, y: 687, w: 357, h: 110 },
      { href: "/categoria/tabacaria", label: "Sedas", x: 457, y: 687, w: 357, h: 110 },
      { href: "/categoria/tabacaria", label: "Bongs", x: 859, y: 687, w: 356, h: 110 },
      { href: "/categoria/tabacaria", label: "Acessórios", x: 1260, y: 687, w: 356, h: 110 },
    ] satisfies Hit[],
    search: { x: 1023, y: 22, w: 420, h: 40 },
  },
];

function pct(n: number, total: number) {
  return `${(n / total) * 100}%`;
}

function boxStyle(x: number, y: number, w: number, h: number): CSSProperties {
  return {
    left: pct(x, W),
    top: pct(y, H),
    width: pct(w, W),
    height: pct(h, H),
  };
}

export function HomeCarousel() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [query, setQuery] = useState("");
  const drag = useRef({ active: false, startX: 0, moved: false });
  const suppressClick = useRef(false);

  function go(next: number) {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, next));
    setIndex(clamped);
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    drag.current = { active: true, startX: e.clientX, moved: false };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current.active) return;
    if (Math.abs(e.clientX - drag.current.startX) > 8) drag.current.moved = true;
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    const moved = drag.current.moved;
    drag.current.active = false;
    drag.current.moved = false;
    if (moved) suppressClick.current = true;
    if (dx <= -40) go(index + 1);
    else if (dx >= 40) go(index - 1);
  }

  const slide = SLIDES[index];

  return (
    <div className="home-root home-root-bleed">
      <h1 className="home-sr">Fogo na Seda</h1>
      <div
        className="home-carousel"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onPointerCancel={() => {
          drag.current.active = false;
        }}
      >
        <div
          className="home-carousel-track"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {SLIDES.map((item, slideIndex) => (
            <div className="home-carousel-slide" key={item.src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt={item.alt}
                width={W}
                height={H}
                draggable={false}
              />
              {slideIndex === index
                ? item.hits.map((hit) => (
                    <Link
                      key={`${hit.label}-${hit.x}-${hit.y}`}
                      href={hit.href}
                      className="home-hitbox"
                      style={boxStyle(hit.x, hit.y, hit.w, hit.h)}
                      aria-label={hit.label}
                      onClick={(e) => {
                        if (suppressClick.current) {
                          e.preventDefault();
                          suppressClick.current = false;
                        }
                      }}
                    />
                  ))
                : null}
              {slideIndex === index ? (
                <form
                  className="home-hitbox home-search-hit"
                  style={boxStyle(item.search.x, item.search.y, item.search.w, item.search.h)}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const q = query.trim();
                    router.push(
                      q
                        ? `/categoria/tabacaria?q=${encodeURIComponent(q)}`
                        : "/categoria/tabacaria",
                    );
                  }}
                >
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Buscar produtos"
                  />
                </form>
              ) : null}
            </div>
          ))}
        </div>

        <div
          className={`home-carousel-tabs${index === 1 ? " is-over-slide2" : ""}`}
          aria-label="Carrossel"
        >
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              type="button"
              className={i === index || (i === 2 && index === 1) ? "is-active" : ""}
              aria-label={`Imagem ${Math.min(i + 1, 2)}`}
              aria-current={i === Math.min(index, 1) && i < 2}
              onClick={() => go(Math.min(i, 1))}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
