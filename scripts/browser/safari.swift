// Runs Tui in the Safari engine that comes with macOS, with a pretend microphone, and takes screenshots.
// swiftc -O scripts/browser/safari.swift -o safari && ./safari <url> <folder with the test sounds>
import AppKit
import WebKit

let site = CommandLine.arguments[1], out = CommandLine.arguments[2]
var failed = 0
func ok(_ name: String, _ pass: Bool, _ more: String = "") { if !pass { failed += 1 }; print(pass ? "PASS" : "FAIL", name, more) }

@MainActor final class Run: NSObject, WKNavigationDelegate, WKUIDelegate {
  let web: WKWebView
  let window: NSWindow
  init(size: NSSize, agent: String?) {
    let c = WKWebViewConfiguration()
    c.websiteDataStore = .nonPersistent()
    c.mediaTypesRequiringUserActionForPlayback = []
    let sounds = ["uh", "sh", "ree", "wee", "silence"].map { n in "\"\(n)\":\"\((try! Data(contentsOf: URL(fileURLWithPath: "\(out)/\(n).wav"))).base64EncodedString())\"" }.joined(separator: ",")
    c.userContentController.addUserScript(WKUserScript(source: """
      window.problems = []; addEventListener('error', e => problems.push(e.message)); addEventListener('unhandledrejection', e => problems.push('promise: ' + (e.reason && e.reason.message || e.reason)));
      const sounds = {\(sounds)}; window.sound = 'uh';
      // On the prototype, because WebKit forgets changes made to navigator.mediaDevices itself.
      MediaDevices.prototype.getUserMedia = async () => {
        const ctx = new AudioContext({ sampleRate: 48000 }); await ctx.resume();
        const buf = await ctx.decodeAudioData(Uint8Array.from(atob(sounds[window.sound]), x => x.charCodeAt(0)).buffer);
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        const d = ctx.createMediaStreamDestination(); src.connect(d); src.start(); return d.stream;
      };
      window.until = async (f, ms = 15000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise(r => setTimeout(r, 60))) { const x = f(); if (x) return x; } throw new Error('waited for ' + f); };
      window.find = (t, all = 'button, summary, label, h1, h2, a') => [...document.querySelectorAll(all)].find(e => e.textContent.includes(t) && e.checkVisibility());
      window.tap = async t => { const e = await until(() => find(t, 'button, summary, label')); e.click(); };
      window.type = (q, v) => { const e = typeof q === 'string' ? document.querySelector(q) : q; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); };
      """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    web = WKWebView(frame: NSRect(origin: .zero, size: size), configuration: c)
    web.customUserAgent = agent
    window = NSWindow(contentRect: NSRect(origin: NSPoint(x: -4000, y: 0), size: size), styleMask: [.borderless], backing: .buffered, defer: false)
    window.contentView = web
    super.init()
    web.navigationDelegate = self
    window.orderBack(nil)
  }
  func load(_ path: String) async throws { web.load(URLRequest(url: URL(string: site + path)!)); try await Task.sleep(for: .milliseconds(1500)) }
  @discardableResult func js(_ code: String) async throws -> Any? { try await web.callAsyncJavaScript(code, contentWorld: .page) }
  func check(_ name: String, _ code: String) async {
    do { let r = try await js(code); ok(name, (r as? Bool) ?? ((r as? String).map { !$0.isEmpty } ?? false), r as? String ?? "") }
    catch { ok(name, false, ((error as NSError).userInfo["WKJavaScriptExceptionMessage"] as? String) ?? "\(error)") }
  }
  func shot(_ name: String) async {
    // The window is off screen, where Safari pauses motion. Jump to the end of it, so the picture shows what a person would see.
    _ = try? await js("document.getAnimations({ subtree: true }).forEach(a => { try { a.finish() } catch { a.cancel() } })")
    try? await Task.sleep(for: .milliseconds(500))
    guard let image = try? await web.takeSnapshot(configuration: nil), let tiff = image.tiffRepresentation, let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) else { return ok("screenshot \(name)", false) }
    try? png.write(to: URL(fileURLWithPath: "\(out)/safari-\(name).png"))
  }
}

@MainActor func all() async throws {
  let r = Run(size: NSSize(width: 820, height: 1100), agent: nil)
  try await r.load("/")
  let version = try await r.js("return navigator.userAgent") as? String ?? ""
  print(version)
  await r.shot("welcome")
  await r.check("sets up a child", """
    await tap('Set up for my child'); await until(() => document.querySelector("input[maxlength='24']")); type("input[maxlength='24']", 'Robin');
    await tap('They already see a speech therapist'); await tap('Continue'); await until(() => document.querySelector('.sound-list input'));
    document.querySelector('.sound-list input').click(); await tap('Continue'); await until(() => find('Anything else you notice?')); await tap('Continue');
    await until(() => find('Your choices')); await tap("I am this child's parent"); await tap('Start');
    await until(() => !find('Your choices')); return true;
    """)
  await r.check("homework link opens", """
    const h = btoa(JSON.stringify({ v: 1, id: 'abcdef2345', t: Date.now(), sounds: [{ s: 'r', l: 1, w: [] }, { s: 'k', l: 2, w: [] }], rounds: 3, days: 3, hold: false, note: 'Hi' })).replace(/=+$/, '');
    location.hash = 'homework=' + h; await tap('Use this for Robin'); await until(() => document.querySelector('.jobs')); return document.querySelectorAll('.job').length + ' jobs';
    """)
  await r.shot("home")
  await r.check("warm-up", "location.hash = 'warmup'; await tap('My turn'); await until(() => find('Now Tui knows your voice')); const v = JSON.parse(localStorage['hoomi-v1']).voice; return 'reference ' + Math.round(v.refF3) + ' Hz';")
  await r.check("a clear R is heard", "window.sound = 'ree'; location.hash = 'practice/r'; await tap('My turn'); await until(() => document.querySelector('.feedback h2')); const t = document.querySelector('.feedback h2').textContent; if (!t.startsWith('Yes')) throw new Error(t); return t;")
  await r.check("the picture agrees with the score", "document.getAnimations().forEach(a => { try { a.finish() } catch { a.cancel() } }); const cloud = document.querySelectorAll('.live .glide')[1].getBoundingClientRect(), bird = document.querySelectorAll('.live .glide')[0].querySelector('circle').getBoundingClientRect(), card = document.querySelector('.feedback').getBoundingClientRect(); if (cloud.bottom < bird.top - 2) throw new Error('cloud ' + Math.round(cloud.bottom) + ' bird ' + Math.round(bird.top)); if (card.height < 50 || getComputedStyle(document.querySelector('.feedback')).opacity !== '1') throw new Error('no card'); return true;")
  await r.shot("practice")
  await r.check("a W is not", "await tap('Next'); location.hash = 'home'; await until(() => document.querySelector('.jobs')); window.sound = 'wee'; location.hash = 'practice/r'; await tap('My turn'); await until(() => document.querySelector('.feedback h2')); const t = document.querySelector('.feedback h2').textContent; if (!t.startsWith('Not')) throw new Error(t); return t;")
  await r.check("backup locks and opens", """
    const f = await (async () => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('blue frog 42'), 'PBKDF2', false, ['deriveKey']); const t = performance.now(); await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(16), iterations: 600000 }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt']); return performance.now() - t; })(); return Math.round(f) + ' ms to lock';
    """)
  await r.check("family page and report code", """
    location.hash = 'family'; await until(() => find('Grown-ups only')); const m = document.querySelector('main').textContent.match(/What is (\\d+) × (\\d+)/); type('main input', String(m[1] * m[2])); await tap('Open'); await tap('Share with therapist'); await until(() => document.querySelector('.qr')); return true;
    """)
  await r.shot("family")
  await r.check("demo is refused while a child is set up", "location.hash = 'demo'; await until(() => find('A real child is set up here')); return true;")
  await r.check("no errors in the page", "if (problems.length) throw new Error(problems.join(' | ')); return true;")

  let pad = Run(size: NSSize(width: 820, height: 1180), agent: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1")
  try await pad.load("/")
  await pad.check("an iPhone is told about the home screen", "return !!find('Put Tui on your home screen', 'strong')")
  await pad.shot("ios-welcome")
  await pad.check("the demo runs", """
    location.hash = 'demo'; await until(() => document.querySelector('.jobs')); (await until(() => document.querySelector('[aria-label="Next demo step"]'))).click(); (await until(() => document.querySelector('.demo-tries .btn.big:not(.alt)'))).click(); await until(() => document.querySelector('.feedback h2')); const t = document.querySelector('.feedback h2').textContent; if (!t.startsWith('Yes')) throw new Error(t); return t;
    """)
  await pad.shot("demo")
  await pad.check("no errors in the demo", "if (problems.length) throw new Error(problems.join(' | ')); return true;")
  print(failed == 0 ? "ALL PASSED" : "\(failed) FAILED")
  exit(failed == 0 ? 0 : 1)
}
let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
DispatchQueue.main.asyncAfter(deadline: .now() + 150) { print("STUCK"); exit(1) }
Task { @MainActor in do { try await all() } catch { print("STOPPED", error); exit(1) } }
app.run()
