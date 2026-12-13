const puppeteer = require("/root/vynt/node_modules/puppeteer");
const fs = require("fs");
(async () => {
  const browser = await puppeteer.launch({ headless: false, defaultViewport: { width: 1440, height: 810 },
    args: ["--no-sandbox", "--hide-scrollbars", "--window-size=1440,810"] });
  const page = await browser.newPage();
  page.on("console", m => { console.log("C[" + m.type() + "]", m.text().slice(0, 250)); });
  page.on("pageerror", e => console.log("PAGE_ERR:", String(e).slice(0, 300)));
  await page.evaluateOnNewDocument(fs.readFileSync("/root/vynt/demo/inject.js", "utf8"));
  await page.goto("http://localhost:3311/dashboard", { waitUntil: "networkidle2", timeout: 60000 });
  await new Promise(r => setTimeout(r, 2500));
  const btn = await page.waitForFunction(() => { const b=[...document.querySelectorAll("button")].find(x=>x.textContent.includes("Connect Wallet")); return b ? true : false; }, { timeout: 15000 });
await page.evaluate(() => { const bs=[...document.querySelectorAll("button")].filter(x=>x.textContent.includes("Connect Wallet")); bs.forEach(b => b.click()); });
  await new Promise(r => setTimeout(r, 2500));
  await page.evaluate(() => { const b=[...document.querySelectorAll(".wallet-adapter-modal-list li button")].find(b=>b.textContent.includes("Demo Wallet")); if(b){ b.click(); } else { const all=[...document.querySelectorAll("button")].map(x=>x.textContent.trim().slice(0,20)); console.log("NOITEM", JSON.stringify(all)); } });
  await new Promise(r => setTimeout(r, 6000));
  console.log("AFTERCLICK:", await page.evaluate(() => ({ modal: !!document.querySelector(".wallet-adapter-modal"), wrapper: !!document.querySelector(".wallet-adapter-modal-wrapper"), html: (document.querySelector(".wallet-adapter-modal-list")||{}).outerHTML?.slice(0,200) || null })));
  console.log("LOG:", await page.evaluate(() => JSON.stringify(window.__log || [])));
  console.log("STATE:", await page.evaluate(() => document.body.innerText.replace(/\n+/g, " | ").slice(0, 300)));
  await browser.close();
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
