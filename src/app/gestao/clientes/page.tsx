"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { GestaoShell, Icons, money } from "../_ui";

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

function addressLabel(c: Customer) {
  return (
    [c.street, c.neighborhood, c.city].filter(Boolean).join(" · ") ||
    "Sem endereço"
  );
}

export default function GestaoClientesPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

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

  useEffect(() => {
    if (!visible.length) {
      setSelected(null);
      return;
    }
    if (!selected || !visible.some((c) => c.id === selected)) {
      setSelected(visible[0].id);
    }
  }, [visible, selected]);

  return (
    <GestaoShell
      title="Clientes"
      subtitle="Contas cadastradas e histórico resumido."
    >
      <label className="gestao-search">
        <Icons.search />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nome, e-mail ou telefone..."
        />
      </label>

      <section className="gestao-clientes-panel">
        <div className="gestao-clientes-count">
          <span className="gestao-icon-box">
            <Icons.users />
          </span>
          {visible.length} cliente{visible.length === 1 ? "" : "s"}
        </div>

        <div className="gestao-clientes-head">
          <span>Cliente</span>
          <span>Contato</span>
          <span style={{ textAlign: "center" }}>Pedidos</span>
          <span>Total</span>
          <span>Último</span>
        </div>

        <div className="gestao-clientes-list">
          {visible.map((c) => {
            const mapsHref =
              c.lat != null && c.lng != null
                ? `https://www.google.com/maps?q=${c.lat},${c.lng}`
                : null;
            return (
              <button
                key={c.id}
                type="button"
                className={`gestao-clientes-row${
                  selected === c.id ? " is-selected" : ""
                }`}
                onClick={() => setSelected(c.id)}
              >
                <div className="gestao-clientes-person">
                  <span className="gestao-clientes-person-icon">
                    <Icons.user />
                  </span>
                  <div className="min-w-0">
                    <p className="gestao-clientes-name">{c.name}</p>
                    <p className="gestao-clientes-addr">
                      <Icons.pin />
                      <span>
                        {addressLabel(c)}
                        {mapsHref ? (
                          <>
                            {" · "}
                            <a
                              href={mapsHref}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                            >
                              GPS
                            </a>
                          </>
                        ) : null}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="gestao-clientes-contact">
                  <span>
                    <Icons.phone />
                    {c.phone || "—"}
                  </span>
                  <span className="email">
                    <Icons.mail />
                    {c.email || "—"}
                  </span>
                </div>

                <div className="gestao-clientes-orders">{c.orderCount}</div>
                <div className="gestao-clientes-total">{money(c.spent)}</div>
                <div className="gestao-clientes-last">
                  {c.lastOrderAt
                    ? new Date(c.lastOrderAt).toLocaleString("pt-BR")
                    : "—"}
                </div>
              </button>
            );
          })}

          {!visible.length ? (
            <p className="gestao-empty">Nenhum cliente cadastrado ainda.</p>
          ) : null}
        </div>
      </section>
    </GestaoShell>
  );
}
