import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/adminAuth";
import { GUEST_USER_ID, listOrders, listUsersForAdmin, publicUser } from "@/server/db";
import { orderToPublic } from "@/server/session";

export const runtime = "nodejs";

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  const users = listUsersForAdmin(500)
    .filter((u) => u.id !== GUEST_USER_ID)
    .map((u) => {
      const orders = listOrders(u.id).map(orderToPublic);
      const spent = orders
        .filter((o) => (o.status || "novo") !== "cancelado")
        .reduce((sum, o) => sum + Number(o.total || 0), 0);
      return {
        ...publicUser(u),
        orderCount: orders.length,
        spent,
        lastOrderAt: orders[0]?.createdAt ?? null,
      };
    });
  return NextResponse.json({ ok: true, customers: users });
}
