"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { GestaoShell, PanelCard, money } from "../_ui";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  street: string;
  neighborhood: string;
  city: string;
  lat: number | null;
  lng: number | null;
  orderCount: number;
  spent: number;
  lastOrderAt: string | null;
};

export default function GestaoClientesPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/gestao/clientes", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { customers?: Customer[] };
    setCustomers(data.customers ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.email.toLowerCase().includes(query) ||
        c.phone.toLowerCase().includes(query),
    );
  }, [customers, q]);

  return (
    <GestaoShell
      title="Clientes"
      subtitle="Contas cadastradas e histórico resumido."
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar por nome, e-mail ou telefone…"
        className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-gold"
      />

      <PanelCard title={`${visible.length} clientes`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="pb-3 pr-3 font-semibold">Cliente</th>
                <th className="pb-3 pr-3 font-semibold">Contato</th>
                <th className="pb-3 pr-3 font-semibold">Pedidos</th>
                <th className="pb-3 pr-3 font-semibold">Total</th>
                <th className="pb-3 font-semibold">Último</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((c) => (
                <tr key={c.id} className="border-t border-border/70 align-top">
                  <td className="py-3 pr-3">
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-xs text-muted">
                      {[c.street, c.neighborhood, c.city]
                        .filter(Boolean)
                        .join(" · ") || "Sem endereço"}
                    </p>
                    {c.lat != null && c.lng != null ? (
                      <a
                        href={`https://www.google.com/maps?q=${c.lat},${c.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-gold"
                      >
                        GPS
                      </a>
                    ) : null}
                  </td>
                  <td className="py-3 pr-3">
                    <p>{c.phone || "—"}</p>
                    <p className="text-xs text-muted">{c.email}</p>
                  </td>
                  <td className="py-3 pr-3 font-semibold">{c.orderCount}</td>
                  <td className="py-3 pr-3 font-bold text-gold">
                    {money(c.spent)}
                  </td>
                  <td className="py-3 text-xs text-muted">
                    {c.lastOrderAt
                      ? new Date(c.lastOrderAt).toLocaleString("pt-BR")
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!visible.length ? (
            <p className="py-10 text-center text-sm text-muted">
              Nenhum cliente cadastrado ainda.
            </p>
          ) : null}
        </div>
      </PanelCard>
    </GestaoShell>
  );
}
