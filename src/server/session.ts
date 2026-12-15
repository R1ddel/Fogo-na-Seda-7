import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import {
  createSession,
  deleteSession,
  findUserById,
  getCart,
  getCheckout,
  getFavorites,
  getSessionUser,
  listOrders,
  publicUser,
  type CheckoutDraft,
  type DbUser,
} from "./db";

export const SESSION_COOKIE = "fogo_session";

export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

export async function readSessionToken() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value ?? null;
}

export async function getCurrentUser(): Promise<DbUser | null> {
  const token = await readSessionToken();
  return getSessionUser(token);
}

/** Create DB session and attach httpOnly cookie to the response (reliable in App Router). */
export function attachSessionCookie(
  res: NextResponse,
  userId: string,
): string {
  const { token, expiresAt } = createSession(userId);
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
  return token;
}

export async function clearSessionCookie(res: NextResponse) {
  const token = await readSessionToken();
  deleteSession(token);
  res.cookies.set(SESSION_COOKIE, "", {
    ...sessionCookieOptions(new Date(0)),
    maxAge: 0,
  });
}

/** @deprecated prefer attachSessionCookie on the returned NextResponse */
export async function establishSession(userId: string) {
  const { token, expiresAt } = createSession(userId);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
  return token;
}

export async function clearSession() {
  const token = await readSessionToken();
  deleteSession(token);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", {
    ...sessionCookieOptions(new Date(0)),
    maxAge: 0,
  });
}

export function orderToPublic(row: {
  id: string;
  created_at: string;
  total: number;
  item_count: number;
  fulfillment: string;
  payment: string;
  items_json: string;
  status?: string;
  customer_name?: string;
  customer_whatsapp?: string;
  customer_street?: string;
  customer_neighborhood?: string;
  customer_complement?: string;
  customer_lat?: number | null;
  customer_lng?: number | null;
  paid?: number;
}) {
  let items: unknown[] = [];
  try {
    items = JSON.parse(row.items_json) as unknown[];
  } catch {
    items = [];
  }
  return {
    id: row.id,
    createdAt: row.created_at,
    total: row.total,
    itemCount: row.item_count,
    fulfillment: row.fulfillment,
    payment: row.payment,
    status: row.status || "novo",
    customerName: row.customer_name || "",
    customerWhatsapp: row.customer_whatsapp || "",
    customerStreet: row.customer_street || "",
    customerNeighborhood: row.customer_neighborhood || "",
    customerComplement: row.customer_complement || "",
    customerLat: row.customer_lat ?? null,
    customerLng: row.customer_lng ?? null,
    paid: Number(row.paid ?? 1) === 1,
    items,
  };
}

export function userBundle(user: DbUser) {
  return {
    user: publicUser(user),
    favorites: getFavorites(user.id),
    cart: getCart(user.id),
    checkout: getCheckout(user.id) as CheckoutDraft | null,
    orders: listOrders(user.id).map(orderToPublic),
  };
}

export { findUserById };
