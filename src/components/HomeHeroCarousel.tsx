"use client";

import Link from "next/link";
import { useRef, useState, type PointerEvent } from "react";

const SLIDES = [
  {
    kind: "isqueiro" as const,
    src: "/images/home/hero-bg-isqueiro.png",
    alt: "Isqueiro Fogo na Seda",
    width: 1918,
    height: 820,
  },
  {
    kind: "acessorios" as const,
    src: "/images/home/hero-slide-2-acessorios.png",
    alt: "Acessórios Fogo na Seda",
    width: 2132,
    height: 738,
  },
];

export function HomeHeroCarousel() {
  const [index, setIndex] = useState(0);
  const drag = useRef({ active: false, startX: 0, moved: false });
  const suppressClick = useRef(false);

  function go(next: number) {
    setIndex(Math.max(0, Math.min(SLIDES.length - 1, next)));
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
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

  function guardClick(e: { preventDefault: () => void }) {
    if (suppressClick.current) {
      e.preventDefault();
      suppressClick.current = false;
    }
  }

  const slide = SLIDES[index];

  return (
    <section className="home-hero home-hero-carousel">
      <h1 className="home-sr">Fogo na Seda</h1>
      <div
        className="home-hero-carousel-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onPointerCancel={() => {
          drag.current.active = false;
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="home-hero-art"
          src={slide.src}
          alt={slide.alt}
          width={slide.width}
          height={slide.height}
          draggable={false}
        />

        {slide.kind === "isqueiro" ? (
          <div className="home-hero-layer home-hero-layer-isqueiro">
            <p className="home-hero-kicker home-hero-kicker-line">
              TABACARIA COMPLETA
              <span aria-hidden />
            </p>
            <p className="home-hero-title home-hero-title-wide">
              <span>FOGO NA</span>
              <span className="is-gold">SEDA</span>
            </p>
            <p className="home-hero-lede home-hero-lede-plain">
              Tabacos, sedas, acessórios, essências, narguilés,
              <br />
              vapes e muito mais.
            </p>
            <div className="home-hero-actions">
              <Link
                href="/categoria/tabacaria"
                className="home-hero-btn home-hero-btn-gold"
                onClick={guardClick}
              >
                <BagIcon />
                Ver Produtos
                <ArrowIcon />
              </Link>
              <a href="#destaques" className="home-hero-btn home-hero-btn-ghost" onClick={guardClick}>
                <PercentIcon />
                Promoções
              </a>
            </div>
            <ul className="home-hero-seals">
              <li>
                <CardIcon />
                Pagamento Seguro
              </li>
              <li>
                <TruckIcon />
                Entrega Rápida
              </li>
              <li>
                <ShieldIcon />
                Qualidade Garantida
              </li>
            </ul>
          </div>
        ) : (
          <div className="home-hero-layer home-hero-layer-acessorios">
            <p className="home-hero-kicker home-hero-kicker-line">
              TABACARIA
              <span aria-hidden />
            </p>
            <p className="home-hero-title home-hero-title-acessorios">
              <span>TUDO PARA</span>
              <span>
                O SEU <span className="is-gold">ROLÊ</span>
              </span>
            </p>
            <p className="home-hero-lede home-hero-lede-acessorios">
              Sedas, piteiras, bongs, isqueiros, vapes
              <br />
              e muito mais.
            </p>
            <Link
              href="/categoria/tabacaria"
              className="home-hero-btn home-hero-btn-gold home-hero-btn-acessorios"
              onClick={guardClick}
            >
              Ver produtos
              <ArrowIcon />
            </Link>
          </div>
        )}

        <div className="home-hero-dots" aria-label="Carrossel">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              className={i === index ? "is-active" : ""}
              aria-label={`Imagem ${i + 1}`}
              onClick={() => go(i)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <path
        d="M3 8h9M8.5 4.5 12 8l-3.5 3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <path d="M3.2 5.2h9.6l-.7 8H3.9l-.7-8Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 5.2V4.3a2 2 0 0 1 4 0v.9" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function PercentIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <circle cx="5" cy="5" r="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="11" cy="11" r="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12.2 3.8 3.8 12.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function CardIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden>
      <rect x="2.2" y="4.5" width="15.6" height="11" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2.2 8h15.6" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden>
      <path
        d="M2.5 6h8.2v7.2H2.5zM10.7 8.2h3.4l2.4 2.4v2.6h-5.8V8.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="6" cy="14.6" r="1.3" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="14.2" cy="14.6" r="1.3" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden>
      <path
        d="M10 2.6 16.2 5v4.3c0 3.6-2.5 6.2-6.2 7.3-3.7-1.1-6.2-3.7-6.2-7.3V5L10 2.6Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="m7.2 10 1.8 1.8 3.8-3.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
