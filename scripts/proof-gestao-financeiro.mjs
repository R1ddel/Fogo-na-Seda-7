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
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();

await page.goto(`${BASE}/gestao/login`, { waitUntil: "networkidle" });
if (!page.url().includes("/gestao") || page.url().includes("/login")) {
  await page.fill('input[type="password"]', PASS);
  await Promise.all([
    page.waitForURL("**/gestao**", { timeout: 15000 }),
    page.click('button[type="submit"]'),
  ]);
}

await page.goto(`${BASE}/gestao/financeiro`, { waitUntil: "networkidle" });
await page.waitForSelector("text=Financeiro", { timeout: 15000 });
await page.waitForSelector("text=Comparativo do período", { timeout: 15000 });
await page.waitForTimeout(1200);

const fullPath = path.join(OUT_DIR, "financeiro-after.png");
await page.screenshot({ path: fullPath, fullPage: false });

await page.setViewportSize({ width: 1024, height: 576 });
await page.waitForTimeout(500);
const cropPath = path.join(OUT_DIR, "financeiro-after-1024x576.png");
await page.screenshot({ path: cropPath, fullPage: false });

console.log(JSON.stringify({ fullPath, cropPath, url: page.url() }, null, 2));
await browser.close();
