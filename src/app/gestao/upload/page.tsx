"use client";

import { useRef, useState } from "react";
import { GestaoShell, Icons, money } from "../_ui";

type PreviewRow = Record<string, string | number | null | undefined>;
type UploadType = "produtos" | "despesas";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ".csv,.xlsx,.xls";

const PRODUCT_TEMPLATE =
  "nome,preco,estoque,id,departamento,filtro,descricao\n" +
  "Seda Slim,6.50,24,,tabacaria,Sedas,Pacote com 50 folhas\n";

const EXPENSE_TEMPLATE =
  "descricao,valor,categoria,obs\n" +
  "Compra de essencias,120.00,compra,Nota fiscal 123\n";

function isAllowedFile(file: File) {
  const name = file.name.toLowerCase();
  return (
    name.endsWith(".csv") ||
    name.endsWith(".xlsx") ||
    name.endsWith(".xls")
  );
}

export default function GestaoUploadPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<UploadType>("produtos");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [count, setCount] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  function pickFile(next: File | null) {
    setPreview([]);
    setCount(0);
    setMessage("");
    setError(false);
    if (!next) {
      setFile(null);
      return;
    }
    if (!isAllowedFile(next)) {
      setFile(null);
      setError(true);
      setMessage("Formatos aceitos: .xlsx, .xls, .csv");
      return;
    }
    if (next.size > MAX_BYTES) {
      setFile(null);
      setError(true);
      setMessage("Arquivo acima do tamanho máximo de 10 MB.");
      return;
    }
    setFile(next);
  }

  function downloadTemplate() {
    const csv = type === "produtos" ? PRODUCT_TEMPLATE : EXPENSE_TEMPLATE;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      type === "produtos"
        ? "modelo-produtos-estoque.csv"
        : "modelo-despesas.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function run(mode: "preview" | "confirm") {
    if (!file) {
      setError(true);
      setMessage("Selecione um arquivo CSV ou XLSX.");
      return;
    }
    setLoading(true);
    setMessage("");
    setError(false);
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
        setError(true);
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
        if (inputRef.current) inputRef.current.value = "";
      }
    } catch {
      setError(true);
      setMessage("Erro ao processar arquivo.");
    } finally {
      setLoading(false);
    }
  }

  const hint =
    type === "produtos"
      ? "A planilha deve conter as colunas de identificação do produto (nome; SKU/id opcional) e estoque (quantidade), além de preço e demais campos conforme o modelo."
      : "A planilha deve conter descrição e valor da despesa; categoria e observações são opcionais, conforme o modelo.";

  return (
    <GestaoShell
      title="Upload"
      subtitle="Importe produtos, estoque ou despesas em lote, a partir de uma planilha."
    >
      <section className="gestao-up-card">
        <div className="gestao-up-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={type === "produtos"}
            className={`gestao-up-tab${type === "produtos" ? " is-active" : ""}`}
            onClick={() => {
              setType("produtos");
              setPreview([]);
              setCount(0);
              setMessage("");
              setError(false);
            }}
          >
            <Icons.box />
            Produtos / estoque
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={type === "despesas"}
            className={`gestao-up-tab${type === "despesas" ? " is-active" : ""}`}
            onClick={() => {
              setType("despesas");
              setPreview([]);
              setCount(0);
              setMessage("");
              setError(false);
            }}
          >
            <Icons.doc />
            Despesas
          </button>
        </div>

        <div className="gestao-up-body">
          <div className="gestao-up-deco" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/gestao/upload-deco.png" alt="" />
          </div>

          <div
            className={`gestao-up-drop${dragOver ? " is-drag" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragEnter={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragOver(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              pickFile(e.dataTransfer.files?.[0] ?? null);
            }}
          >
            <span className="gestao-up-drop-icon">
              <Icons.uploadTray />
            </span>
            <p className="gestao-up-drop-title">
              Arraste e solte sua planilha aqui
            </p>
            <p className="gestao-up-drop-sub">
              ou clique para selecionar um arquivo
            </p>
            <button
              type="button"
              className="gestao-up-file-btn"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
            >
              <Icons.folder />
              Selecionar arquivo
            </button>
            <p className="gestao-up-hints">
              Formatos aceitos: .xlsx, .xls, .csv · Tamanho máximo: 10 MB
            </p>
            {file ? (
              <p className="gestao-up-file-name">{file.name}</p>
            ) : null}
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
          </div>
        </div>

        <div className="gestao-up-foot">
          <div className="gestao-up-hint-row">
            <Icons.info />
            <p>{hint}</p>
          </div>
          <button
            type="button"
            className="gestao-up-template"
            onClick={downloadTemplate}
          >
            <Icons.download />
            Baixar modelo de planilha
          </button>
        </div>
      </section>

      <div className="gestao-up-actions">
        <button
          type="button"
          className="gestao-up-btn is-ghost"
          disabled={loading || !file}
          onClick={() => void run("preview")}
        >
          <Icons.eye />
          Pré-visualizar
        </button>
        <button
          type="button"
          className="gestao-up-btn is-solid"
          disabled={loading || !preview.length}
          onClick={() => void run("confirm")}
        >
          <Icons.check />
          Confirmar importação ({count})
        </button>
      </div>

      {message ? (
        <p className={`gestao-up-msg${error ? " is-error" : ""}`}>{message}</p>
      ) : null}

      {preview.length ? (
        <section className="gestao-up-preview">
          <h2>Pré-visualização</h2>
          <table>
            <thead>
              <tr>
                {Object.keys(preview[0] || {}).map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.map((row, idx) => (
                <tr key={idx}>
                  {Object.entries(row).map(([k, v]) => (
                    <td key={k}>
                      {k === "price" || k === "amount"
                        ? money(Number(v) || 0)
                        : String(v ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </GestaoShell>
  );
}
