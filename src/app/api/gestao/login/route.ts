import { NextResponse } from "next/server";
import {
  attachAdminCookie,
  getAdminPassword,
  requireAdmin,
} from "@/server/adminAuth";

export const runtime = "nodejs";

export async function GET() {
  const ok = await requireAdmin();
  return NextResponse.json({ ok, authenticated: ok });
}

export async function POST(req: Request) {
  const body = (await req.json()) as { password?: string };
  const password = String(body.password || "");
  if (!password || password !== getAdminPassword()) {
    return NextResponse.json(
      { ok: false, error: "Senha incorreta." },
      { status: 401 },
    );
  }
  const res = NextResponse.json({ ok: true });
  attachAdminCookie(res);
  return res;
}
