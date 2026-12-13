import { chromium } from "playwright-core";
import path from "node:path";
import { fileURLToPath } from "node:url";

const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const base = "http://1.92.157.177:8080";
const outDir = fileURLToPath(new URL("../../assets/screenshots", import.meta.url));

const login = await fetch(`${base}/api/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: "demo@contractguard.cn", password: "Demo@2026" }),
});
if (!login.ok) throw new Error(`login failed: ${login.status}`);
const session = await login.json();

const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: ["--font-render-hinting=none"],
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: "zh-CN",
});

await page.goto(`${base}/`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.screenshot({ path: path.join(outDir, "26-cloud-landing.png") });

await page.evaluate(({ token, user }) => {
  localStorage.setItem("contractguard_token", token);
  localStorage.setItem("contractguard_user", JSON.stringify(user));
}, { token: session.access_token, user: session.user });

await page.goto(`${base}/app`, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
await page.screenshot({ path: path.join(outDir, "27-cloud-dashboard.png") });
console.log("saved cloud screenshots");
await browser.close();
