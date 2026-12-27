/** Backups, pasted homework, blind review and the scoring study, in Chrome. Needs the server on 8790 and the test sounds. */
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const URL = "http://127.0.0.1:8790", T = process.env.OUT ?? "/tmp/tui";
mkdirSync(T, { recursive: true });
let bad = 0; const ok = (n, c, more = "") => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n, more); };
setTimeout(() => { console.log("STUCK"); process.exit(1); }, 170000).unref();
const errors = [];
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const device = async (wav) => {
  const c = await b.newContext({ viewport: { width: 820, height: 1100 }, acceptDownloads: true, reducedMotion: "reduce", bypassCSP: true, permissions: ["clipboard-read", "clipboard-write"] });
  if (wav) await c.addInitScript((data) => {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext({ sampleRate: 48000 });
      const buf = await ctx.decodeAudioData(Uint8Array.from(atob(data[window.sound ?? "uh"]), (x) => x.charCodeAt(0)).buffer);
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const out = ctx.createMediaStreamDestination(); src.connect(out); src.start(); window.lastStream = out.stream; return out.stream;
    };
  }, wav);
  const p = await c.newPage(); p.setDefaultTimeout(15000);
  p.on("console", (m) => m.type() === "error" && errors.push(m.text())); p.on("pageerror", (e) => errors.push(e.message));
  return p;
};
const audit = async (p, n) => { await p.waitForTimeout(300); await p.evaluate(axe); const r = await p.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })); ok(`axe ${n}`, !r.violations.length, r.violations.map((v) => `${v.id}: ${v.nodes[0].target} ${v.nodes[0].failureSummary}`).join(" | ")); };
const gate = async (p) => { await p.waitForSelector("text=Grown-ups only"); const m = (await p.textContent("main")).match(/What is (\d+) × (\d+)/); await p.fill("main input", String(m[1] * m[2])); await p.click("main form .btn"); };
const saved = (p) => p.evaluate(() => JSON.parse(localStorage["hoomi-v1"] ?? "null"));
const PASSWORD = "blue frog 42";
const save = async (p, scope, name) => {
  await p.locator(scope).getByRole("button", { name: /^Save a backup|^Save recordings/ }).click();
  await p.locator(scope).locator("input[autocomplete='new-password']").fill(PASSWORD);
  const [d] = await Promise.all([p.waitForEvent("download"), p.locator(scope).getByRole("button", { name: "Save", exact: true }).click()]);
  await d.saveAs(`${T}/${name}`); return d.suggestedFilename();
};
const wavs = Object.fromEntries(["uh", "sh", "ree", "wee", "silence"].map((n) => [n, readFileSync(`${T}/${n}.wav`).toString("base64")]));

// A family that keeps recordings, set up through pasted homework
const f = await device(wavs);
const hw = Buffer.from(JSON.stringify({ v: 1, id: "abcdef2345", t: Date.now(), sounds: [{ s: "r", l: 1, w: [] }], rounds: 3, days: 3, hold: true, note: "Go Robin!" })).toString("base64url");
await f.goto(URL); await f.screenshot({ path: `${T}/k-welcome.png` });
await f.click("text=I have a homework link or a backup"); await audit(f, "welcome, opened");
await f.fill(".bring form input >> nth=0", "hello"); await f.click(".bring form .btn >> nth=0"); ok("junk homework is explained", await f.isVisible("text=There is no complete homework in that"));
await f.fill(".bring form input >> nth=0", `This week: ${URL}/#homework=${hw} see you!`); await f.click(".bring form .btn >> nth=0");
await f.waitForSelector("text=Homework from your therapist"); await f.click("text=Set up Tui with this"); await f.fill("input[maxlength='24']", "Robin"); await f.click("text=Continue"); await f.waitForSelector("text=Anything else you notice?"); await f.click("text=Continue");
await f.check("text=Keep recordings"); await f.check("text=I am this child's parent"); await f.click("button:has-text('Start')"); await f.waitForSelector(".jobs"); ok("pasted homework sets Tui up", await f.isVisible("text=Go Robin!"));
await f.goto(`${URL}/#warmup`); await f.click("text=My turn"); await f.waitForSelector("text=Now Tui knows your voice");
await f.goto(`${URL}/#practice/r`);
// The device takes the microphone away in the middle of a try
await f.evaluate(() => (window.sound = "silence")); await f.click("text=My turn"); await f.waitForTimeout(700); await f.evaluate(() => { const [t] = window.lastStream.getTracks(); t.stop(); t.dispatchEvent(new Event("ended")); });
await f.waitForSelector("text=The microphone switched off", { timeout: 4000 }).then(() => ok("says when the microphone is taken away", true), () => ok("says when the microphone is taken away", false));
for (const [i, s] of ["ree", "ree", "wee", "ree"].entries()) {
  await f.evaluate((x) => { window.sound = x; }, s);
  if (i) { await f.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); Object.defineProperty(document, "hidden", { value: false, configurable: true }); }); }
  await f.click("text=My turn"); await f.waitForSelector(".feedback"); const t = await f.textContent(".feedback h2"); ok(`try ${i + 1}, a ${s}`, s === "ree" ? t.startsWith("Yes") : t.startsWith("Not"), t); await f.click("text=Next");
}
await f.waitForSelector(".reward");
// Blind review and the study file, from the therapist's page on this device
await f.goto(`${URL}/#therapist/this`); await gate(f); await f.waitForSelector("text=Check Tui's ear");
const review = f.locator("section", { has: f.locator("h2:has-text(\"Check Tui's ear\")") });
await f.waitForTimeout(300); ok("review hides Tui's answer first", !/Tui: |Tui said (clear|not yet)/.test(await review.innerText()), "");
await review.getByRole("button", { name: "Clear" }).first().click(); ok("then shows it", /you said clear, Tui said (clear|not yet)/.test(await review.innerText()), (await review.innerText()).match(/ree.*$|r[a-z]+: you.*/m)?.[0]);
await f.click("text=Save the recordings for a scoring study"); ok("study needs written agreement first", !(await f.isVisible("text=Save recordings")));
await f.check("text=This family has agreed in writing"); await audit(f, "therapist, this child");
const studyName = await save(f, "details:has-text('scoring study')", "study.json"); ok("study file saves", studyName.startsWith("tui-recordings-"), `${studyName}, ${Math.round(readFileSync(`${T}/study.json`).length / 1024)} kB`);
ok("nothing readable in it", !/Robin|abcdef2345|ree/.test(readFileSync(`${T}/study.json`, "utf8").slice(0, 200)));
// Reminders
await f.goto(`${URL}/#family`); await gate(f).catch(() => {}); await f.click("text=Remind us"); await f.click("[aria-label=Friday]"); await f.fill("input[type=time]", "17:15"); await audit(f, "reminders");
{ const box = f.locator("details:has-text('Remind us')"); const [d] = await Promise.all([f.waitForEvent("download"), box.getByRole("button", { name: "Add to calendar" }).click()]); await d.saveAs(`${T}/tui-time.ics`); await box.screenshot({ path: `${T}/k-remind.png` }); const ics = readFileSync(`${T}/tui-time.ics`, "utf8"); ok("reminder has the chosen days and no name", /BYDAY=MO,WE;COUNT=20/.test(ics) && /T171500/.test(ics) && !ics.includes("Robin"), d.suggestedFilename()); }
// Family backup, opened on a new device
await f.waitForSelector("text=Keep it safe"); await audit(f, "family");
// The same word three weeks apart
await f.evaluate(() => { const x = JSON.parse(localStorage["hoomi-v1"]); x.trials[0] = { ...x.trials[0], t: x.trials[0].t - 21 * 864e5 }; x.trials[3] = { ...x.trials[3], text: x.trials[0].text }; localStorage["hoomi-v1"] = JSON.stringify(x); });
await f.reload(); await f.waitForSelector(".then-now"); ok("a parent can hear then and now", (await f.locator(".then-now .chip").count()) === 2); await f.locator(".then-now .chip").first().click(); await f.waitForTimeout(400); ok("and both recordings are there", !(await f.isVisible("text=That recording is gone")));
await f.locator(".then-now").screenshot({ path: `${T}/k-then-now.png` });
await f.locator("section", { hasText: "Keep it safe" }).last().screenshot({ path: `${T}/k-safe.png` });
ok("backup saves", (await save(f, "section:has(h2:text('Keep it safe'))", "backup.json")).startsWith("tui-backup-"));
ok("says it saved", await f.isVisible("text=Keep the password safe"));
const before = await saved(f);
const n = await device(); await n.goto(URL); await n.click("text=I have a homework link or a backup");
await n.setInputFiles(".bring input[type=file]", `${T}/backup.json`); await n.fill(".bring input[type=password]", "wrong password"); await n.click(".bring form:last-child .btn"); await n.waitForSelector("text=That password doesn't open it"); ok("wrong password is explained", true);
await n.fill(".bring input[type=password]", PASSWORD); await n.click(".bring form:last-child .btn"); await n.waitForSelector(".jobs"); const after = await saved(n);
ok("the new device has everything", after.child.nickname === "Robin" && after.trials.length === before.trials.length && after.tree.flowers === before.tree.flowers, `${after.trials.length} tries, ${after.tree.flowers} flower`);
ok("but asks for its own warm-up", after.voice === null);
await n.setInputFiles("body", []).catch(() => {});
const d2 = await device(); await d2.goto(`${URL}/#demo`); await d2.waitForSelector(".jobs"); await d2.goto(`${URL}/#therapist`); await d2.click("text=Open a backup"); await d2.setInputFiles("input[type=file]", `${T}/backup.json`); await d2.fill("input[type=password]", PASSWORD); await d2.click("details form .btn"); await d2.waitForSelector("text=Hi, Robin!"); await d2.goto(`${URL}/#therapist`); await gate(d2); await d2.waitForSelector(".cases");
ok("a backup opened in the demo leaves no invented children", (await d2.locator(".cases tbody tr").count()) === 1 && !(await d2.innerText("main")).includes("invented"));
// Leaving while the microphone is still opening must not leave it on
await n.goto(`${URL}/#warmup`); ok("a slow microphone is shut if the page is left", await n.evaluate(async () => {
  let track; navigator.mediaDevices.getUserMedia = async () => { await new Promise((r) => setTimeout(r, 300)); const c = new AudioContext(); const d = c.createMediaStreamDestination(); [track] = d.stream.getTracks(); return d.stream; };
  [...document.querySelectorAll("button")].find((x) => x.textContent.includes("My turn")).click(); await new Promise((r) => setTimeout(r, 50));
  Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); await new Promise((r) => setTimeout(r, 1200)); return track.readyState === "ended";
}));
// Two therapists, then results
const listen = async (who, choose) => {
  const p = await device(); await p.goto(`${URL}/#study`); await gate(p); await p.waitForSelector("text=Your initials"); if (who === "AB") await audit(p, "study"); 
  await p.fill("input[maxlength='12']", who); await p.setInputFiles("input[type=file]", `${T}/study.json`); await p.fill("input[type=password]", PASSWORD); await p.click("text=Start listening"); await p.waitForSelector(".listen-word");
  if (who === "AB") { await audit(p, "listening"); await p.screenshot({ path: `${T}/k-listen.png` }); ok("listening shows no answer from Tui", !(await p.innerText("main")).includes("Tui")); ok("can't answer before playing", await p.locator("button:has-text('Not yet')").isDisabled()); }
  let i = 0; while (await p.locator(".listen-word").count()) { await p.locator(".listen .btn.big").click(); await p.keyboard.press(choose(i++)); await p.waitForTimeout(80); if (who === "AB" && i === 2) { await p.reload(); await p.waitForSelector("text=Your initials"); await p.fill("input[maxlength='12']", "ab"); await p.setInputFiles("input[type=file]", `${T}/study.json`); await p.fill("input[type=password]", PASSWORD); await p.click("text=Start listening"); await p.waitForSelector(".listen-word"); ok("picks up where they left off", (await p.innerText("main")).includes("3 of 4")); } }
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("text=Save my answers")]); await d.saveAs(`${T}/${who}.csv`); return p;
};
await listen("AB", () => "1"); const r = await listen("CD", (i) => (i ? "1" : "2"));
await r.click("text=Close"); await r.click("role=tab[name=Results]"); await r.setInputFiles("input[type=file]", [`${T}/AB.csv`, `${T}/CD.csv`]); await r.waitForSelector(".stats"); const said = await r.innerText("main");
ok("results compare all three", said.includes("AB and CD") && said.includes("75%")); ok("and refuse to conclude from four", said.includes("Too early to say")); await audit(r, "results"); await r.screenshot({ path: `${T}/k-results.png` });
await r.setInputFiles("input[type=file]", [`${T}/AB.csv`, `${T}/study.json`]); await r.waitForSelector("text=isn't a file of study answers"); ok("wrong file is explained", true);
// A therapist's list moves to another device
const t = await device(); await t.goto(`${URL}/#therapist`); await gate(t); await t.click("text=Add a child"); await t.fill("input[maxlength='12']", "JB"); await t.click("form >> text=Add"); await t.waitForSelector(".homework"); await t.click(".back"); await t.waitForSelector(".cases"); await audit(t, "caseload"); await t.screenshot({ path: `${T}/k-caseload.png`, fullPage: true });
await save(t, "section:has(h2:text('Keep it safe'))", "caseload.json");
const t2 = await device(); await t2.goto(`${URL}/#therapist`); await gate(t2); await t2.click("text=Open a backup"); await t2.setInputFiles("input[type=file]", `${T}/caseload.json`); await t2.fill("input[type=password]", PASSWORD); await t2.click("details form .btn"); await t2.waitForSelector(".cases >> text=JB"); ok("caseload opens on another device", true);
ok("no console errors", !errors.length, errors.slice(0, 5).join(" | "));
console.log(bad ? `${bad} FAILED` : "ALL PASSED"); await b.close(); process.exit(bad ? 1 : 0);
