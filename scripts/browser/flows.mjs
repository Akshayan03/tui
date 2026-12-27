import { chromium } from "playwright-core";
import { readFileSync, rmSync } from "node:fs";
const URL = "http://127.0.0.1:8790", T = process.env.OUT ?? "/tmp/tui";
const exe = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
let bad = 0; const ok = (n, c, more = "") => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n, more); };
const errors = [], outside = new Set();
const watch = (p, n) => { p.on("console", (m) => m.type() === "error" && !m.text().includes("ERR_INTERNET_DISCONNECTED") && errors.push(`${n}: ${m.text()}`)); p.on("pageerror", (e) => errors.push(`${n}: ${e.message}`)); p.on("request", (r) => { const u = new globalThis.URL(r.url()); if (u.protocol.startsWith("http") && u.host !== "127.0.0.1:8790") outside.add(u.host); if (r.method() !== "GET") outside.add(`${r.method()} ${u.pathname}`); }); };
const gate = async (p) => { await p.waitForSelector("text=Grown-ups only"); const m = (await p.textContent("main")).match(/What is (\d+) × (\d+)/); await p.fill("main input", String(m[1] * m[2])); await p.click("main form .btn"); };
setTimeout(() => { console.log("STUCK"); process.exit(1); }, 170000).unref();
const b = await chromium.launch({ executablePath: exe, headless: true });
// 1. A therapist with nothing set up makes homework
const tctx = await b.newContext({ viewport: { width: 1200, height: 860 }, permissions: ["clipboard-read", "clipboard-write"] });
const t = await tctx.newPage(); watch(t, "therapist");
await t.goto(URL); await t.click("text=I'm a therapist"); await gate(t); await t.waitForSelector(".empty"); await t.screenshot({ path: `${T}/f-empty.png` });
await t.click("text=Add a child"); await t.fill("input[maxlength='12']", "JB"); await t.click("form >> text=Add");
await t.waitForSelector(".homework"); await t.selectOption(".homework select", "r");
await t.getByRole("radio", { name: "Syllable" }).click();
await t.click("text=Add your own words"); await t.fill(".hw-sound input", "robot, red rug, water"); 
await t.locator(".hw-sound button.quiet").click();
await t.fill("input[maxlength='160']", "Great growling, keep it up!");
await t.screenshot({ path: `${T}/f-editor.png`, fullPage: true });
await t.click("text=Make the link"); await t.waitForSelector(".qr"); await t.click("text=Copy link");
const link = await t.evaluate(() => navigator.clipboard.readText());
ok("homework link is a fragment", link.startsWith(`${URL}/#homework=`), `${link.length} chars`);
const qr = await t.locator(".qr").evaluate(async (svg) => {
  if (!("BarcodeDetector" in window)) return "no detector";
  const img = new Image(); img.src = "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(svg).replace("<svg", '<svg width="600" height="600"')); await img.decode();
  const c = new OffscreenCanvas(600, 600); c.getContext("2d").drawImage(img, 0, 0, 600, 600);
  return (await new BarcodeDetector({ formats: ["qr_code"] }).detect(c))[0]?.rawValue ?? "nothing found";
});
ok("QR code reads back as the same link", qr === link, qr === link ? "" : qr.slice(0, 60));
await t.pdf({ path: `${T}/f-print.pdf` }).catch((e) => ok("print", false, e.message));
// 2. The family opens it on its own device, with a real microphone stream
const dir = `${T}/family-profile`; rmSync(dir, { recursive: true, force: true });
const family = async (wav) => {
  const c = await chromium.launchPersistentContext(dir, { executablePath: exe, headless: true, viewport: { width: 820, height: 1100 }, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
  await c.grantPermissions(["clipboard-read", "clipboard-write"], { origin: URL });
  await c.addInitScript((data) => {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext({ sampleRate: 48000 });
      const buf = await ctx.decodeAudioData(Uint8Array.from(atob(data), (x) => x.charCodeAt(0)).buffer);
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const out = ctx.createMediaStreamDestination(); src.connect(out); src.start(); return out.stream;
    };
  }, readFileSync(`${T}/${wav}.wav`).toString("base64"));
  const p = c.pages()[0]; watch(p, "family"); p.setDefaultTimeout(15000); return [c, p];
};
let [c, p] = await family("uh");
await p.goto(link); await p.waitForSelector("text=Homework from your therapist"); await p.screenshot({ path: `${T}/f-incoming.png` });
await p.click("text=Set up Tui with this"); ok("link leaves the address bar", !(await p.evaluate(() => location.href)).includes("homework="));
await p.fill("input[maxlength='24']", "Robin"); await p.click("text=Continue"); await p.waitForSelector("text=Anything else you notice?"); await p.click("text=Continue");
await p.waitForSelector("text=Your choices"); await p.check("text=I am this child's parent"); await p.click("button:has-text('Start')");
await p.waitForSelector(".jobs, .kid"); await p.screenshot({ path: `${T}/f-home.png` });
ok("home shows the therapist's note", await p.isVisible("text=Great growling"));
await p.goto(`${URL}/#warmup`); await p.waitForSelector("text=uhhh"); await p.click("text=My turn"); await p.waitForSelector("text=Now Tui knows your voice", { timeout: 15000 }); ok("warm-up through an audio stream", true);
await c.close();
[c, p] = await family("ree");
await p.goto(`${URL}/#practice/r`); 
for (let i = 0; i < 4; i++) { await p.click("text=My turn"); await p.waitForSelector(".feedback", { timeout: 15000 }); if (!i) ok("clear R through an audio stream", await p.isVisible("text=Yes!"), await p.textContent(".feedback h2")); await p.click("text=Next"); }
await p.waitForSelector(".reward"); ok("round ends with a flower", true); await c.close();
[c, p] = await family("silence"); await p.goto(`${URL}/#practice/r`); const n0 = await p.evaluate(() => JSON.parse(localStorage["hoomi-v1"]).trials.length);
await p.click("text=My turn"); await p.waitForSelector("text=My turn", { timeout: 20000 }); await p.waitForTimeout(500);
ok("silence is not counted as a try", (await p.evaluate(() => JSON.parse(localStorage["hoomi-v1"]).trials.length)) === n0);
ok("no recordings kept by default", await p.evaluate(async () => { const d = await indexedDB.databases(); if (!d.some((x) => x.name === "hoomi-clips")) return true; return new Promise((r) => { const q = indexedDB.open("hoomi-clips"); q.onsuccess = () => { const s = [...q.result.objectStoreNames]; if (!s.length) return r(true); q.result.onerror = () => r("error"); const g = q.result.transaction(s).objectStore(s[0]).count(); g.onsuccess = () => r(g.result === 0); }; }); }));
// 3. The report goes back
await p.goto(`${URL}/#family`); await gate(p);
await p.click("text=Share with therapist"); await p.waitForSelector(".qr"); await p.click("text=Copy link"); const report = await p.evaluate(() => navigator.clipboard.readText());
const body = Buffer.from(report.split("report=")[1], "base64url").toString("latin1");
ok("report has no nickname in it", !report.includes("Robin") && !body.includes("Robin"), `${report.length} chars`);
await p.waitForTimeout(500);
// 4. offline
await p.reload(); await p.waitForTimeout(1500); await c.setOffline(true); await p.goto(`${URL}/#home`); await p.reload(); await p.waitForSelector(".jobs", { timeout: 8000 }).then(() => ok("opens offline", true), () => ok("opens offline", false)); await c.setOffline(false);
await c.close();
await t.goto(report); await t.waitForSelector("h1"); await t.screenshot({ path: `${T}/f-report.png` });
const add = t.locator("button:has-text('Add to JB')"); ok("report finds the right child by itself", await add.count() === 1); await add.click(); await t.waitForSelector("text=Practice at home"); await t.screenshot({ path: `${T}/f-case.png`, fullPage: true });
ok("therapist sees 4 tries", (await t.textContent("main")).includes("4 tries this week"));
await t.goto(`${URL}/#homework=abc`); ok("broken link is explained", await t.isVisible("text=This link is incomplete"));
// 5. accessibility
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const a = await (await b.newContext({ viewport: { width: 1024, height: 768 }, reducedMotion: "reduce", bypassCSP: true })).newPage(); watch(a, "axe");
const audit = async (n) => { await a.waitForTimeout(400); await a.evaluate(axe); const r = await a.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })); ok(`axe ${n}`, !r.violations.length, r.violations.map((v) => `${v.id}(${v.nodes.length}): ${v.nodes[0].target} ${v.nodes[0].failureSummary?.split("\n")[1] ?? ""}`).join(" | ")); };
await a.goto(URL); await audit("welcome"); await a.goto(`${URL}/#demo`); await a.waitForSelector(".jobs"); await audit("home");
for (const v of ["practice/r", "guess/k", "tree", "family", "therapist", "therapist/sampleana", "warmup", "talk", "mytalk", "privacy"]) { await a.goto(`${URL}/#${v}`); await audit(v); }
ok("no console errors", !errors.length, errors.slice(0, 5).join(" | ")); ok("nothing sent to another host, no POSTs", !outside.size, [...outside].join(", "));
console.log(bad ? `${bad} FAILED` : "ALL PASSED"); await b.close(); process.exit(bad ? 1 : 0);
