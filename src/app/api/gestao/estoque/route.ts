import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/adminAuth";
import {
  adjustProductStock,
  listCatalogProducts,
  updateCatalogProduct,
} from "@/server/catalog";

export const runtime = "nodejs";

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  const products = listCatalogProducts({ activeOnly: false });
  return NextResponse.json({ ok: true, products });
}

export async function PATCH(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  const body = (await req.json()) as {
    id?: string;
    stock?: number;
    delta?: number;
    price?: number;
    name?: string;
    active?: boolean;
    filter?: string;
    department?: string;
  };
  if (!body.id) {
    return NextResponse.json({ ok: false, error: "Informe o produto." }, { status: 400 });
  }
  let product;
  if (typeof body.delta === "number") {
    product = adjustProductStock(body.id, body.delta);
  } else {
    product = updateCatalogProduct(body.id, {
      stock: body.stock,
      price: body.price,
      name: body.name,
      active: body.active,
      filter: body.filter,
      department: body.department,
    });
  }
  if (!product) {
    return NextResponse.json({ ok: false, error: "Produto não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, product });
}
