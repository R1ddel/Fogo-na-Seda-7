"use client";

import { useCallback, useEffect, useState } from "react";
import { GestaoShell, Icons, money, shortId } from "../_ui";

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
  incomeOrders: {
    id: string;
    createdAt: string;
    total: number;
    status: string;
  }[];
};

type PixSettings = {
  pixKey: string;
  pixReceiverName: string;
  pixCity: string;
};

const CATEGORIES = [
  { value: "geral", label: "Geral" },
  { value: "compra", label: "Compra" },
  { value: "aluguel", label: "Aluguel" },
  { value: "embalagem", label: "Embalagem" },
  { value: "marketing", label: "Marketing" },
  { value: "outro", label: "Outro" },
];

export default function GestaoFinanceiroPage() {
  const [data, setData] = useState<Payload | null>(null);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("geral");
  const [pixForm, setPixForm] = useState<PixSettings>({
    pixKey: "",
    pixReceiverName: "",
    pixCity: "",
  });
  const [pixStatus, setPixStatus] = useState("");
  const [pixSaving, setPixSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/gestao/financeiro?days=30", {
      cache: "no-store",
    });
    if (!res.ok) return;
    setData((await res.json()) as Payload);
  }, []);

  const loadPix = useCallback(async () => {
    const res = await fetch("/api/gestao/pix", { cache: "no-store" });
    if (!res.ok) return;
    const json = (await res.json()) as { settings?: PixSettings };
    if (json.settings) {
      setPixForm({
        pixKey: json.settings.pixKey,
        pixReceiverName: json.settings.pixReceiverName,
        pixCity: json.settings.pixCity,
      });
    }
  }, []);

  useEffect(() => {
    void load();
    void loadPix();
  }, [load, loadPix]);

  async function savePix(e: React.FormEvent) {
    e.preventDefault();
    setPixSaving(true);
    setPixStatus("");
    try {
      const res = await fetch("/api/gestao/pix", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pixForm),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        settings?: PixSettings;
      };
      if (!res.ok || !json.ok) {
        setPixStatus(json.error || "Não foi possível salvar.");
        return;
      }
      if (json.settings) setPixForm(json.settings);
      setPixStatus("Chave PIX salva. Os próximos pedidos usam estes dados.");
    } catch {
      setPixStatus("Falha de conexão ao salvar.");
    } finally {
      setPixSaving(false);
    }
  }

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
  const maxBar = Math.max(s?.income || 1, s?.expense || 1, 1);
  const incomePct = Math.min(100, ((s?.income || 0) / maxBar) * 100);
  const expensePct = Math.min(100, ((s?.expense || 0) / maxBar) * 100);

  return (
    <GestaoShell
      title="Financeiro"
      subtitle="Entradas dos pedidos e saídas manuais / importadas"
    >
      <section className="gestao-fin-panel">
        <div className="gestao-fin-panel-head">
          <span className="gestao-icon-box">
            <Icons.wallet />
          </span>
          <div>
            <h2>PIX do estabelecimento</h2>
            <p>
              Chave estática usada no checkout da loja (QR + copia e cola). Sem
              gateway — o cliente paga direto na sua conta.
            </p>
          </div>
        </div>
        <form
          onSubmit={(e) => void savePix(e)}
          className="gestao-fin-form"
        >
          <div className="gestao-fin-field">
            <label htmlFor="pix-key">Chave PIX</label>
            <input
              id="pix-key"
              value={pixForm.pixKey}
              onChange={(e) =>
                setPixForm((f) => ({ ...f, pixKey: e.target.value }))
              }
              placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória"
              required
            />
          </div>
          <div className="gestao-fin-form-row">
            <div className="gestao-fin-field">
              <label htmlFor="pix-name">Nome do recebedor</label>
              <input
                id="pix-name"
                value={pixForm.pixReceiverName}
                onChange={(e) =>
                  setPixForm((f) => ({
                    ...f,
                    pixReceiverName: e.target.value,
                  }))
                }
                placeholder="Como aparece no app do banco"
                required
              />
            </div>
            <div className="gestao-fin-field">
              <label htmlFor="pix-city">Cidade (EMV)</label>
              <input
                id="pix-city"
                value={pixForm.pixCity}
                onChange={(e) =>
                  setPixForm((f) => ({ ...f, pixCity: e.target.value }))
                }
                placeholder="Ex.: Salvador"
                maxLength={15}
              />
            </div>
          </div>
          <button
            type="submit"
            className="gestao-fin-submit"
            disabled={pixSaving}
          >
            {pixSaving ? "Salvando…" : "Salvar chave PIX"}
          </button>
          {pixStatus ? (
            <p className="gestao-fin-panel-head" style={{ margin: 0 }}>
              <span style={{ color: "var(--gestao-muted)", fontSize: 13 }}>
                {pixStatus}
              </span>
            </p>
          ) : null}
        </form>
      </section>

      <div className="gestao-fin-kpis">
        <div className="gestao-fin-kpi is-income">
          <div className="gestao-fin-kpi-top">
            <span className="gestao-fin-kpi-icon">
              <Icons.arrowUpRight />
            </span>
            <p className="gestao-fin-kpi-label">Entradas 30D</p>
          </div>
          <p className="gestao-fin-kpi-value">
            {s ? money(s.income) : "—"}
          </p>
        </div>

        <div className="gestao-fin-kpi is-expense">
          <div className="gestao-fin-kpi-top">
            <span className="gestao-fin-kpi-icon">
              <Icons.arrowDownRight />
            </span>
            <p className="gestao-fin-kpi-label">Saídas 30D</p>
          </div>
          <p className="gestao-fin-kpi-value">
            {s ? money(s.expense) : "—"}
          </p>
        </div>

        <div className="gestao-fin-kpi is-balance">
          <div className="gestao-fin-kpi-top">
            <span className="gestao-fin-kpi-icon">
              <Icons.scales />
            </span>
            <p className="gestao-fin-kpi-label">Saldo 30D</p>
          </div>
          <p className="gestao-fin-kpi-value">
            {s ? money(s.balance) : "—"}
          </p>
        </div>

        <div className="gestao-fin-kpi is-orders">
          <div className="gestao-fin-kpi-top">
            <span className="gestao-fin-kpi-icon">
              <Icons.cart />
            </span>
            <p className="gestao-fin-kpi-label">Pedidos no período</p>
          </div>
          <p className="gestao-fin-kpi-value">
            {String(s?.orderCount ?? "—")}
          </p>
        </div>
      </div>

      <section className="gestao-fin-panel">
        <div className="gestao-fin-panel-head">
          <span className="gestao-icon-box">
            <Icons.bars />
          </span>
          <div>
            <h2>Comparativo do período</h2>
            <p>Entradas x Saídas nos últimos 30 dias</p>
          </div>
        </div>
        <div className="gestao-fin-bars">
          <div className="gestao-fin-bar-row">
            <span className="gestao-fin-bar-label">Entradas</span>
            <div className="gestao-fin-bar-track">
              <div
                className={`gestao-fin-bar-fill is-income${(s?.income || 0) > 0 ? " is-nonzero" : ""}`}
                style={{ width: `${(s?.income || 0) > 0 ? incomePct : 0}%` }}
              />
            </div>
            <span className="gestao-fin-bar-value">
              {s ? money(s.income) : "—"}
            </span>
          </div>
          <div className="gestao-fin-bar-row">
            <span className="gestao-fin-bar-label">Saídas</span>
            <div className="gestao-fin-bar-track">
              <div
                className={`gestao-fin-bar-fill is-expense${(s?.expense || 0) > 0 ? " is-nonzero" : ""}`}
                style={{ width: `${(s?.expense || 0) > 0 ? expensePct : 0}%` }}
              />
            </div>
            <span className="gestao-fin-bar-value">
              {s ? money(s.expense) : "—"}
            </span>
          </div>
        </div>
      </section>

      <div className="gestao-fin-grid">
        <section className="gestao-fin-panel">
          <div className="gestao-fin-panel-head">
            <span className="gestao-icon-box">
              <Icons.docPlus />
            </span>
            <div>
              <h2>Registrar despesa</h2>
              <p>Lance uma saída manual no financeiro (despesa, compra, etc.)</p>
            </div>
          </div>

          <form
            onSubmit={(e) => void addExpense(e)}
            className="gestao-fin-form"
          >
            <div className="gestao-fin-field">
              <label htmlFor="fin-desc">Descrição</label>
              <input
                id="fin-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex.: Compra de essências, embalagem, aluguel..."
                required
              />
            </div>
            <div className="gestao-fin-form-row">
              <div className="gestao-fin-field">
                <label htmlFor="fin-amount">Valor</label>
                <input
                  id="fin-amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="R$ 0,00"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                />
              </div>
              <div className="gestao-fin-field">
                <label htmlFor="fin-cat">Categoria</label>
                <select
                  id="fin-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="" disabled>
                    Selecione uma categoria
                  </option>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="gestao-fin-submit">
              + Adicionar saída
            </button>
          </form>

          <ul className="gestao-fin-expense-list">
            {(data?.expenses ?? []).map((e) => (
              <li key={e.id} className="gestao-fin-entry">
                <div className="gestao-fin-entry-left">
                  <span className="gestao-icon-box">
                    <Icons.wallet />
                  </span>
                  <div className="gestao-fin-entry-copy">
                    <p>{e.description}</p>
                    <p>
                      {e.category} ·{" "}
                      {new Date(e.created_at).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="gestao-fin-entry-amount is-out">
                    −{money(e.amount)}
                  </p>
                  <button
                    type="button"
                    onClick={() => void removeExpense(e.id)}
                    className="gestao-fin-entry-remove"
                  >
                    remover
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="gestao-fin-panel">
          <div className="gestao-fin-panel-head">
            <span className="gestao-icon-box">
              <Icons.cart />
            </span>
            <div>
              <h2>Últimas entradas (pedidos)</h2>
              <p>Entradas registradas automaticamente pelos pedidos</p>
            </div>
          </div>

          <ul className="gestao-fin-income-list">
            {(data?.incomeOrders ?? []).map((o) => (
              <li key={o.id} className="gestao-fin-entry">
                <div className="gestao-fin-entry-left">
                  <span className="gestao-icon-box">
                    <Icons.bag />
                  </span>
                  <div className="gestao-fin-entry-copy">
                    <p>#{shortId(o.id)}</p>
                    <p>
                      {new Date(o.createdAt).toLocaleString("pt-BR")} ·{" "}
                      {o.status}
                    </p>
                  </div>
                </div>
                <p className="gestao-fin-entry-amount is-in">
                  +{money(o.total)}
                </p>
              </li>
            ))}
            {!data?.incomeOrders?.length ? (
              <p className="gestao-empty">Sem entradas no período.</p>
            ) : null}
          </ul>
        </section>
      </div>
    </GestaoShell>
  );
}
