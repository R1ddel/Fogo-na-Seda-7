import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { requireAdmin } from "@/server/adminAuth";
import { upsertImportedProduct } from "@/server/catalog";
import { addExpense } from "@/server/db";

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;

type PreviewRow = Record<string, string | number | null>;

function cell(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const found = Object.keys(row).find(
      (k) => k.trim().toLowerCase() === key.toLowerCase(),
    );
    if (found != null && row[found] !== undefined && row[found] !== "") {
      return row[found];
    }
  }
  return null;
}

function toNumber(value: unknown) {
  if (typeof value === "number") return value;
  if (value == null) return NaN;
  const n = Number(String(value).replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, ""));
  return n;
}

function parseSheet(buffer: ArrayBuffer) {
  const wb = XLSX.read(buffer, { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });
}

function mapProductRows(raw: Record<string, unknown>[]) {
  return raw
    .map((row) => {
      const name = String(
        cell(row, ["name", "nome", "produto", "product"]) ?? "",
      ).trim();
      const price = toNumber(cell(row, ["price", "preco", "preço", "valor"]));
      const stock = toNumber(
        cell(row, ["stock", "estoque", "qtd", "quantidade", "qty"]),
      );
      const id = String(cell(row, ["id", "sku", "codigo", "código"]) ?? "").trim();
      const department = String(
        cell(row, ["department", "departamento", "categoria"]) ?? "",
      ).trim();
      const filter = String(cell(row, ["filter", "filtro", "tipo"]) ?? "").trim();
      const description = String(
        cell(row, ["description", "descricao", "descrição"]) ?? "",
      ).trim();
      if (!name) return null;
      return {
        kind: "product" as const,
        id: id || undefined,
        name,
        price: Number.isFinite(price) ? price : 0,
        stock: Number.isFinite(stock) ? Math.max(0, Math.floor(stock)) : 0,
        department: department || "tabacaria",
        filter: filter || "Sedas",
        description,
      };
    })
    .filter(Boolean);
}

function mapExpenseRows(raw: Record<string, unknown>[]) {
  return raw
    .map((row) => {
      const description = String(
        cell(row, ["description", "descricao", "descrição", "nome", "gasto"]) ??
          "",
      ).trim();
      const amount = toNumber(
        cell(row, ["amount", "valor", "preco", "preço", "saida", "saída"]),
      );
      const category = String(
        cell(row, ["category", "categoria", "tipo"]) ?? "geral",
      ).trim();
      const notes = String(cell(row, ["notes", "obs", "observacao", "observação"]) ?? "").trim();
      if (!description || !Number.isFinite(amount)) return null;
      return {
        kind: "expense" as const,
        description,
        amount: Math.abs(amount),
        category: category || "geral",
        notes,
      };
    })
    .filter(Boolean);
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  const mode = String(form.get("mode") || "preview");
  const type = String(form.get("type") || "produtos");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, error: "Envie um arquivo CSV ou XLSX." },
      { status: 400 },
    );
  }

  const lower = file.name.toLowerCase();
  if (
    !lower.endsWith(".csv") &&
    !lower.endsWith(".xlsx") &&
    !lower.endsWith(".xls")
  ) {
    return NextResponse.json(
      { ok: false, error: "Formatos aceitos: .xlsx, .xls, .csv" },
      { status: 400 },
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Arquivo acima do tamanho máximo de 10 MB." },
      { status: 400 },
    );
  }

  const buffer = await file.arrayBuffer();
  let raw: Record<string, unknown>[] = [];
  try {
    raw = parseSheet(buffer);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Não foi possível ler a planilha." },
      { status: 400 },
    );
  }

  if (type === "despesas") {
    const rows = mapExpenseRows(raw);
    if (!rows.length) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Nenhuma despesa válida encontrada. Use colunas descrição e valor.",
        },
        { status: 400 },
      );
    }
    if (mode === "confirm") {
      const created = rows.map((r) =>
        addExpense({
          description: r!.description,
          amount: r!.amount,
          category: r!.category,
          notes: r!.notes,
        }),
      );
      return NextResponse.json({
        ok: true,
        imported: created.length,
        rows: created,
      });
    }
    return NextResponse.json({
      ok: true,
      type: "despesas",
      count: rows.length,
      preview: rows.slice(0, 40) as PreviewRow[],
    });
  }

  const rows = mapProductRows(raw);
  if (!rows.length) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Nenhum produto válido encontrado. A coluna nome é obrigatória.",
      },
      { status: 400 },
    );
  }

  const seenIds = new Set<string>();
  for (const row of rows) {
    const id = row!.id?.trim();
    if (!id) continue;
    const key = id.toLowerCase();
    if (seenIds.has(key)) {
      return NextResponse.json(
        {
          ok: false,
          error: `SKU/id duplicado na planilha: ${id}`,
        },
        { status: 400 },
      );
    }
    seenIds.add(key);
  }

  if (mode === "confirm") {
    const created = rows.map((r) =>
      upsertImportedProduct({
        id: r!.id,
        name: r!.name,
        price: r!.price,
        stock: r!.stock,
        department: r!.department,
        filter: r!.filter,
        description: r!.description,
      }),
    );
    return NextResponse.json({
      ok: true,
      imported: created.length,
      rows: created,
    });
  }

  return NextResponse.json({
    ok: true,
    type: "produtos",
    count: rows.length,
    preview: rows.slice(0, 40) as PreviewRow[],
  });
}
