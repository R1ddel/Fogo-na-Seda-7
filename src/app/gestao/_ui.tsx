"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode, type SVGProps } from "react";
import { formatBRL } from "@/data/products";
import "./gestao.css";

export const STATUS_LABEL: Record<string, string> = {
  novo: "Novo",
  preparando: "Preparando",
  saiu: "Saiu",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export function statusClass(status: string) {
  switch (status) {
    case "novo":
      return "bg-gold/15 text-gold border-gold/30";
    case "preparando":
      return "bg-sky-500/15 text-sky-300 border-sky-500/30";
    case "saiu":
      return "bg-violet-500/15 text-violet-300 border-violet-500/30";
    case "entregue":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    case "cancelado":
      return "bg-red-500/15 text-red-300 border-red-500/30";
    default:
      return "bg-white/5 text-muted border-border";
  }
}

export function overviewStatusClass(status: string) {
  switch (status) {
    case "novo":
      return "gestao-status";
    case "preparando":
      return "gestao-status is-preparando";
    case "saiu":
      return "gestao-status is-saiu";
    case "entregue":
      return "gestao-status is-entregue";
    case "cancelado":
      return "gestao-status is-cancelado";
    default:
      return "gestao-status";
  }
}

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

export const Icons = {
  grid: (p: IconProps) => (
    <Icon {...p}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" />
    </Icon>
  ),
  cart: (p: IconProps) => (
    <Icon {...p}>
      <path d="M3 5h2l1.6 9.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L20 8H7" />
      <circle cx="9.5" cy="19.5" r="1.2" />
      <circle cx="17" cy="19.5" r="1.2" />
    </Icon>
  ),
  box: (p: IconProps) => (
    <Icon {...p}>
      <path d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3Z" />
      <path d="M12 12 20 7.5M12 12v9M12 12 4 7.5" />
    </Icon>
  ),
  users: (p: IconProps) => (
    <Icon {...p}>
      <path d="M16 19v-1.2A3.3 3.3 0 0 0 12.7 14.5H7.3A3.3 3.3 0 0 0 4 17.8V19" />
      <circle cx="10" cy="8.5" r="3" />
      <path d="M20 19v-1.1a2.8 2.8 0 0 0-2-2.7" />
      <path d="M16.5 5.6a3 3 0 0 1 0 5.8" />
    </Icon>
  ),
  chart: (p: IconProps) => (
    <Icon {...p}>
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M8 15v-3" />
      <path d="M12 15V9" />
      <path d="M16 15v-6" />
      <path d="M14 7l3-3 3 2" />
    </Icon>
  ),
  cloudUp: (p: IconProps) => (
    <Icon {...p}>
      <path d="M7.5 18H7a4 4 0 0 1-.3-8 5.5 5.5 0 0 1 10.6 1.5A3.5 3.5 0 0 1 17.5 18h-2" />
      <path d="M12 16V9" />
      <path d="M9.5 11.5 12 9l2.5 2.5" />
    </Icon>
  ),
  layers: (p: IconProps) => (
    <Icon {...p}>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 16 9 5 9-5" />
    </Icon>
  ),
  trend: (p: IconProps) => (
    <Icon {...p}>
      <path d="M4 17 10 11l4 4 6-7" />
      <path d="M15 8h5v5" />
    </Icon>
  ),
  wallet: (p: IconProps) => (
    <Icon {...p}>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" />
      <circle cx="16.5" cy="14.5" r="1.2" />
    </Icon>
  ),
  bag: (p: IconProps) => (
    <Icon {...p}>
      <path d="M6.5 9h11l-.8 9.2a2 2 0 0 1-2 1.8H9.3a2 2 0 0 1-2-1.8L6.5 9Z" />
      <path d="M9 9V7.5a3 3 0 0 1 6 0V9" />
    </Icon>
  ),
  bell: (p: IconProps) => (
    <Icon {...p}>
      <path d="M7 10a5 5 0 0 1 10 0c0 4 1.5 5.5 1.5 5.5H5.5S7 14 7 10Z" />
      <path d="M10 18.5a2 2 0 0 0 4 3" />
    </Icon>
  ),
  user: (p: IconProps) => (
    <Icon {...p}>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 19a6.5 6.5 0 0 1 13 0" />
    </Icon>
  ),
  tag: (p: IconProps) => (
    <Icon {...p}>
      <path d="M3 12.5V5.8A1.8 1.8 0 0 1 4.8 4h6.7L20 12.5 12.5 20 3 12.5Z" />
      <circle cx="8" cy="8" r="1.1" />
    </Icon>
  ),
  external: (p: IconProps) => (
    <Icon {...p}>
      <path d="M14 5h5v5" />
      <path d="M10 14 19 5" />
      <path d="M17 13.5V18a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 4 18V8A1.5 1.5 0 0 1 5.5 6.5H10" />
    </Icon>
  ),
  logout: (p: IconProps) => (
    <Icon {...p}>
      <path d="M10 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H10" />
      <path d="M14 8l4 4-4 4" />
      <path d="M18 12H10" />
    </Icon>
  ),
  flame: (p: IconProps) => (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden {...p}>
      <path d="M16 3c1.2 4.2-1.4 6.8-1.4 10.2 0 2.4 1.5 3.8 1.5 3.8S13 15.2 13 12.4C13 8.6 15 5.6 16 3zm0 26c-5.5 0-9-3.8-9-9.2 0-4.2 2.6-7.2 5.2-9.6.4 3.2 2.4 5.2 4 6.6 1.5-1.4 3.4-3.5 3.8-6.8C22.6 12.4 25 15.4 25 19.8 25 25.2 21.5 29 16 29z" />
    </svg>
  ),
  doc: (p: IconProps) => (
    <Icon {...p}>
      <path d="M7 4.5h7.5L18.5 9v10.5A1.5 1.5 0 0 1 17 21H7a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 7 4.5Z" />
      <path d="M14.5 4.5V9h4.5" />
      <path d="M9 13h6" />
      <path d="M9 16.5h4" />
    </Icon>
  ),
  check: (p: IconProps) => (
    <Icon {...p}>
      <path d="m5 12.5 4.2 4.2L19 7" />
    </Icon>
  ),
  calendar: (p: IconProps) => (
    <Icon {...p}>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path d="M8 3.5v4" />
      <path d="M16 3.5v4" />
      <path d="M4 10h16" />
    </Icon>
  ),
  chef: (p: IconProps) => (
    <Icon {...p}>
      <path d="M8 14h8v5.5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19.5V14Z" />
      <path d="M7.5 14c-1.8-.3-3-1.7-3-3.5A3.5 3.5 0 0 1 10.2 7a4 4 0 0 1 7.6 0A3.5 3.5 0 0 1 19.5 10.5c0 1.8-1.2 3.2-3 3.5" />
    </Icon>
  ),
  bike: (p: IconProps) => (
    <Icon {...p}>
      <circle cx="6.5" cy="16.5" r="2.8" />
      <circle cx="17.5" cy="16.5" r="2.8" />
      <path d="M6.5 16.5 10 9.5h4.5l2.5 4.5H17" />
      <path d="M10 9.5 8 13.5h5" />
      <path d="M13.5 6.5h2" />
    </Icon>
  ),
  checkCircle: (p: IconProps) => (
    <Icon {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.2 2.4 2.4 4.6-4.8" />
    </Icon>
  ),
  xCircle: (p: IconProps) => (
    <Icon {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m9.2 9.2 5.6 5.6" />
      <path d="m14.8 9.2-5.6 5.6" />
    </Icon>
  ),
  whatsapp: (p: IconProps) => (
    <Icon {...p}>
      <path d="M12 4.5a7.5 7.5 0 0 0-6.5 11.2L4.5 19.5l3.9-1A7.5 7.5 0 1 0 12 4.5Z" />
      <path d="M9.3 9.6c.2-.4.4-.4.6-.4h.4c.2 0 .3 0 .5.4l.6 1.4c.1.2 0 .4-.1.6l-.4.5c-.1.1-.1.3 0 .4.4.7 1.1 1.3 1.8 1.7.2.1.3.1.5 0l.6-.4c.2-.1.4-.1.5 0l1.3.7c.2.1.3.3.3.5v.4c0 .2 0 .4-.4.6-.4.2-.9.4-1.4.4A6 6 0 0 1 9 11c0-.5.1-1 .3-1.4Z" />
    </Icon>
  ),
  pin: (p: IconProps) => (
    <Icon {...p}>
      <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z" />
      <circle cx="12" cy="11" r="2.2" />
    </Icon>
  ),
  card: (p: IconProps) => (
    <Icon {...p}>
      <rect x="3.5" y="6" width="17" height="12" rx="2" />
      <path d="M3.5 10h17" />
      <path d="M7.5 14h3" />
    </Icon>
  ),
  pulse: (p: IconProps) => (
    <Icon {...p}>
      <path d="M3 12h3.2l2-5 3.5 10 2.3-5H21" />
    </Icon>
  ),
  skewer: (p: IconProps) => (
    <Icon {...p}>
      <path d="m5 19 9-9" />
      <path d="m11.5 7.5 2 2" />
      <path d="m9 10l2 2" />
      <path d="m14 5 5 5" />
      <circle cx="16.5" cy="7.5" r="1.2" />
    </Icon>
  ),
  drink: (p: IconProps) => (
    <Icon {...p}>
      <path d="M8 5h8l-.8 14.2A1.5 1.5 0 0 1 13.7 20.5h-3.4a1.5 1.5 0 0 1-1.5-1.3L8 5Z" />
      <path d="M8.5 9h7" />
    </Icon>
  ),
  package: (p: IconProps) => (
    <Icon {...p}>
      <path d="M12 3.5 20 8v8l-8 4.5L4 16V8l8-4.5Z" />
      <path d="M12 12 20 8" />
      <path d="M12 12v8.5" />
      <path d="M12 12 4 8" />
    </Icon>
  ),
  search: (p: IconProps) => (
    <Icon {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </Icon>
  ),
  pencil: (p: IconProps) => (
    <Icon {...p}>
      <path d="M13.5 5.5 18.5 10.5" />
      <path d="M5 19.5 6.2 14.8 15.8 5.2a2.1 2.1 0 0 1 3 3L9.2 17.8 4.5 19Z" />
    </Icon>
  ),
  chevronDown: (p: IconProps) => (
    <Icon {...p}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  ),
  chevronUp: (p: IconProps) => (
    <Icon {...p}>
      <path d="m6 15 6-6 6 6" />
    </Icon>
  ),
  drop: (p: IconProps) => (
    <Icon {...p}>
      <path d="M12 3.5S7 9.2 7 13.2a5 5 0 0 0 10 0C17 9.2 12 3.5 12 3.5Z" />
    </Icon>
  ),
  plug: (p: IconProps) => (
    <Icon {...p}>
      <path d="M9 3.5v5" />
      <path d="M15 3.5v5" />
      <path d="M7.5 8.5h9v3.2A4.5 4.5 0 0 1 12 16.2 4.5 4.5 0 0 1 7.5 11.7V8.5Z" />
      <path d="M12 16.2V20.5" />
    </Icon>
  ),
  device: (p: IconProps) => (
    <Icon {...p}>
      <rect x="8" y="3.5" width="8" height="17" rx="2.5" />
      <path d="M11 6.5h2" />
    </Icon>
  ),
  phone: (p: IconProps) => (
    <Icon {...p}>
      <path d="M7.5 4.5h3.2l1 3.2-1.8 1.2a11 11 0 0 0 5.2 5.2l1.2-1.8 3.2 1v3.1a1.5 1.5 0 0 1-1.5 1.6A14.5 14.5 0 0 1 4 6a1.5 1.5 0 0 1 1.6-1.5h1.9Z" />
    </Icon>
  ),
  mail: (p: IconProps) => (
    <Icon {...p}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4.5 7.5 7.5 5.5 7.5-5.5" />
    </Icon>
  ),
  arrowUpRight: (p: IconProps) => (
    <Icon {...p}>
      <path d="M7 17 17 7" />
      <path d="M9 7h8v8" />
    </Icon>
  ),
  arrowDownRight: (p: IconProps) => (
    <Icon {...p}>
      <path d="M7 7 17 17" />
      <path d="M9 17h8V9" />
    </Icon>
  ),
  scales: (p: IconProps) => (
    <Icon {...p}>
      <path d="M12 4v16" />
      <path d="M7 8h10" />
      <path d="M7 8 4.5 14a3 3 0 0 0 5 0L7 8Z" />
      <path d="m17 8 2.5 6a3 3 0 0 1-5 0L17 8Z" />
      <path d="M8 20h8" />
    </Icon>
  ),
  bars: (p: IconProps) => (
    <Icon {...p}>
      <path d="M4 19V10" />
      <path d="M10 19V5" />
      <path d="M16 19v-7" />
      <path d="M20 19H3" />
    </Icon>
  ),
  docPlus: (p: IconProps) => (
    <Icon {...p}>
      <path d="M8 4.5h5.5L17.5 8.5v11A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 8 4.5Z" />
      <path d="M13.5 4.5V8.5H17.5" />
      <path d="M12 12v5" />
      <path d="M9.5 14.5h5" />
    </Icon>
  ),
  eye: (p: IconProps) => (
    <Icon {...p}>
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </Icon>
  ),
  download: (p: IconProps) => (
    <Icon {...p}>
      <path d="M12 4v10" />
      <path d="m8.5 10.5 3.5 3.5 3.5-3.5" />
      <path d="M5 18.5h14" />
    </Icon>
  ),
  folder: (p: IconProps) => (
    <Icon {...p}>
      <path d="M3.5 8.5V7A1.5 1.5 0 0 1 5 5.5h4.2L11 7.5h8A1.5 1.5 0 0 1 20.5 9v8.5A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-9Z" />
    </Icon>
  ),
  info: (p: IconProps) => (
    <Icon {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 10.5V17" />
      <path d="M12 7.5h.01" />
    </Icon>
  ),
  uploadTray: (p: IconProps) => (
    <Icon {...p}>
      <path d="M12 14V5" />
      <path d="m8.5 8.5 3.5-3.5 3.5 3.5" />
      <path d="M5 14.5v3A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5v-3" />
    </Icon>
  ),
};

const NAV = [
  { href: "/gestao", label: "Visão geral", exact: true, icon: Icons.grid },
  { href: "/gestao/pedidos", label: "Pedidos", icon: Icons.cart },
  { href: "/gestao/estoque", label: "Estoque", icon: Icons.box },
  { href: "/gestao/clientes", label: "Clientes", icon: Icons.users },
  { href: "/gestao/financeiro", label: "Financeiro", icon: Icons.chart },
  { href: "/gestao/upload", label: "Upload", icon: Icons.cloudUp },
];

export function KpiCard({
  label,
  value,
  hint,
  icon,
  glow = false,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  glow?: boolean;
}) {
  return (
    <div className={`gestao-kpi${glow ? " is-glow" : ""}`}>
      <div className="gestao-kpi-top">
        {icon ? <span className="gestao-icon-box">{icon}</span> : null}
        <p className="gestao-kpi-label">{label}</p>
      </div>
      <p className="gestao-kpi-value">{value}</p>
      {hint ? <p className="gestao-kpi-hint">{hint}</p> : null}
    </div>
  );
}

export function PanelCard({
  title,
  icon,
  action,
  children,
}: {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="gestao-panel">
      <div className="gestao-panel-head">
        <h2 className="gestao-panel-title">
          {icon ? <span className="gestao-icon-box">{icon}</span> : null}
          {title}
        </h2>
        {action}
      </div>
      <div className="gestao-panel-body">{children}</div>
    </section>
  );
}

export function GestaoShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/gestao/login", { cache: "no-store" });
        const data = (await res.json()) as { authenticated?: boolean };
        if (cancelled) return;
        if (!data.authenticated) {
          router.replace("/gestao/login");
          return;
        }
        setAuthed(true);
      } catch {
        if (!cancelled) router.replace("/gestao/login");
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function logout() {
    await fetch("/api/gestao/logout", { method: "POST" });
    router.replace("/gestao/login");
  }

  if (!ready || !authed) {
    return (
      <div className="gestao-root flex min-h-dvh items-center justify-center text-[var(--gestao-muted)]">
        Carregando painel…
      </div>
    );
  }

  return (
    <div className="gestao-root">
      <div className="gestao-shell">
        <aside className="gestao-aside">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/gestao/hookah-deco.png"
            alt=""
            className="gestao-aside-hookah"
          />
          <Link href="/gestao" className="gestao-brand">
            <span className="gestao-brand-flame">
              <Icons.flame />
            </span>
            <span className="gestao-brand-copy">
              <span className="gestao-brand-title">Fogo na Seda</span>
              <span className="gestao-brand-sub">Gestão da loja</span>
            </span>
          </Link>

          <nav className="gestao-nav">
            {NAV.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(item.href + "/");
              const IconCmp = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`gestao-nav-link${active ? " is-active" : ""}`}
                >
                  <IconCmp />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="gestao-aside-footer">
            <div className="gestao-aside-actions">
              <Link href="/" className="gestao-aside-action">
                <Icons.external />
                Ver loja
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className="gestao-aside-action"
              >
                <Icons.logout />
                Sair do painel
              </button>
            </div>
            <span className="gestao-n-badge" title="Admin">
              N
            </span>
          </div>
        </aside>

        <div className="gestao-main">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/gestao/gold-smoke.png"
            alt=""
            className="gestao-smoke"
          />
          <div className="gestao-main-inner">
            <header className="gestao-header">
              <div className="flex items-start justify-between gap-3">
                <div className="gestao-title-row">
                  <span className="gestao-title-bar" aria-hidden />
                  <div>
                    <h1 className="gestao-title">{title}</h1>
                    {subtitle ? (
                      <p className="gestao-subtitle">{subtitle}</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center gap-3 md:hidden">
                  <Link href="/" className="text-xs text-[var(--gestao-gold)]">
                    Loja
                  </Link>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="text-xs text-[var(--gestao-muted)]"
                  >
                    Sair
                  </button>
                </div>
              </div>
            </header>

            <div className="gestao-mobile-bar">
              {NAV.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname === item.href ||
                    pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`gestao-mobile-chip${active ? " is-active" : ""}`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>

            <main className="gestao-content">{children}</main>
          </div>
        </div>
      </div>
    </div>
  );
}

export function money(n: number) {
  return formatBRL(n);
}

export function shortId(id: string) {
  return id.replace(/^ord_/, "").slice(0, 10);
}
