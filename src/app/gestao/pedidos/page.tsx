"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  GestaoShell,
  Icons,
  STATUS_LABEL,
  money,
  overviewStatusClass,
  shortId,
} from "../_ui";

type Order = {
  id: string;
  createdAt: string;
  total: number;
  itemCount: number;
  fulfillment: string;
  payment: string;
  status: string;
  customerName: string;
  customerWhatsapp: string;
  customerStreet: string;
  customerNeighborhood: string;
  customerComplement: string;
  customerLat: number | null;
  customerLng: number | null;
  items: {
    productId?: string;
    name?: string;
    quantity?: number;
    price?: number;
  }[];
  user?: {
    name: string;
    email: string;
    phone: string;
    lat: number | null;
    lng: number | null;
  } | null;
};

const STATUSES = ["novo", "preparando", "saiu", "entregue", "cancelado"] as const;

const STATUS_ICON = {
  novo: Icons.tag,
  preparando: Icons.chef,
  saiu: Icons.bike,
  entregue: Icons.checkCircle,
  cancelado: Icons.xCircle,
} as const;

function itemLabel(item: {
  name?: string;
  productId?: string;
  quantity?: number;
}) {
  const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
  const name = (item.name || item.productId || "Produto").trim();
  return `${qty}× ${name}`;
}

function orderItemsSummary(items: Order["items"]) {
  if (!items?.length) return "Sem itens";
  return items.map(itemLabel).join(" · ");
}

function itemIcon(name?: string) {
  const n = (name || "").toLowerCase();
  if (
    n.includes("refri") ||
    n.includes("suco") ||
    n.includes("água") ||
    n.includes("agua") ||
    n.includes("lata") ||
    n.includes("bebida")
  ) {
    return Icons.drink;
  }
  if (
    n.includes("espetinho") ||
    n.includes("fraldinha") ||
    n.includes("coração") ||
    n.includes("coracao") ||
    n.includes("linguiça") ||
    n.includes("linguica") ||
    n.includes("queijo")
  ) {
    return Icons.skewer;
  }
  return Icons.bag;
}

export default function GestaoPedidosPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState("todos");

  const load = useCallback(async () => {
    const res = await fetch("/api/gestao/pedidos", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { orders?: Order[] };
    setOrders(data.orders ?? []);
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 7000);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  const visible = useMemo(
    () =>
      filter === "todos" ? orders : orders.filter((o) => o.status === filter),
    [orders, filter],
  );

  const current = orders.find((o) => o.id === selected) ?? visible[0] ?? null;

  async function setStatus(id: string, status: string) {
    const res = await fetch("/api/gestao/pedidos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) await load();
  }

  const mapsHref =
    current?.customerLat != null && current?.customerLng != null
      ? `https://www.google.com/maps?q=${current.customerLat},${current.customerLng}`
      : current?.customerStreet
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${current.customerStreet} ${current.customerNeighborhood}`,
          )}`
        : null;

  const address =
    [
      current?.customerStreet,
      current?.customerNeighborhood,
      current?.customerComplement,
    ]
      .filter(Boolean)
      .join(" · ") || "Sem endereço";

  return (
    <GestaoShell
      title="Pedidos"
      subtitle="Lista ao vivo dos checkouts da loja."
    >
      <div className="gestao-filter-row">
        {["todos", ...STATUSES].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`gestao-filter-pill${filter === s ? " is-active" : ""}`}
          >
            {s === "todos" ? "Todos" : STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      <div className="gestao-pedidos-grid">
        <section>
          <div className="gestao-pedidos-count">
            <span className="gestao-icon-box">
              <Icons.cart />
            </span>
            {visible.length} pedido{visible.length === 1 ? "" : "s"}
          </div>

          <div className="gestao-pedidos-list">
            {visible.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setSelected(o.id)}
                className={`gestao-order-btn${
                  current?.id === o.id ? " is-selected" : ""
                }`}
              >
                <span className="gestao-order-icon">
                  <Icons.bag />
                </span>
                <div className="gestao-order-main">
                  <p className="gestao-order-items">
                    {orderItemsSummary(o.items)}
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
              </button>
            ))}
            {!visible.length ? (
              <p className="gestao-empty">Sem pedidos neste filtro.</p>
            ) : null}
          </div>
        </section>

        <section className="gestao-detail">
          {!current ? (
            <p className="gestao-empty">Selecione um pedido.</p>
          ) : (
            <>
              <div className="gestao-detail-head">
                <h2 className="gestao-detail-title">
                  <span className="gestao-icon-box">
                    <Icons.doc />
                  </span>
                  Detalhe
                </h2>
                <span className="gestao-selected-badge">
                  <Icons.check />
                  Pedido selecionado
                </span>
              </div>

              <div className="gestao-detail-scroll">
                <p className="gestao-detail-summary">
                  {orderItemsSummary(current.items)}
                </p>
                <div className="gestao-detail-meta">
                  <span>
                    <Icons.calendar />
                    {new Date(current.createdAt).toLocaleString("pt-BR")}
                  </span>
                  <span className="gestao-detail-sep" aria-hidden>
                    |
                  </span>
                  <span>
                    <Icons.tag />
                    Código do pedido: {shortId(current.id)}
                  </span>
                </div>

                <div className="gestao-section">
                  <p className="gestao-section-label">
                    <Icons.package />
                    Itens do pedido
                  </p>
                  <div className="gestao-item-rows">
                    {current.items.map((item, idx) => {
                      const ItemIcon = itemIcon(item.name);
                      return (
                        <div
                          key={`${item.productId}-${idx}`}
                          className="gestao-item-row"
                        >
                          <div className="gestao-item-left">
                            <span className="gestao-icon-box">
                              <ItemIcon />
                            </span>
                            <span className="gestao-item-name">
                              {itemLabel(item)}
                            </span>
                          </div>
                          <span className="gestao-item-price">
                            {money((item.price || 0) * (item.quantity || 0))}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="gestao-total-bar">
                    <span>Total do pedido</span>
                    <strong>{money(current.total)}</strong>
                  </div>
                </div>

                <div className="gestao-section">
                  <p className="gestao-section-title">
                    <Icons.user />
                    Cliente
                  </p>
                  <div className="gestao-client-card">
                    <div className="gestao-client-row">
                      <Icons.whatsapp />
                      <span>
                        WhatsApp: {current.customerWhatsapp || "—"}
                      </span>
                    </div>
                    <div className="gestao-client-row">
                      <Icons.card />
                      <span className="min-w-0 truncate">
                        Conta:{" "}
                        {current.user?.email ||
                          current.customerName ||
                          "—"}
                      </span>
                    </div>
                    <div className="gestao-client-row">
                      <Icons.pin />
                      <span>
                        {address}
                        {mapsHref ? (
                          <>
                            {" · "}
                            <a
                              href={mapsHref}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Abrir no Maps
                            </a>
                          </>
                        ) : null}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="gestao-status-section">
                <p className="gestao-section-label">
                  <Icons.pulse />
                  Status do pedido
                </p>
                <div className="gestao-status-grid">
                  {STATUSES.map((s) => {
                    const StatusIcon = STATUS_ICON[s];
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => void setStatus(current.id, s)}
                        className={`gestao-status-btn${
                          current.status === s ? " is-active" : ""
                        }`}
                      >
                        <StatusIcon />
                        {STATUS_LABEL[s]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </GestaoShell>
  );
}
