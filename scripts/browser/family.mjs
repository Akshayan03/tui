// Brothers and sisters, two tabs, fresh words, reading aloud and the garden.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const URL = "http://127.0.0.1:8790", T = process.env.OUT ?? "/tmp/tui";
const exe = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
let bad = 0; const ok = (n, c, more = "") => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n, more); };
const errors = [];
setTimeout(() => { console.log("STUCK"); process.exit(1); }, 170000).unref();
const gate = async (p) => { await p.waitForSelector("text=Grown-ups only"); const m = (await p.textContent("main")).match(/What is (\d+) × (\d+)/); await p.fill("main input", String(m[1] * m[2])); await p.click("main form .btn"); };
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const audit = async (p, n) => { await p.waitForTimeout(400); await p.evaluate(axe); const r = await p.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })); ok(`axe ${n}`, !r.violations.length, r.violations.map((v) => `${v.id}: ${v.nodes[0].target}`).join(" | ")); };
const saved = (p) => p.evaluate(() => { const here = JSON.parse(localStorage["hoomi-v1"]); return { here, others: JSON.parse(localStorage["tui-others-v1"] ?? "[]") }; });
const homework = (id, s, note) => `${URL}/#homework=${Buffer.from(JSON.stringify({ v: 1, id, t: Date.now(), sounds: [{ s, l: 1, w: [] }], rounds: 3, days: 3, hold: false, note })).toString("base64url")}`;

const b = await chromium.launch({ executablePath: exe, headless: true, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
const c = await b.newContext({ viewport: { width: 1024, height: 768 }, reducedMotion: "reduce", bypassCSP: true });
await c.addInitScript((data) => {
  // What Tui says out loud, without waiting for a voice.
  window.said = [];
  const voice = { name: "Samantha", lang: "en-US", localService: true };
  Object.defineProperty(window, "speechSynthesis", { value: { getVoices: () => [voice], cancel() {}, addEventListener() {}, speak(u) { window.said.push(u.text); setTimeout(() => u.onend?.(), 10); } } });
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  navigator.mediaDevices.getUserMedia = async () => {
    const ctx = new AudioContext({ sampleRate: 48000 });
    const buf = await ctx.decodeAudioData(Uint8Array.from(atob(data), (x) => x.charCodeAt(0)).buffer);
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const out = ctx.createMediaStreamDestination(); src.connect(out); src.start(); return out.stream;
  };
}, readFileSync(`${T}/ree.wav`).toString("base64"));
const page = async (n) => { const p = await c.newPage(); p.setDefaultTimeout(12000); p.on("console", (m) => m.type() === "error" && errors.push(`${n}: ${m.text()}`)); p.on("pageerror", (e) => errors.push(`${n}: ${e.message}`)); return p; };
const p = await page("family");
const steps = [];
const setUp = async (name, age) => {
  await p.fill("input[maxlength='24']", name); await p.selectOption("select", String(age)); await p.click("text=Continue"); while (!(await p.isVisible("text=Your choices"))) { steps.push(await p.textContent("h1")); await p.click("text=Continue"); await p.waitForTimeout(60); }
  await p.check("text=I am this child's parent"); await p.click("button:has-text('Start')");
};

// 1. A parent with no therapist looks around first
await p.goto(URL); await p.click("text=Set up for my child"); await setUp("Mika", 7);
ok("setup asks one thing at a time", steps.join() === "Any tricky sounds?,Anything else you notice?", steps.join()); await p.waitForSelector("text=Let's play copycat!"); await p.click("text=Do this later"); await p.waitForSelector(".jobs");
ok("the speech check can wait, and stays on the home page", await p.isVisible("text=Copycat"));
await p.click("text=Copycat"); await p.waitForSelector("text=Let's play copycat!"); await p.click(".back"); await p.waitForSelector(".jobs");
ok("one child sees no switcher", (await p.locator(".me").count()) === 0);

// 2. A code for a brother does not land on Mika
await p.goto(homework("samcode2345", "r", "Hi Sam")); await p.waitForSelector("text=Homework from your therapist");
await p.click("text=It's for another child"); await gate(p); await audit(p, "add a child"); await setUp("Sam", 5);
await p.waitForSelector(".me"); let s = await saved(p);
ok("homework went to the new child only", s.here.child.nickname === "Sam" && s.here.homework.id === "samcode2345" && s.others[0].child.nickname === "Mika" && !s.others[0].homework);
await p.click(".me"); await audit(p, "who"); await p.screenshot({ path: `${T}/w-who.png` }); await p.click(".face-pick >> text=Mika"); await p.waitForSelector("text=Hi, Mika!");
await p.goto(homework("samcode2345", "r", "Week two")); await p.waitForSelector("text=Homework from your therapist");
ok("next week's code already knows whose it is", (await p.locator("button:has-text('Use this for')").allTextContents()).join().includes("Sam") && !(await p.isVisible("text=Use this for Mika")));
await p.click("text=Use this for Sam"); await p.waitForSelector("text=Hi, Sam!"); ok("and switches to them", await p.isVisible("text=Week two"));
const p2 = await page("new visit"); await p2.goto(URL); ok("asks who is playing on each visit", await p2.waitForSelector("text=Who's playing?").then(() => true)); await p2.click(".face-pick >> text=Sam"); ok("tapping whoever played last works too", await p2.waitForSelector("text=Hi, Sam!").then(() => true)); await p2.close();

// 3. Practice: words read aloud, and new ones next time
await p.evaluate(() => { const x = JSON.parse(localStorage["hoomi-v1"]); x.voice = { refF3: 3300, shCentroid: 4000, sampleRate: 48000 }; x.levels.r = 1; x.homework.hold = true; localStorage["hoomi-v1"] = JSON.stringify(x); });
await p.reload(); await p.goto(`${URL}/#practice/r`); const said = [];
for (let i = 0; i < 4; i++) { said.push(await p.textContent(".kid-word")); await p.click("text=My turn"); await p.waitForSelector(".feedback, h2:has-text('Grown-up')"); if (!i) { await p.waitForTimeout(700); const out = await p.evaluate(() => window.said); ok("a 5-year-old hears the answer", out.some((x) => /clear R|What did you hear/.test(x)), out.at(-1)); } if (!(await p.isVisible(".feedback"))) await p.click("text=Not yet"); await p.click("text=Next"); }
await p.waitForSelector(".reward"); await p.click("text=Stop here"); await p.click(".job >> nth=0"); await p.waitForSelector(".kid-word");
const first = await p.textContent(".kid-word"); ok("coming back starts with a different word", !said.includes(first), `${said.join(" ")}, then ${first}`);

// 4. Two tabs
await p.goto(`${URL}/#therapist`); await gate(p); await p.waitForSelector(".cases"); ok("therapist page lists both children", (await p.locator(".cases tbody tr").count()) === 2);
const add = async (q, label) => { await q.click("button:has-text('Add a child')"); await q.fill("input[maxlength='12']", label); await q.click("form >> text=Add"); await q.waitForSelector(".homework"); };
const q = await page("other tab"); await q.goto(`${URL}/#therapist`); await gate(q); await add(q, "BB");
await p.waitForSelector(".cases >> text=BB"); ok("a child added in another tab shows up here", true);
await add(p, "CC"); const list = await p.evaluate(() => JSON.parse(localStorage["tui-caseload-v1"]).cases.map((x) => x.label)); ok("and neither tab loses the other's", list.join() === "BB,CC", list.join());
await q.close();

// 5. The garden
await p.evaluate(() => { const x = JSON.parse(localStorage["hoomi-v1"]); x.tree = { flowers: 60, day: "", today: 0 }; localStorage["hoomi-v1"] = JSON.stringify(x); });
await p.goto(`${URL}/#tree`); await p.reload(); await p.waitForSelector(".garden"); await audit(p, "garden"); await p.screenshot({ path: `${T}/w-garden.png` });
ok("a second tree is growing", (await p.locator(".garden-tree").count()) === 2); await p.click("text=Penguin"); await p.waitForTimeout(100);
ok("tapping a visitor says its fact", (await p.evaluate(() => window.said.at(-1))).startsWith("Penguin."));
await p.click(".garden-tree >> nth=0"); ok("the full tree is still there", await p.isVisible("text=Rainbow"));

// 6. Deleting one child leaves the other
await p.goto(`${URL}/#family`); await gate(p).catch(() => {}); await p.waitForSelector("text=Sam's week"); await audit(p, "family with two");
await p.click("button:has-text(\"Delete Sam's data\")"); await p.click("button:has-text('Delete Sam')"); await p.waitForSelector("text=Hi, Mika!"); s = await saved(p);
ok("only Sam is gone", s.here.child.nickname === "Mika" && !s.others.length);

// 6b. A homework link opened in the middle of the demo
const c2 = await b.newContext(); const d = await c2.newPage(); d.setDefaultTimeout(12000); await d.goto(`${URL}/#demo`); await d.waitForSelector(".jobs"); await d.goto(homework("leocode2345", "k", "Hi Leo")); await d.waitForSelector("text=Homework from your therapist");
ok("the demo can show the whole loop in one browser", await d.isVisible("text=Use this for Mika")); await d.click("text=It's for another child"); await d.fill("input[maxlength='24']", "Leo"); await d.click("text=Continue"); await d.click("text=Continue"); await d.check("text=I am this child's parent"); await d.click("button:has-text('Start')"); await d.waitForSelector("text=Hi, Leo!");
const left = await d.evaluate(() => localStorage["hoomi-v1"] + localStorage["tui-others-v1"] + localStorage["tui-caseload-v1"]); ok("a real child replaces the invented ones", left.includes("Leo") && !/Mika|sample/.test(left)); await c2.close();

// 7. Offline after one visit, even pages nobody opened, and wifi that hangs
const c3 = await b.newContext(); const o = await c3.newPage(); o.setDefaultTimeout(12000); await o.goto(`${URL}/#demo`); await o.waitForSelector(".jobs");
await o.waitForFunction(async () => { const want = await fetch("/app-files.json").then((r) => r.json()); const kept = (await (await caches.open("tui-app-v1")).keys()).map((r) => new URL(r.url).pathname); return want.every((f) => kept.includes(f)); }); ok("one visit keeps the whole app", true);
await c3.setOffline(true); await o.reload(); await o.goto(`${URL}/#therapist`); ok("pages never opened work offline", await o.waitForSelector("text=Caseload").then(() => true)); await c3.setOffline(false);
await c3.route("**/*", () => {}); const t0 = Date.now(); await o.goto(`${URL}/?again`); await o.waitForSelector(".jobs"); ok("wifi that hangs doesn't stop it opening", Date.now() - t0 < 6000, `${Date.now() - t0} ms`);
await c3.close();
ok("no console errors", !errors.length, errors.slice(0, 4).join(" | "));
console.log(bad ? `${bad} FAILED` : "ALL PASSED"); await b.close(); process.exit(bad ? 1 : 0);
