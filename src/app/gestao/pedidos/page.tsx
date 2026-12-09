"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  GestaoShell,
  PanelCard,
  STATUS_LABEL,
  money,
  shortId,
  statusClass,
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
  items: { productId?: string; name?: string; quantity?: number; price?: number }[];
  user?: { name: string; email: string; phone: string; lat: number | null; lng: number | null } | null;
};

const STATUSES = ["novo", "preparando", "saiu", "entregue", "cancelado"] as const;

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
      filter === "todos"
        ? orders
        : orders.filter((o) => o.status === filter),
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

  return (
    <GestaoShell
      title="Pedidos"
      subtitle="Lista ao vivo dos checkouts da loja."
    >
      <div className="flex flex-wrap gap-2">
        {["todos", ...STATUSES].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              filter === s
                ? "bg-gold text-black"
                : "border border-border text-muted"
            }`}
          >
            {s === "todos" ? "Todos" : STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <PanelCard title={`${visible.length} pedidos`}>
          <div className="max-h-[70vh] space-y-2 overflow-auto pr-1">
            {visible.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setSelected(o.id)}
                className={`flex w-full items-start justify-between gap-3 rounded-xl border px-3 py-3 text-left ${
                  current?.id === o.id
                    ? "border-gold/50 bg-gold/10"
                    : "border-border bg-bg/30 hover:border-gold/30"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-ink">
                    {orderItemsSummary(o.items)}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {o.customerName || "Cliente"} ·{" "}
                    {new Date(o.createdAt).toLocaleString("pt-BR")}
                  </p>
                  <p className="mt-1 font-mono text-[10px] tracking-wide text-muted/70">
                    cód. {shortId(o.id)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-gold">{money(o.total)}</p>
                  <span
                    className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusClass(o.status)}`}
                  >
                    {STATUS_LABEL[o.status] || o.status}
                  </span>
                </div>
              </button>
            ))}
            {!visible.length ? (
              <p className="py-10 text-center text-sm text-muted">
                Sem pedidos neste filtro.
              </p>
            ) : null}
          </div>
        </PanelCard>

        <PanelCard title="Detalhe">
          {!current ? (
            <p className="text-sm text-muted">Selecione um pedido.</p>
          ) : (
            <div className="space-y-4 text-sm">
              <div>
                <p className="font-display text-lg font-bold leading-snug text-ink">
                  {orderItemsSummary(current.items)}
                </p>
                <p className="mt-1 text-muted">
                  {current.customerName || "Cliente"} ·{" "}
                  {new Date(current.createdAt).toLocaleString("pt-BR")}
                </p>
                <p className="mt-1 font-mono text-[11px] text-muted/70">
                  Código do pedido · {shortId(current.id)}
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                  Itens
                </p>
                <ul className="space-y-2">
                  {current.items.map((item, idx) => (
                    <li
                      key={`${item.productId}-${idx}`}
                      className="flex justify-between gap-3 rounded-lg border border-border/70 px-3 py-2"
                    >
                      <span className="font-semibold">
                        {itemLabel(item)}
                      </span>
                      <span className="text-gold">
                        {money((item.price || 0) * (item.quantity || 0))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-border bg-bg/40 p-3">
                <p className="font-semibold">{current.customerName || "Cliente"}</p>
                <p className="text-muted">
                  WhatsApp: {current.customerWhatsapp || "—"}
                </p>
                {current.user?.email ? (
                  <p className="text-muted">Conta: {current.user.email}</p>
                ) : null}
                <p className="mt-2 text-muted">
                  {[current.customerStreet, current.customerNeighborhood, current.customerComplement]
                    .filter(Boolean)
                    .join(" · ") || "Sem endereço"}
                </p>
                {mapsHref ? (
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block text-xs font-semibold text-gold"
                  >
                    Abrir no Maps
                  </a>
                ) : null}
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                  Status
                </p>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void setStatus(current.id, s)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        current.status === s
                          ? statusClass(s)
                          : "border-border text-muted hover:border-gold/40"
                      }`}
                    >
                      {STATUS_LABEL[s]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </PanelCard>
      </div>
    </GestaoShell>
  );
}
