import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const BASE = process.env.GESTAO_BASE || "http://127.0.0.1:3100";
const PASS = process.env.ADMIN_PASSWORD || "fogo-gestao-2026";
const OUT_DIR =
  process.env.PROOF_OUT ||
  String.raw`C:\Users\iagot\AppData\Local\Cursor\AgentStores\cursor_agent_stores\bc-cbb480fb-9cfc-4ddc-8af8-93cfb7981fc9\files\media\gestao-ui`;

fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));

// 1) Cart from storefront
await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 90000 });
await page.waitForTimeout(600);
await page.locator('a[href="/carrinho"]').first().click();
await page.waitForURL("**/carrinho**", { timeout: 20000 });
await page.getByRole("heading", { name: /Meu carrinho/i }).waitFor();
console.log("CART_OK", page.url());

// Add item then cart again
await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 90000 });
const add = page.locator("button[aria-label^=Adicionar]").first();
await add.scrollIntoViewIfNeeded();
await add.click({ force: true });
await page.waitForURL("**/carrinho**", { timeout: 20000 });
await page.waitForTimeout(1200);
const empty = await page.getByText("Seu carrinho está vazio.").count();
const ls = await page.evaluate(() =>
  localStorage.getItem("fogo-na-seda-cart-v1"),
);
console.log("ADD_CART_OK", page.url(), "empty=", empty, "ls=", ls);
if (empty > 0) throw new Error(`cart empty after add; ls=${ls}`);

// Checkout link still present
const checkout = page.locator('a[href="/checkout"]');
console.log("CHECKOUT_LINK", await checkout.count());

// 2) Gestao logo
await page.goto(`${BASE}/gestao/login`, { waitUntil: "networkidle" });
if (page.url().includes("/login")) {
  await page.fill('input[type="password"]', PASS);
  await Promise.all([
    page.waitForURL("**/gestao**", { timeout: 15000 }),
    page.click('button[type="submit"]'),
  ]);
}
await page.goto(`${BASE}/gestao/estoque`, { waitUntil: "networkidle" });
await page.waitForSelector("text=Estoque", { timeout: 15000 });
await page.waitForTimeout(800);

const brand = page.locator(".gestao-brand").first();
await brand.screenshot({ path: path.join(OUT_DIR, "bugfix-logo-after.png") });
const brandText = await brand.innerText();
console.log("BRAND_TEXT", JSON.stringify(brandText));

const titleBox = await page.locator(".gestao-brand-title").boundingBox();
const subBox = await page.locator(".gestao-brand-sub").boundingBox();
console.log("TITLE_BOX", titleBox);
console.log("SUB_BOX", subBox);
if (titleBox && subBox) {
  const overlapY =
    Math.min(titleBox.y + titleBox.height, subBox.y + subBox.height) -
    Math.max(titleBox.y, subBox.y);
  console.log("OVERLAP_Y", overlapY);
  if (overlapY > 2) throw new Error(`brand title/sub still overlap by ${overlapY}px`);
}

// 3) Select option colors
const select = page.locator(".gestao-nicho-field select").first();
await select.waitFor({ timeout: 10000 });
const styles = await select.evaluate((el) => {
  const cs = getComputedStyle(el);
  const opt = el.querySelector("option");
  const ocs = opt ? getComputedStyle(opt) : null;
  return {
    colorScheme: cs.colorScheme,
    color: cs.color,
    bg: cs.backgroundColor,
    optionColor: ocs?.color || null,
    optionBg: ocs?.backgroundColor || null,
    options: [...el.options].slice(0, 4).map((o) => o.textContent),
  };
});
console.log("SELECT_STYLES", JSON.stringify(styles, null, 2));

await select.screenshot({
  path: path.join(OUT_DIR, "bugfix-select-closed-after.png"),
});
// Open native select is OS-drawn; capture row context instead
const row = page.locator(".gestao-estoque-row").first();
await row.screenshot({ path: path.join(OUT_DIR, "bugfix-select-row-after.png") });

console.log("BUGFIX_PROOF_OK");
await browser.close();
