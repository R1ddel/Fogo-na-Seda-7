import { NextResponse } from "next/server";
import {
  attachAdminCookie,
  getAdminPassword,
  requireAdmin,
} from "@/server/adminAuth";
import { maybeAutoBackupOnGestaoLogin } from "@/server/dbBackup";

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

  let backup: { skipped?: boolean; backupPath?: string } | null = null;
  try {
    const result = maybeAutoBackupOnGestaoLogin();
    backup = {
      skipped: Boolean(result.skipped),
      backupPath: result.backupPath || undefined,
    };
  } catch (err) {
    console.error("gestao auto-backup failed", err);
  }

  const res = NextResponse.json({ ok: true, backup });
  attachAdminCookie(res);
  return res;
}
