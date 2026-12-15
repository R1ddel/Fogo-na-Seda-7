import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getDb, newId } from "./db";

export const ADMIN_COOKIE = "fogo_admin";
const DEFAULT_ADMIN_PASSWORD = "fogo-gestao-2026";

export function getAdminPassword() {
  return (process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD).trim();
}

export function adminCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

export function createAdminSession(days = 14) {
  const token = newId("adm");
  const created = new Date();
  const expires = new Date(created.getTime() + days * 24 * 60 * 60 * 1000);
  getDb()
    .prepare(
      `INSERT INTO admin_sessions (token, created_at, expires_at)
       VALUES (?, ?, ?)`,
    )
    .run(token, created.toISOString(), expires.toISOString());
  return { token, expiresAt: expires };
}

export function isAdminSessionValid(token: string | undefined | null) {
  if (!token) return false;
  const row = getDb()
    .prepare(
      `SELECT token FROM admin_sessions
       WHERE token = ? AND expires_at > ?`,
    )
    .get(token, new Date().toISOString()) as { token: string } | undefined;
  return Boolean(row);
}

export function deleteAdminSession(token: string | undefined | null) {
  if (!token) return;
  getDb().prepare("DELETE FROM admin_sessions WHERE token = ?").run(token);
}

export async function readAdminToken() {
  const jar = await cookies();
  return jar.get(ADMIN_COOKIE)?.value ?? null;
}

export async function requireAdmin() {
  const token = await readAdminToken();
  return isAdminSessionValid(token);
}

export function attachAdminCookie(res: NextResponse) {
  const { token, expiresAt } = createAdminSession();
  res.cookies.set(ADMIN_COOKIE, token, adminCookieOptions(expiresAt));
  return token;
}

export async function clearAdminCookie(res: NextResponse) {
  const token = await readAdminToken();
  deleteAdminSession(token);
  res.cookies.set(ADMIN_COOKIE, "", {
    ...adminCookieOptions(new Date(0)),
    maxAge: 0,
  });
}
