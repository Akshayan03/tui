/**
 * Films the demo with captions: `node scripts/browser/video.mjs <out.mp4>`. Needs the built app on 8790, Chrome and ffmpeg.
 * Everything on screen is the real app. The voice is the demo's computer voice, added where the app plays it.
 */
import { spawn, spawnSync } from "node:child_process";
import { chromium } from "playwright-core";
const URL = process.env.URL ?? "http://127.0.0.1:8790", T = process.env.OUT ?? "/tmp/tui", file = process.argv[2] ?? `${T}/tui-demo.mp4`;
const FPS = 30, W = 1920, H = 1080;
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
const page = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 })).newPage();
page.setDefaultTimeout(20000);
const errors = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.addInitScript(() => addEventListener("DOMContentLoaded", () => {
  const add = (html) => { const e = document.createElement("div"); e.innerHTML = html; document.documentElement.append(...e.children); };
  add(`<style>
    .demo-bar, .demo-pill { display: none !important; }
    #cap { position: fixed; z-index: 99; left: 50%; bottom: 22px; transform: translateX(-50%); max-width: 1080px; width: max-content; padding: 14px 28px; border-radius: 20px; background: #1b2550; color: #fff; font: 650 25px/1.35 "Figtree Variable", system-ui; text-align: center; transition: opacity .25s; opacity: 0; }
    #card { position: fixed; z-index: 100; inset: 0; display: grid; place-content: center; justify-items: center; gap: 14px; background: #d7edfb; color: #1b2550; text-align: center; font: 500 27px/1.45 "Figtree Variable", system-ui; transition: opacity .5s; opacity: 0; pointer-events: none; }
    #card img { width: 190px; } #card b { font: 700 62px/1.1 Andika; }
    #dot { position: fixed; z-index: 98; width: 46px; height: 46px; margin: -23px; border-radius: 50%; background: #1b255044; border: 3px solid #1b2550aa; left: 640px; top: 760px; transition: left .55s cubic-bezier(.4,0,.2,1), top .55s cubic-bezier(.4,0,.2,1), transform .15s, opacity .3s; opacity: 0; pointer-events: none; }
    #dot.down { transform: scale(.7); }
  </style><div id="cap"></div><div id="card"></div><div id="dot"></div>`);
}));
const wait = (ms) => page.waitForTimeout(ms);
const say = async (text) => { await page.evaluate((t) => { const c = document.getElementById("cap"); if (t) c.textContent = t; c.style.opacity = t ? 1 : 0; }, text); };
const card = (html) => page.evaluate((h) => { const c = document.getElementById("card"); if (h) c.innerHTML = h; c.style.opacity = h ? 1 : 0; }, html);
const tap = async (what) => {
  const l = typeof what === "string" ? page.locator(what).first() : what;
  await l.scrollIntoViewIfNeeded(); const r = await l.boundingBox();
  await page.evaluate(([x, y]) => { const d = document.getElementById("dot"); d.style.left = `${x}px`; d.style.top = `${y}px`; d.style.opacity = 1; }, [r.x + r.width / 2, r.y + Math.min(r.height / 2, 60)]);
  await wait(650); await page.evaluate(() => document.getElementById("dot").classList.add("down")); await wait(130);
  await l.click(); await page.evaluate(() => { const d = document.getElementById("dot"); d.classList.remove("down"); clearTimeout(window.fade); window.fade = setTimeout(() => (d.style.opacity = 0), 450); });
};
const glide = (y) => page.evaluate((top) => scrollTo({ top, behavior: "smooth" }), y);

const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", FPS, "-i", "-", "-vf", `scale=${W}:${H}:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", `${T}/silent.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
let frame = null, started = 0, written = 0;
const cdp = await page.context().newCDPSession(page);
cdp.on("Page.screencastFrame", (f) => { frame = Buffer.from(f.data, "base64"); void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }); });
await page.goto(URL); await page.waitForFunction(() => document.fonts.ready.then(() => true));
await page.goto(`${URL}/#demo`); await page.waitForSelector(".jobs");
await card(`<img src="/icon.svg" alt=""><b>Tui</b><span>Speech practice kids can see.</span>`); await wait(900);
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W, maxHeight: H });
while (!frame) await wait(20);
started = Date.now();
const pump = setInterval(() => { for (const due = ((Date.now() - started) * FPS) / 1000; written < due; written++) ff.stdin.write(frame); }, 12);
const heard = []; const now = () => Date.now() - started;

await wait(2600); await card(null); await wait(500);
await say("Mika is 7 and says “wabbit”. This is today's homework, set by a therapist."); await glide(90); await wait(4600);
await tap(".job"); await page.waitForSelector(".demo-tries"); await say("First, a W. The cloud stays up."); await wait(1900);
const speak = async (clear) => { const l = page.locator(clear ? ".demo-tries .btn.big:not(.alt)" : ".demo-tries .btn.alt"); const text = (await l.textContent()).match(/“(.+)”/)[1]; await tap(l); heard.push({ at: now(), clear, text }); await page.waitForSelector(".feedback"); };
await speak(false); await wait(2900); await tap(".feedback .btn");
await say("Now a real R, and it comes down."); await wait(1200); await speak(true); await wait(2600);
await say("That's the sound itself, measured on this device. Nothing is uploaded."); await wait(3600); await tap(".feedback .btn");
await wait(500); await speak(true); await wait(900); await tap(".feedback .btn"); await wait(400); await speak(true); await wait(900); await tap(".feedback .btn");
await page.waitForSelector(".reward"); await say("Finish a round and Tui's tree gets a flower. It's for trying, not for being right."); await wait(4400);
await page.evaluate(() => (location.hash = "guess/k")); await page.waitForSelector(".guess"); await say("Software can't judge every sound, and Tui says so."); await wait(2800);
await tap(".guess .btn.big"); await say("So the child says a secret word…"); await wait(2400); await tap(".guess .btn.big"); await say("…and a parent, who can't see it, picks what they heard."); await wait(2900);
await tap(".guess-cards .guess-card"); await wait(2500);
await page.evaluate(() => (location.hash = "tree")); await page.waitForSelector(".visitors"); await say("No streaks. A sick day costs nothing."); await wait(3300);
await page.evaluate(() => (location.hash = "family")); await page.waitForSelector(".journey"); await say("Parents get a path, not a grade."); await wait(1700); await glide(330); await wait(2600); await glide(0); await wait(800);
await tap("text=Share with therapist"); await page.waitForSelector(".qr"); await say("One tap shares the week: numbers only. No name, no recordings."); await wait(3900);
await page.evaluate(() => { location.hash = "therapist"; scrollTo(0, 0); }); await page.waitForSelector(".cases"); await say("Therapists see who needs them first."); await wait(3500);
await tap(".cases button:has-text('Ana')"); await page.waitForSelector(".share-box"); await wait(1200);
await tap("text=Set new homework"); await page.waitForSelector(".homework"); await say("Next week is already filled in, and they can change anything."); await wait(3800);
await tap("text=Make the link"); await page.waitForSelector(".qr"); await page.evaluate(() => scrollTo(0, 0)); await say("The family scans this. No account, no download."); await wait(3900);
await say(null); await card(`<img src="/icon.svg" alt=""><b>Tui</b><span>A working prototype, looking for its first therapists.<br><small>Made-up children and a computer voice. The scoring is real.</small></span>`); await wait(3600);

clearInterval(pump); const seconds = now() / 1000; ff.stdin.end(); await new Promise((r) => ff.on("close", r)); await b.close();
// The app starts the voice a moment after the tap, once its microphone is open.
const wavs = heard.flatMap((h) => ["-i", `${T}/say-${h.text}.wav`]);
const mix = heard.map((h, i) => `[${i + 1}:a]adelay=${Math.round(h.at + 60)}:all=1,volume=0.5[a${i}]`).join(";") + `;${heard.map((_, i) => `[a${i}]`).join("")}amix=inputs=${heard.length}:normalize=0,apad,atrim=0:${seconds}[a]`;
const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${T}/silent.mp4`, ...wavs, "-filter_complex", mix, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", file], { stdio: "inherit" });
console.log(r.status === 0 ? `${file}, ${Math.round(seconds)} seconds, ${written} frames, voice at ${heard.map((h) => `${(h.at / 1000).toFixed(1)}s ${h.text}`).join(", ")}` : "The sound could not be added.");
console.log("errors:", errors.length ? errors : "none"); process.exit(r.status || (errors.length ? 1 : 0));
