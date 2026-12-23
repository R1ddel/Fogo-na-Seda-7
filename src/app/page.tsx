import Link from "next/link";
import { Header } from "@/components/Header";
import { Logo } from "@/components/Logo";
import { formatBRL, getHighlights } from "@/data/products";

const CATS = [
  { label: "TABACOS", href: "/categoria/tabacaria", icon: "/images/home/icon-tabacos.png", w: 44, h: 50 },
  { label: "SEDAS", href: "/categoria/tabacaria", icon: "/images/home/icon-sedas.png", w: 58, h: 42 },
  { label: "BONGS", href: "/categoria/tabacaria", icon: "/images/home/icon-bongs.png", w: 38, h: 52 },
  { label: "ACESSÓRIOS", href: "/categoria/tabacaria", icon: "/images/home/icon-acessorios.png", w: 36, h: 50 },
];

export default function HomePage() {
  const highlights = getHighlights().slice(0, 5);

  return (
    <div className="home-root">
      <Header showSearch />

      <section className="home-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="home-hero-art"
          src="/images/hero/hero-abertura.png"
          alt=""
          width={1024}
          height={324}
        />
        <h1 className="home-sr">FOGO NA SEDA — Tabacaria</h1>
        <p className="home-sr">TABACARIA. TABACOS · SEDAS · ACESSÓRIOS E MUITO MAIS.</p>
        <Link href="/categoria/tabacaria" className="home-hero-cta-hit">
          VER PRODUTOS
        </Link>
      </section>

      <section id="departamentos" className="home-cats">
        {CATS.map((cat) => (
          <Link key={cat.label} href={cat.href} className="home-cat">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cat.icon} alt="" width={cat.w} height={cat.h} className="home-cat-icon" />
            <span className="home-cat-label">{cat.label}</span>
            <span className="home-cat-arrow" aria-hidden>
              →
            </span>
          </Link>
        ))}
      </section>

      <section id="destaques" className="home-destaques">
        <div className="home-destaques-head">
          <h2>DESTAQUES</h2>
          <Link href="/categoria/tabacaria">
            VER TODOS <span aria-hidden>→</span>
          </Link>
        </div>
        <div className="home-destaques-rail">
          {highlights.map((p) => (
            <Link key={p.id} href={`/produto/${p.id}`} className="home-hit">
              <span className="home-hit-photo">
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt={p.name} />
                ) : null}
              </span>
              <span className="home-hit-name">{p.name}</span>
              <span className="home-hit-price">{formatBRL(p.price)}</span>
            </Link>
          ))}
        </div>
      </section>

      <footer id="loja" className="home-footer">
        <Logo size="sm" />
        <p>Tabacos, sedas, bongs e acessórios. Retirada ou entrega.</p>
        <p>© {new Date().getFullYear()} Fogo na Seda · 18+ onde aplicável</p>
      </footer>
    </div>
  );
}
