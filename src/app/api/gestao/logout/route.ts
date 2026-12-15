import { NextResponse } from "next/server";
import { clearAdminCookie } from "@/server/adminAuth";

export const runtime = "nodejs";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  await clearAdminCookie(res);
  return res;
}
