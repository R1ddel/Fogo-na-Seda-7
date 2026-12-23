import Link from "next/link";
import { Header } from "@/components/Header";
import { HomeHeroCarousel } from "@/components/HomeHeroCarousel";
import { Logo } from "@/components/Logo";
import { formatBRL, getHighlights } from "@/data/products";

export default function HomePage() {
  const highlights = getHighlights().slice(0, 5);

  return (
    <div className="home-root">
      <Header showSearch />

      <HomeHeroCarousel />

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
