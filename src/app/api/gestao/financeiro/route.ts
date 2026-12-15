import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/adminAuth";
import {
  addExpense,
  deleteExpense,
  financeSummary,
  listAllOrders,
  listExpenses,
} from "@/server/db";
import { orderToPublic } from "@/server/session";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  const url = new URL(req.url);
  const days = Math.min(365, Math.max(1, Number(url.searchParams.get("days") || 30)));
  const summary = financeSummary(days);
  const expenses = listExpenses(200);
  const incomeOrders = listAllOrders(200)
    .filter((o) => o.paid === 1 && o.status !== "cancelado")
    .map(orderToPublic)
    .slice(0, 40);
  return NextResponse.json({
    ok: true,
    summary,
    expenses,
    incomeOrders,
  });
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  const body = (await req.json()) as {
    description?: string;
    amount?: number;
    category?: string;
    notes?: string;
  };
  if (!body.description || !body.amount) {
    return NextResponse.json(
      { ok: false, error: "Informe descrição e valor." },
      { status: 400 },
    );
  }
  const expense = addExpense({
    description: body.description,
    amount: Number(body.amount),
    category: body.category,
    notes: body.notes,
  });
  return NextResponse.json({ ok: true, expense, summary: financeSummary(30) });
}

export async function DELETE(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  const body = (await req.json()) as { id?: string };
  if (!body.id) {
    return NextResponse.json({ ok: false, error: "Informe o id." }, { status: 400 });
  }
  deleteExpense(body.id);
  return NextResponse.json({ ok: true, summary: financeSummary(30) });
}
