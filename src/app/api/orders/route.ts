import { NextResponse } from "next/server";
import { buildStaticPixPayload } from "@/lib/pixEmv";
import { addOrder, getStoreSettings, setCart } from "@/server/db";
import { getCurrentUser, orderToPublic } from "@/server/session";

export const runtime = "nodejs";

/** Public checkout → creates a real order in the shared SQLite DB. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  const body = (await req.json()) as {
    total?: number;
    itemCount?: number;
    fulfillment?: string;
    payment?: string;
    items?: unknown[];
    clearCart?: boolean;
    customerName?: string;
    customerWhatsapp?: string;
    customerStreet?: string;
    customerNeighborhood?: string;
    customerComplement?: string;
    customerLat?: number | null;
    customerLng?: number | null;
  };

  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Pedido sem itens." },
      { status: 400 },
    );
  }

  // Products only — delivery is never charged in the app.
  const productTotal = Math.max(0, Number(body.total ?? 0));
  const payment = body.payment ?? "pix";

  const order = addOrder({
    userId: user?.id,
    total: productTotal,
    itemCount: Number(body.itemCount ?? items.length),
    fulfillment: body.fulfillment ?? "entrega",
    payment,
    items,
    customerName: body.customerName || user?.name || "",
    customerWhatsapp: body.customerWhatsapp || user?.phone || "",
    customerStreet: body.customerStreet || user?.street || "",
    customerNeighborhood:
      body.customerNeighborhood || user?.neighborhood || "",
    customerComplement: body.customerComplement || user?.complement || "",
    customerLat: body.customerLat ?? user?.lat ?? null,
    customerLng: body.customerLng ?? user?.lng ?? null,
    applyStock: true,
  });

  if (user && body.clearCart !== false) {
    setCart(user.id, []);
  }

  let pix:
    | {
        payload: string;
        amount: number;
        receiverName: string;
        city: string;
      }
    | undefined;

  if (payment === "pix") {
    const settings = getStoreSettings();
    try {
      const payload = buildStaticPixPayload({
        key: settings.pixKey,
        merchantName: settings.pixReceiverName,
        merchantCity: settings.pixCity,
        amount: productTotal,
        txid: order.id.replace(/[^a-zA-Z0-9]/g, "").slice(-25) || "***",
      });
      pix = {
        payload,
        amount: productTotal,
        receiverName: settings.pixReceiverName,
        city: settings.pixCity,
      };
    } catch (err) {
      console.error("PIX payload failed", err);
      // Order already persisted — surface a soft failure so the client can retry display.
      return NextResponse.json({
        ok: true,
        order: orderToPublic(order),
        pix: null,
        warning:
          "Pedido registrado, mas não foi possível montar o QR PIX. Confira a chave no painel.",
      });
    }
  }

  return NextResponse.json({
    ok: true,
    order: orderToPublic(order),
    pix,
  });
}
