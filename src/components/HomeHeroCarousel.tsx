"use client";

import Link from "next/link";
import { useRef, useState, type PointerEvent } from "react";

const SLIDES = [
  {
    src: "/images/home/hero-slide-1-raw.png",
    alt: "Fogo na Seda",
    width: 1227,
    height: 440,
    cta: { left: "2.28%", top: "77.05%", width: "18.42%", height: "13.18%" },
  },
  {
    src: "/images/home/hero-slide-2-isqueiro.png",
    alt: "Fogo na Seda",
    width: 1232,
    height: 447,
    cta: { left: "0.08%", top: "69.80%", width: "17.53%", height: "12.53%" },
    promo: { left: "18.67%", top: "70.92%", width: "13.39%", height: "10.07%" },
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
        {index === 0 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="home-hero-title-art"
            src="/images/home/hero-title-fogo-seda.png"
            alt=""
            width={570}
            height={182}
            draggable={false}
          />
        ) : null}
        <Link
          href="/categoria/tabacaria"
          className="home-hero-cta-hit"
          style={slide.cta}
          onClick={(e) => {
            if (suppressClick.current) {
              e.preventDefault();
              suppressClick.current = false;
            }
          }}
        >
          ver produtos
        </Link>
        {"promo" in slide && slide.promo ? (
          <a
            href="#destaques"
            className="home-hero-cta-hit"
            style={slide.promo}
            onClick={(e) => {
              if (suppressClick.current) {
                e.preventDefault();
                suppressClick.current = false;
              }
            }}
          >
            Promoções
          </a>
        ) : null}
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
