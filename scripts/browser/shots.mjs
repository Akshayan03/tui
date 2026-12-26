import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const URL = process.env.URL ?? "http://127.0.0.1:8790";
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
const errors = [];
for (const [name, viewport] of [["tablet", { width: 1024, height: 768 }], ["phone", { width: 390, height: 844 }]]) {
  const page = await (await b.newContext({ viewport, deviceScaleFactor: 1.5 })).newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`${name}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  const shot = async (n, full = false) => { await page.waitForTimeout(700); await page.screenshot({ path: `${out}/${name}-${n}.png`, fullPage: full }); };
  await page.goto(URL); await shot("00-welcome");
  await page.goto(`${URL}/#demo`); await page.waitForSelector(".jobs"); await shot("01-home");
  const next = () => page.click('[aria-label="Next demo step"]');
  await next(); await page.waitForSelector(".demo-tries"); await shot("02-practice");
  await page.click(".demo-tries .btn.alt"); await page.waitForTimeout(750); await page.screenshot({ path: `${out}/${name}-03-live-w.png` });
  await page.waitForSelector(".feedback"); await shot("04-not-yet"); await page.click(".feedback .btn");
  await page.click(".demo-tries .btn.big:not(.alt)"); await page.waitForTimeout(750); await page.screenshot({ path: `${out}/${name}-05-live-r.png` });
  await page.waitForSelector(".feedback"); await shot("06-yes"); await page.click(".feedback .btn");
  for (let i = 0; i < 2; i++) { await page.click(".demo-tries .btn.big:not(.alt)"); await page.waitForSelector(".feedback"); await page.click(".feedback .btn"); }
  await page.waitForSelector(".reward"); await page.waitForTimeout(1500); await shot("07-reward");
  await next(); await page.waitForSelector(".guess"); await shot("08-guess-pass");
  await page.click(".guess .btn.big"); await shot("09-guess-secret");
  await page.click(".guess .btn.big"); await shot("10-guess-pick");
  await page.click(".guess-cards .guess-card"); await shot("11-guess-reveal");
  await next(); await page.waitForSelector(".visitors"); await shot("12-tree");
  await next(); await page.waitForSelector(".journey"); await shot("13-family");
  await page.click("text=Share with therapist"); await page.waitForSelector(".qr"); await shot("14-share");
  await next(); await page.waitForSelector(".cases"); await shot("15-caseload");
  await page.click(".cases button:has-text('Ana')"); await page.waitForSelector(".share-box"); await shot("16-case", true);
  await page.click("text=Set new homework"); await page.waitForSelector(".homework"); await page.click("text=Add your own words"); await shot("17-homework", true);
}
console.log("errors:", errors.length ? errors : "none");
await b.close();
