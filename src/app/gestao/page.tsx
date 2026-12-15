"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  GestaoShell,
  Icons,
  KpiCard,
  PanelCard,
  STATUS_LABEL,
  money,
  overviewStatusClass,
  shortId,
} from "./_ui";

type Resumo = {
  kpis: {
    novos: number;
    abertos: number;
    clientes: number;
    estoqueBaixo: number;
    receita30d: number;
    despesas30d: number;
    saldo30d: number;
    pedidos30d: number;
  };
  recentOrders: {
    id: string;
    createdAt: string;
    total: number;
    status: string;
    customerName: string;
    itemsSummary?: string;
  }[];
};

export default function GestaoHomePage() {
  const [data, setData] = useState<Resumo | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/gestao/resumo", { cache: "no-store" });
    if (!res.ok) return;
    setData((await res.json()) as Resumo);
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 8000);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  const k = data?.kpis;
  const orders = data?.recentOrders ?? [];

  return (
    <GestaoShell
      title="Visão geral"
      subtitle="Operação ao vivo — atualiza a cada poucos segundos"
    >
      <div className="gestao-kpi-grid">
        <KpiCard
          label="Pedidos novos"
          value={String(k?.novos ?? "—")}
          icon={<Icons.cart />}
        />
        <KpiCard
          label="Em andamento"
          value={String(k?.abertos ?? "—")}
          icon={<Icons.layers />}
        />
        <KpiCard
          label="Receita 30 dias"
          value={k ? money(k.receita30d) : "—"}
          icon={<Icons.trend />}
          glow
        />
        <KpiCard
          label="Saldo 30 dias"
          value={k ? money(k.saldo30d) : "—"}
          icon={<Icons.wallet />}
          hint={
            k
              ? `Saídas ${money(k.despesas30d)} · ${k.pedidos30d} pedidos`
              : undefined
          }
        />
      </div>

      <div className="gestao-split">
        <PanelCard
          title="Pedidos recentes"
          icon={<Icons.cart />}
          action={
            <Link href="/gestao/pedidos" className="gestao-panel-action">
              Ver todos →
            </Link>
          }
        >
          <div className="gestao-order-list">
            {orders.map((o, idx) => (
              <Link
                key={o.id}
                href="/gestao/pedidos"
                className={`gestao-order${idx === 0 ? " is-featured" : ""}`}
              >
                <span className="gestao-order-icon">
                  <Icons.bag />
                </span>
                <div className="gestao-order-main">
                  <p className="gestao-order-items">
                    {o.itemsSummary || "Pedido"}
                  </p>
                  <div className="gestao-order-meta">
                    <span>
                      <Icons.user />
                      {o.customerName || "Cliente"} ·{" "}
                      {new Date(o.createdAt).toLocaleString("pt-BR")}
                    </span>
                    <span>
                      <Icons.tag />
                      cód. {shortId(o.id)}
                    </span>
                  </div>
                </div>
                <div className="gestao-order-side">
                  <p className="gestao-order-price">{money(o.total)}</p>
                  <span className={overviewStatusClass(o.status)}>
                    {STATUS_LABEL[o.status] || o.status}
                  </span>
                </div>
              </Link>
            ))}
            {!orders.length ? (
              <p className="gestao-empty">
                Nenhum pedido ainda. Finalize um checkout na loja.
              </p>
            ) : null}
          </div>
        </PanelCard>

        <PanelCard title="Alertas" icon={<Icons.bell />}>
          <div className="gestao-alert-list">
            <div className="gestao-alert is-glow">
              <span className="gestao-icon-box">
                <Icons.box />
              </span>
              <div className="gestao-alert-copy">
                <p className="gestao-alert-label">Estoque baixo</p>
                <p className="gestao-alert-value is-gold">
                  {k?.estoqueBaixo ?? "—"}
                </p>
              </div>
            </div>
            <div className="gestao-alert">
              <span className="gestao-icon-box">
                <Icons.users />
              </span>
              <div className="gestao-alert-copy">
                <p className="gestao-alert-label">Clientes cadastrados</p>
                <p className="gestao-alert-value">{k?.clientes ?? "—"}</p>
              </div>
            </div>
          </div>
        </PanelCard>
      </div>
    </GestaoShell>
  );
}
