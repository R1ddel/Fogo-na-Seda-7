/**
 * Static PIX (BR Code / EMV) payload — no bank API, no dynamic charge.
 * Payload is public; the customer pays straight into the merchant's account.
 */

export type PixStaticInput = {
  key: string;
  merchantName: string;
  merchantCity: string;
  amount: number;
  /** Optional reconciliation id (max 25). Default: *** (static). */
  txid?: string;
};

const GUI = "br.gov.bcb.pix";

function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

/** Strip accents and keep printable ASCII for EMV merchant fields. */
export function sanitizeEmvText(value: string, max: number) {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
  return normalized.slice(0, max) || "LOJA";
}

/** Guess key type and normalize (CPF/CNPJ/phone digits; e-mail/EVP as trimmed). */
export function normalizePixKey(raw: string) {
  const key = raw.replace(/\u00a0/g, " ").trim();
  if (!key) return "";
  if (key.includes("@")) return key.toLowerCase();
  const digits = onlyDigits(key);
  // CPF / CNPJ
  if (digits.length === 11 || digits.length === 14) return digits;
  // Phone E.164-ish: 55 + DDD + number
  if (digits.length >= 10 && digits.length <= 13) {
    return digits.startsWith("55") ? `+${digits}` : `+55${digits}`;
  }
  // Random key (EVP UUID) or other — keep as typed
  return key;
}

function tlv(id: string, value: string) {
  const len = value.length.toString().padStart(2, "0");
  return `${id}${len}${value}`;
}

function crc16Ccitt(payload: string) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      if (crc & 0x8000) crc = ((crc << 1) ^ 0x1021) & 0xffff;
      else crc = (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function formatPixAmount(amount: number) {
  const n = Math.max(0, Number(amount) || 0);
  return n.toFixed(2);
}

/** Build a static EMV/BR Code PIX copia-e-cola string including CRC. */
export function buildStaticPixPayload(input: PixStaticInput): string {
  const key = normalizePixKey(input.key);
  if (!key) throw new Error("Chave PIX vazia.");

  const name = sanitizeEmvText(input.merchantName, 25);
  const city = sanitizeEmvText(input.merchantCity || "SALVADOR", 15);
  const amount = formatPixAmount(input.amount);
  const txid = (input.txid || "***").replace(/[^\w*-]/g, "").slice(0, 25) || "***";

  const merchantAccount =
    tlv("00", GUI) + tlv("01", key);

  const additional = tlv("05", txid);

  const body =
    tlv("00", "01") +
    tlv("26", merchantAccount) +
    tlv("52", "0000") +
    tlv("53", "986") +
    tlv("54", amount) +
    tlv("58", "BR") +
    tlv("59", name) +
    tlv("60", city) +
    tlv("62", additional) +
    "6304";

  return body + crc16Ccitt(body);
}
