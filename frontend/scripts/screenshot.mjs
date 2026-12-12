import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const base = "http://127.0.0.1:8000";
const outDir = fileURLToPath(new URL("../../assets/screenshots", import.meta.url));
await mkdir(outDir, { recursive: true });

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

const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(String(error)));

async function shot(name, options = {}) {
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(outDir, `${name}.png`), ...options });
  console.log("shot", name);
}

await page.goto(`${base}/`, { waitUntil: "networkidle" });
await shot("01-landing", { fullPage: false });
await shot("02-landing-full", { fullPage: true });

await page.goto(`${base}/app`, { waitUntil: "networkidle" });
await page.waitForSelector("text=审查队列");
await shot("03-dashboard");

await page.goto(`${base}/app/contracts`, { waitUntil: "networkidle" });
await page.waitForSelector("text=Sample files");
await shot("04-contracts");

await page.goto(`${base}/app/contracts/1`, { waitUntil: "networkidle" });
await page.waitForSelector("text=ANNOTATIONS");
await shot("05-detail-risks");

await page.getByRole("button", { name: /^谈判/ }).first().click();
await shot("06-detail-negotiation");

await page.getByRole("button", { name: /^问答/ }).first().click();
await page.getByRole("button", { name: "这份合同最大的风险是什么？" }).click();
await page.waitForTimeout(1400);
await page.evaluate(() => {
  const panel = document.getElementById("chat-panel");
  if (panel) {
    const top = panel.getBoundingClientRect().top + window.scrollY - 78;
    window.scrollTo({ top });
    const scroller = panel.querySelector(".overflow-y-auto");
    if (scroller) scroller.scrollTop = 0;
  }
});
await shot("07-detail-chat");

await page.goto(`${base}/app/contracts/4`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /^版本/ }).first().click();
await page.waitForTimeout(1000);
await shot("08-detail-compare");

await page.goto(`${base}/app/rules`, { waitUntil: "networkidle" });
await page.waitForSelector("text=风险规则");
await shot("09-rules");

await page.goto(`${base}/app/playbook`, { waitUntil: "networkidle" });
await page.waitForSelector("text=审查策略");
await shot("10-playbook");

await page.goto(`${base}/app/contracts/1/report`, { waitUntil: "networkidle" });
await page.waitForSelector("text=合同风险审查报告");
await shot("11-report");

await page.goto(`${base}/app/precedents`, { waitUntil: "networkidle" });
await page.waitForSelector("text=先例库");
await page.locator('input[placeholder*="无限责任"]').fill("无限责任");
await page.getByRole("button", { name: /检索先例/ }).click();
await page.waitForTimeout(900);
await shot("13-precedents");

await page.goto(`${base}/app/evaluation`, { waitUntil: "networkidle" });
await page.waitForSelector("text=评估看板");
await page.waitForTimeout(700);
await shot("14-evaluation");

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${base}/`, { waitUntil: "networkidle" });
await shot("12-mobile-landing");

console.log("console errors:", errors.length ? errors : "none");
await browser.close();
