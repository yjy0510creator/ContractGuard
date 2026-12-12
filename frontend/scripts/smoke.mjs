import { chromium } from "playwright-core";

const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const base = "http://127.0.0.1:8000";
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(String(error)));

await page.goto(`${base}/`, { waitUntil: "networkidle" });
await page.waitForSelector("text=让每一份合同");
await page.goto(`${base}/app`, { waitUntil: "networkidle" });
await page.waitForSelector("text=审查队列");
await page.goto(`${base}/app/contracts`, { waitUntil: "networkidle" });
await page.waitForSelector("text=Sample files");
await page.goto(`${base}/app/contracts/1`, { waitUntil: "networkidle" });
await page.waitForSelector("text=ANNOTATIONS");
await page.goto(`${base}/app/rules`, { waitUntil: "networkidle" });
await page.waitForSelector("text=风险规则");
await page.goto(`${base}/app/playbook`, { waitUntil: "networkidle" });
await page.waitForSelector("text=审查策略");

console.log("pages ok; console errors:", errors.length ? errors : "none");
await browser.close();
if (errors.length) process.exit(1);
