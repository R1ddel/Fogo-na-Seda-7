import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/adminAuth";
import {
  getOrderById,
  listAllOrders,
  updateOrderStatus,
  type OrderStatus,
} from "@/server/db";
import { findUserById, orderToPublic } from "@/server/session";

export const runtime = "nodejs";

function enrich(order: ReturnType<typeof getOrderById>) {
  if (!order) return null;
  const user = order.user_id ? findUserById(order.user_id) : null;
  return {
    ...orderToPublic(order),
    user:
      user && user.id !== "usr_guest_loja"
        ? {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            lat: user.lat,
            lng: user.lng,
          }
        : null,
  };
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  const orders = listAllOrders(300).map((o) => enrich(o));
  return NextResponse.json({ ok: true, orders });
}

export async function PATCH(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  const body = (await req.json()) as { id?: string; status?: OrderStatus };
  if (!body.id || !body.status) {
    return NextResponse.json(
      { ok: false, error: "Informe id e status." },
      { status: 400 },
    );
  }
  const allowed: OrderStatus[] = [
    "novo",
    "preparando",
    "saiu",
    "entregue",
    "cancelado",
  ];
  if (!allowed.includes(body.status)) {
    return NextResponse.json({ ok: false, error: "Status inválido." }, { status: 400 });
  }
  const updated = updateOrderStatus(body.id, body.status);
  if (!updated) {
    return NextResponse.json({ ok: false, error: "Pedido não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, order: enrich(updated) });
}
