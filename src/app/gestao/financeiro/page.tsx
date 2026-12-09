"use client";

import { useCallback, useEffect, useState } from "react";
import { GestaoShell, KpiCard, PanelCard, money, shortId } from "../_ui";

type Expense = {
  id: string;
  created_at: string;
  description: string;
  amount: number;
  category: string;
  notes: string;
};

type Payload = {
  summary: {
    days: number;
    income: number;
    expense: number;
    balance: number;
    orderCount: number;
  };
  expenses: Expense[];
  incomeOrders: { id: string; createdAt: string; total: number; status: string }[];
};

export default function GestaoFinanceiroPage() {
  const [data, setData] = useState<Payload | null>(null);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("geral");

  const load = useCallback(async () => {
    const res = await fetch("/api/gestao/financeiro?days=30", {
      cache: "no-store",
    });
    if (!res.ok) return;
    setData((await res.json()) as Payload);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/gestao/financeiro", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description,
        amount: Number(amount),
        category,
      }),
    });
    if (res.ok) {
      setDescription("");
      setAmount("");
      await load();
    }
  }

  async function removeExpense(id: string) {
    await fetch("/api/gestao/financeiro", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await load();
  }

  const s = data?.summary;
  const maxBar = Math.max(s?.income || 1, s?.expense || 1);

  return (
    <GestaoShell
      title="Financeiro"
      subtitle="Entradas dos pedidos e saídas manuais / importadas."
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Entradas 30d" value={s ? money(s.income) : "—"} />
        <KpiCard label="Saídas 30d" value={s ? money(s.expense) : "—"} />
        <KpiCard label="Saldo 30d" value={s ? money(s.balance) : "—"} />
        <KpiCard
          label="Pedidos no período"
          value={String(s?.orderCount ?? "—")}
        />
      </div>

      <PanelCard title="Comparativo do período">
        <div className="space-y-3">
          <div>
            <div className="mb-1 flex justify-between text-xs text-muted">
              <span>Entradas</span>
              <span>{s ? money(s.income) : "—"}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-bg">
              <div
                className="h-full rounded-full bg-gold"
                style={{
                  width: `${Math.min(100, ((s?.income || 0) / maxBar) * 100)}%`,
                }}
              />
            </div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-muted">
              <span>Saídas</span>
              <span>{s ? money(s.expense) : "—"}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-bg">
              <div
                className="h-full rounded-full bg-white/30"
                style={{
                  width: `${Math.min(100, ((s?.expense || 0) / maxBar) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
      </PanelCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelCard title="Registrar despesa">
          <form onSubmit={(e) => void addExpense(e)} className="space-y-3">
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição"
              className="w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm outline-none focus:border-gold"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Valor"
                type="number"
                step="0.01"
                className="rounded-xl border border-border bg-bg px-3 py-2.5 text-sm outline-none focus:border-gold"
                required
              />
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Categoria"
                className="rounded-xl border border-border bg-bg px-3 py-2.5 text-sm outline-none focus:border-gold"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-gold px-4 py-2.5 text-sm font-bold text-black"
            >
              Adicionar saída
            </button>
          </form>
          <ul className="mt-5 max-h-80 space-y-2 overflow-auto">
            {(data?.expenses ?? []).map((e) => (
              <li
                key={e.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-semibold">{e.description}</p>
                  <p className="text-xs text-muted">
                    {e.category} ·{" "}
                    {new Date(e.created_at).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-ink">−{money(e.amount)}</p>
                  <button
                    type="button"
                    onClick={() => void removeExpense(e.id)}
                    className="text-[11px] text-muted hover:text-danger"
                  >
                    remover
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </PanelCard>

        <PanelCard title="Últimas entradas (pedidos)">
          <ul className="max-h-[28rem] space-y-2 overflow-auto">
            {(data?.incomeOrders ?? []).map((o) => (
              <li
                key={o.id}
                className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-semibold">#{shortId(o.id)}</p>
                  <p className="text-xs text-muted">
                    {new Date(o.createdAt).toLocaleString("pt-BR")} · {o.status}
                  </p>
                </div>
                <p className="font-bold text-gold">+{money(o.total)}</p>
              </li>
            ))}
            {!data?.incomeOrders?.length ? (
              <p className="py-8 text-center text-sm text-muted">
                Sem entradas no período.
              </p>
            ) : null}
          </ul>
        </PanelCard>
      </div>
    </GestaoShell>
  );
}
