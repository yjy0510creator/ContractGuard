import { chromium } from "playwright-core";
const browser = await chromium.launch({ executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: true });
const page = await browser.newPage({ viewport: { width: 1500, height: 1200 }, deviceScaleFactor: 1 });
await page.goto("file:///E:/HuaweiICT2026/ContractGuard/docs/19-%E8%B5%84%E6%BA%90%E6%A0%B8%E9%AA%8C.html", { waitUntil: "load" });
await page.screenshot({ path: "../assets/screenshots/29-rds-dcs-evidence.png", fullPage: true });
await browser.close();
