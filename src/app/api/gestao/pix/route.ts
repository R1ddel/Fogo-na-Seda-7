import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/adminAuth";
import { getStoreSettings, updateStoreSettings } from "@/server/db";

export const runtime = "nodejs";

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  return NextResponse.json({ ok: true, settings: getStoreSettings() });
}

export async function PUT(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ ok: false, error: "Não autorizado." }, { status: 401 });
  }
  const body = (await req.json()) as {
    pixKey?: string;
    pixReceiverName?: string;
    pixCity?: string;
  };
  if (body.pixKey !== undefined && !String(body.pixKey).trim()) {
    return NextResponse.json(
      { ok: false, error: "Informe a chave PIX." },
      { status: 400 },
    );
  }
  if (
    body.pixReceiverName !== undefined &&
    !String(body.pixReceiverName).trim()
  ) {
    return NextResponse.json(
      { ok: false, error: "Informe o nome do recebedor." },
      { status: 400 },
    );
  }
  const settings = updateStoreSettings({
    pixKey: body.pixKey,
    pixReceiverName: body.pixReceiverName,
    pixCity: body.pixCity,
  });
  return NextResponse.json({ ok: true, settings });
}
