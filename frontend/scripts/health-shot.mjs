import { chromium } from "playwright-core";
const browser = await chromium.launch({ executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
await page.goto("http://1.92.157.177:8080/api/health", { waitUntil: "networkidle" });
await page.screenshot({ path: "../assets/screenshots/28-rds-dcs-health.png" });
await browser.close();

