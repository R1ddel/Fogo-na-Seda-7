import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/adminAuth";
import { listCatalogProducts } from "@/server/catalog";
import {
  financeSummary,
  listAllOrders,
  listUsersForAdmin,
  GUEST_USER_ID,
} from "@/server/db";

export const runtime = "nodejs";

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  const orders = listAllOrders(300);
  const open = orders.filter((o) =>
    ["novo", "preparando", "saiu"].includes(o.status),
  ).length;
  const novos = orders.filter((o) => o.status === "novo").length;
  const products = listCatalogProducts({ activeOnly: false });
  const lowStock = products.filter((p) => p.active && p.stock <= 5).length;
  const customers = listUsersForAdmin(500).filter((u) => u.id !== GUEST_USER_ID)
    .length;
  const finance = financeSummary(30);
  return NextResponse.json({
    ok: true,
    kpis: {
      novos,
      abertos: open,
      clientes: customers,
      estoqueBaixo: lowStock,
      receita30d: finance.income,
      despesas30d: finance.expense,
      saldo30d: finance.balance,
      pedidos30d: finance.orderCount,
    },
    recentOrders: orders.slice(0, 8).map((o) => {
      let items: { name?: string; productId?: string; quantity?: number }[] =
        [];
      try {
        items = JSON.parse(o.items_json) as typeof items;
      } catch {
        items = [];
      }
      const itemsSummary = items.length
        ? items
            .map((item) => {
              const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
              const name = (item.name || item.productId || "Produto").trim();
              return `${qty}× ${name}`;
            })
            .join(" · ")
        : "Sem itens";
      return {
        id: o.id,
        createdAt: o.created_at,
        total: o.total,
        status: o.status,
        customerName: o.customer_name,
        itemsSummary,
      };
    }),
  });
}
