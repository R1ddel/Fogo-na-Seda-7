"use client";

import { useState } from "react";
import { GestaoShell, PanelCard, money } from "../_ui";

type PreviewRow = Record<string, string | number | null | undefined>;

export default function GestaoUploadPage() {
  const [type, setType] = useState<"produtos" | "despesas">("produtos");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [count, setCount] = useState(0);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function run(mode: "preview" | "confirm") {
    if (!file) {
      setMessage("Selecione um arquivo CSV ou XLSX.");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("type", type);
      body.set("mode", mode);
      const res = await fetch("/api/gestao/upload", {
        method: "POST",
        body,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        preview?: PreviewRow[];
        count?: number;
        imported?: number;
      };
      if (!data.ok) {
        setMessage(data.error || "Falha no upload.");
        return;
      }
      if (mode === "preview") {
        setPreview(data.preview ?? []);
        setCount(data.count ?? 0);
        setMessage(`Pré-visualização: ${data.count ?? 0} linhas.`);
      } else {
        setMessage(`Importado com sucesso: ${data.imported ?? 0} registros.`);
        setPreview([]);
        setCount(0);
        setFile(null);
      }
    } catch {
      setMessage("Erro ao processar arquivo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <GestaoShell
      title="Upload"
      subtitle="Importe produtos/estoque ou despesas via CSV/XLSX."
    >
      <PanelCard title="Arquivo">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["produtos", "Produtos / estoque"],
              ["despesas", "Despesas"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setType(key);
                setPreview([]);
                setMessage("");
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                type === key
                  ? "bg-gold text-black"
                  : "border border-border text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-dashed border-border bg-bg/40 p-4">
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-gold file:px-3 file:py-2 file:text-sm file:font-bold file:text-black"
          />
          <p className="mt-3 text-xs text-muted">
            {type === "produtos"
              ? "Colunas: nome/name, preco/price, estoque/stock, id (opcional), departamento, filtro, descricao."
              : "Colunas: descricao/description, valor/amount, categoria/category, obs/notes."}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading || !file}
            onClick={() => void run("preview")}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:border-gold disabled:opacity-50"
          >
            Pré-visualizar
          </button>
          <button
            type="button"
            disabled={loading || !preview.length}
            onClick={() => void run("confirm")}
            className="rounded-xl bg-gold px-4 py-2.5 text-sm font-bold text-black disabled:opacity-50"
          >
            Confirmar importação ({count})
          </button>
        </div>
        {message ? <p className="mt-3 text-sm text-gold">{message}</p> : null}
      </PanelCard>

      {preview.length ? (
        <PanelCard title="Pré-visualização">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wide text-muted">
                <tr>
                  {Object.keys(preview[0] || {}).map((k) => (
                    <th key={k} className="pb-3 pr-3 font-semibold">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.map((row, idx) => (
                  <tr key={idx} className="border-t border-border/70">
                    {Object.entries(row).map(([k, v]) => (
                      <td key={k} className="py-2 pr-3">
                        {k === "price" || k === "amount"
                          ? money(Number(v) || 0)
                          : String(v ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PanelCard>
      ) : null}
    </GestaoShell>
  );
}
