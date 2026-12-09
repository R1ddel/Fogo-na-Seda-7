"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { GestaoShell, PanelCard, money } from "../_ui";

type Product = {
  id: string;
  name: string;
  price: number;
  stock: number;
  department: string;
  filter: string;
  active: boolean;
};

export default function GestaoEstoquePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/gestao/estoque", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { products?: Product[] };
    setProducts(data.products ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.id.toLowerCase().includes(query) ||
        p.department.toLowerCase().includes(query),
    );
  }, [products, q]);

  async function patch(id: string, body: Record<string, unknown>) {
    setSaving(id);
    try {
      const res = await fetch("/api/gestao/estoque", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...body }),
      });
      if (res.ok) await load();
    } finally {
      setSaving(null);
    }
  }

  return (
    <GestaoShell
      title="Estoque"
      subtitle="Quantidades e preços alimentam a loja em tempo real."
    >
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar produto…"
          className="min-w-[220px] flex-1 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-gold"
        />
        <p className="text-xs text-muted">{visible.length} itens</p>
      </div>

      <PanelCard title="Catálogo">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="pb-3 pr-3 font-semibold">Produto</th>
                <th className="pb-3 pr-3 font-semibold">Preço</th>
                <th className="pb-3 pr-3 font-semibold">Estoque</th>
                <th className="pb-3 pr-3 font-semibold">Ajuste</th>
                <th className="pb-3 font-semibold">Ativo</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id} className="border-t border-border/70">
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-ink">{p.name}</p>
                    <p className="text-xs text-muted">
                      {p.department} · {p.filter}
                    </p>
                  </td>
                  <td className="py-3 pr-3">
                    <input
                      type="number"
                      step="0.01"
                      defaultValue={p.price}
                      key={`${p.id}-price-${p.price}`}
                      onBlur={(e) => {
                        const price = Number(e.target.value);
                        if (Number.isFinite(price) && price !== p.price) {
                          void patch(p.id, { price });
                        }
                      }}
                      className="w-24 rounded-lg border border-border bg-bg px-2 py-1.5"
                    />
                    <p className="mt-1 text-[11px] text-muted">{money(p.price)}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <span
                      className={`font-bold ${p.stock <= 5 ? "text-danger" : "text-gold"}`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={saving === p.id}
                        onClick={() => void patch(p.id, { delta: -1 })}
                        className="h-8 w-8 rounded-lg border border-border text-sm hover:border-gold"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        defaultValue={p.stock}
                        key={`${p.id}-stock-${p.stock}`}
                        onBlur={(e) => {
                          const stock = Math.floor(Number(e.target.value));
                          if (Number.isFinite(stock) && stock !== p.stock) {
                            void patch(p.id, { stock });
                          }
                        }}
                        className="w-16 rounded-lg border border-border bg-bg px-2 py-1.5 text-center"
                      />
                      <button
                        type="button"
                        disabled={saving === p.id}
                        onClick={() => void patch(p.id, { delta: 1 })}
                        className="h-8 w-8 rounded-lg border border-border text-sm hover:border-gold"
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => void patch(p.id, { active: !p.active })}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        p.active
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-white/5 text-muted"
                      }`}
                    >
                      {p.active ? "Ativo" : "Off"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PanelCard>
    </GestaoShell>
  );
}
