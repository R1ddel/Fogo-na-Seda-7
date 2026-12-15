import {
  products as seedProducts,
  type DepartmentSlug,
  type Product,
} from "@/data/products";
import { getDb } from "./db";

export type DbProduct = {
  id: string;
  name: string;
  price: number;
  description: string;
  department: string;
  filter: string;
  tagline: string;
  scent: string;
  age_restricted: number;
  accent: string;
  highlight: number;
  image: string;
  sort_order: number;
  stock: number;
  active: number;
  updated_at: string;
};

function defaultStock(p: Product) {
  if (p.department === "tabacaria" && p.filter === "Sedas") return 40;
  if (p.department === "lazer") return 80;
  if (p.department === "eletronicos") return 25;
  return 30;
}

export function seedCatalogProducts() {
  const db = getDb();
  const now = new Date().toISOString();
  const insertOnly = db.prepare(`
    INSERT OR IGNORE INTO catalog_products (
      id, name, price, description, department, filter, tagline, scent,
      age_restricted, accent, highlight, image, sort_order, stock, active, updated_at
    ) VALUES (
      @id, @name, @price, @description, @department, @filter, @tagline, @scent,
      @age_restricted, @accent, @highlight, @image, @sort_order, @stock, 1, @updated_at
    )
  `);
  const syncMeta = db.prepare(`
    UPDATE catalog_products SET
      description = ?, tagline = ?, scent = ?, age_restricted = ?, accent = ?,
      highlight = ?, image = ?, sort_order = ?, updated_at = ?
    WHERE id = ?
  `);

  const tx = db.transaction(() => {
    for (const p of seedProducts) {
      const row = {
        id: p.id,
        name: p.name,
        price: p.price,
        description: p.description,
        department: p.department,
        filter: p.filter,
        tagline: p.tagline ?? "",
        scent: p.scent ?? "",
        age_restricted: p.ageRestricted ? 1 : 0,
        accent: p.accent ?? "",
        highlight: p.highlight ? 1 : 0,
        image: p.image ?? "",
        sort_order: p.sortOrder ?? 1000,
        stock: defaultStock(p),
        updated_at: now,
      };
      insertOnly.run(row);
      // Sync display metadata only — never overwrite admin price/stock/name/niche/active.
      syncMeta.run(
        row.description,
        row.tagline,
        row.scent,
        row.age_restricted,
        row.accent,
        row.highlight,
        row.image,
        row.sort_order,
        now,
        row.id,
      );
    }
  });
  tx();
}

export function rowToProduct(row: DbProduct): Product & { stock: number; active: boolean } {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    description: row.description,
    department: row.department as DepartmentSlug,
    filter: row.filter,
    tagline: row.tagline || undefined,
    scent: row.scent || undefined,
    ageRestricted: Boolean(row.age_restricted),
    accent: row.accent || undefined,
    highlight: Boolean(row.highlight),
    image: row.image || undefined,
    sortOrder: row.sort_order,
    stock: row.stock,
    active: Boolean(row.active),
  };
}

export function listCatalogProducts(opts?: {
  activeOnly?: boolean;
  department?: string;
}) {
  seedCatalogProducts();
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (opts?.activeOnly !== false) {
    clauses.push("active = 1");
  }
  if (opts?.department) {
    clauses.push("department = ?");
    params.push(opts.department);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = getDb()
    .prepare(
      `SELECT * FROM catalog_products ${where}
       ORDER BY department, filter, sort_order, name`,
    )
    .all(...params) as DbProduct[];
  return rows.map(rowToProduct);
}

export function getCatalogProduct(id: string) {
  seedCatalogProducts();
  const row = getDb()
    .prepare("SELECT * FROM catalog_products WHERE id = ?")
    .get(id) as DbProduct | undefined;
  return row ? rowToProduct(row) : undefined;
}

export function updateProductStock(id: string, stock: number) {
  const n = Math.max(0, Math.floor(Number(stock) || 0));
  getDb()
    .prepare(
      `UPDATE catalog_products SET stock = ?, updated_at = ? WHERE id = ?`,
    )
    .run(n, new Date().toISOString(), id);
  return getCatalogProduct(id);
}

export function adjustProductStock(id: string, delta: number) {
  const current = getCatalogProduct(id);
  if (!current) return undefined;
  return updateProductStock(id, current.stock + delta);
}

export function updateCatalogProduct(
  id: string,
  patch: Partial<{
    name: string;
    price: number;
    stock: number;
    description: string;
    active: boolean;
    filter: string;
    department: string;
  }>,
) {
  const current = getCatalogProduct(id);
  if (!current) return undefined;
  const next = {
    name: patch.name?.trim() || current.name,
    price:
      patch.price !== undefined && Number.isFinite(patch.price)
        ? Number(patch.price)
        : current.price,
    stock:
      patch.stock !== undefined
        ? Math.max(0, Math.floor(patch.stock))
        : current.stock,
    description:
      patch.description !== undefined
        ? patch.description.trim()
        : current.description,
    active: patch.active !== undefined ? (patch.active ? 1 : 0) : current.active ? 1 : 0,
    filter:
      patch.filter !== undefined ? patch.filter.trim() || current.filter : current.filter,
    department:
      patch.department !== undefined
        ? patch.department.trim() || current.department
        : current.department,
  };
  getDb()
    .prepare(
      `UPDATE catalog_products SET
         name = ?, price = ?, stock = ?, description = ?, active = ?,
         filter = ?, department = ?, updated_at = ?
       WHERE id = ?`,
    )
    .run(
      next.name,
      next.price,
      next.stock,
      next.description,
      next.active,
      next.filter,
      next.department,
      new Date().toISOString(),
      id,
    );
  return getCatalogProduct(id);
}

export function upsertImportedProduct(input: {
  id?: string;
  name: string;
  price: number;
  stock?: number;
  department?: string;
  filter?: string;
  description?: string;
}) {
  seedCatalogProducts();
  const id =
    input.id?.trim() ||
    `imp_${input.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40)}_${Date.now().toString(36)}`;
  const existing = getCatalogProduct(id);
  const now = new Date().toISOString();
  if (existing) {
    return updateCatalogProduct(id, {
      name: input.name,
      price: input.price,
      stock: input.stock,
      description: input.description,
    });
  }
  getDb()
    .prepare(
      `INSERT INTO catalog_products (
         id, name, price, description, department, filter, tagline, scent,
         age_restricted, accent, highlight, image, stock, active, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, '', '', 0, '', 0, '', ?, 1, ?)`,
    )
    .run(
      id,
      input.name.trim(),
      Number(input.price) || 0,
      input.description?.trim() || "",
      input.department || "tabacaria",
      input.filter || "Sedas",
      Math.max(0, Math.floor(input.stock ?? 0)),
      now,
    );
  return getCatalogProduct(id);
}
