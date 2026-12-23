/** Guest-only UI cache helpers. Account data lives on the server (SQLite). */

export type CheckoutDraft = {
  name: string;
  whatsapp: string;
  street: string;
  neighborhood: string;
  complement: string;
  fulfillment?: "entrega" | "retirada";
  payment?: "pix" | "cartao" | "dinheiro";
};

const LEGACY_KEYS = [
  "fogo-na-seda-accounts-v1",
  "fogo-na-seda-session-v1",
  "fogo-na-seda-favorites-v1",
  "fogo-na-seda-orders-v1",
] as const;

const GUEST_CHECKOUT_KEY = "fogo-na-seda-checkout-guest-v1";

/** One-time cleanup of the old device-only account model. */
export function clearLegacyLocalAccounts() {
  if (typeof window === "undefined") return;
  for (const key of LEGACY_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}

export function getGuestCheckoutDraft(): CheckoutDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(GUEST_CHECKOUT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CheckoutDraft;
  } catch {
    return null;
  }
}

export function saveGuestCheckoutDraft(draft: CheckoutDraft) {
  if (typeof window === "undefined") return;
  localStorage.setItem(GUEST_CHECKOUT_KEY, JSON.stringify(draft));
}
