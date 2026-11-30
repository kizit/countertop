// Stage 2W capture: draws every Wildcard concept's pictures.
//   node demo/visual-lab/wildcard/capture-wildcard.js [outDir]       LAB_W=w1,w4   only some concepts
// Two kinds of pictures, labeled differently on the review page:
//   kind "real":  the actual Countertop renderer (real tiles, theme engine, demo data) with a theme and/or a little CSS/JS overlay
//                 (the lab's variant mechanism, so nothing in tools/ changes). Level 1 = settings only, Level 2 = proposed extensions.
//   kind "proto": a standalone HTML/CSS/JS prototype in protos/ drawn with the same made-up household (shared/household.js).
//                 Level 3, not Countertop code. Pages are served from this repo by a tiny local server; no network.
const fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const { root, makeDataDir, startServer, runSuite } = require("../../../tests/pw-helper");
const lab = require("../lab-core");
const OUT = path.resolve(process.argv[2] || path.join(root, "visual-lab-out", "wildcard"));
const ONLY = (process.env.LAB_W || "").split(",").filter(Boolean);
const dir = path.join(__dirname, "concepts");
const CONCEPTS = fs.readdirSync(dir).filter(f => /^w\d.*\.js$/.test(f)).sort().map(f => require("./concepts/" + f)).filter(c => !ONLY.length || ONLY.includes(c.id));
const MIME = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };
function staticServer() {
  const s = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split("?")[0]));
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.statusCode = 404; return r.end(); }
    r.setHeader("Content-Type", MIME[path.extname(p)] || "application/octet-stream"); fs.createReadStream(p).pipe(r); });
  return new Promise(res => s.listen(0, "127.0.0.1", () => res({ s, base: "http://127.0.0.1:" + s.address().port })));
}
async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const mf = path.join(OUT, "manifest.json"), manifest = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, "utf8")) : { concepts: {} };
  Object.assign(manifest, lab.baselineInfo(), { fixedTime: lab.NOW, timeZone: lab.TZ });
  const ss = await staticServer();
  await runSuite("visual-lab-wildcard", async ({ browser, onCleanup }) => {
    onCleanup(() => ss.s.close());
    const data = makeDataDir("visual-lab-w"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    for (const c of CONCEPTS) {
      fs.mkdirSync(path.join(OUT, c.id), { recursive: true });
      const rec = { id: c.id, shots: [] };
      for (const sh of c.shots) {
        const file = c.id + "/" + sh.id + ".png", out = path.join(OUT, file), [W, H] = sh.vp || [1920, 1080];
        try {
          if (sh.kind === "real") {
            if (sh.layout) await lab.installLayout(browser, srv, sh.layout, sh.prep);
            const ctx = await lab.newCtx(browser, srv, W, H, sh.variant ? Object.assign({ id: c.id + sh.id }, sh.variant) : null), p = await ctx.newPage();
            await lab.shoot(p, srv, sh.scene || { layout: sh.layout }, sh.theme || "own", out, sh.variant);
            await ctx.close();
          } else {
            const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: sh.dsf || 1 }), p = await ctx.newPage();
            await ctx.route("**/*", r => r.request().url().startsWith(ss.base) || r.request().url().startsWith("data:") ? r.continue() : r.abort());
            p.on("pageerror", e => console.error("\n" + file + " page error: " + e.message));
            await p.goto(ss.base + "/demo/visual-lab/wildcard/protos/" + c.id + ".html" + (sh.q || ""), { waitUntil: "load" });
            await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(sh.wait || 500);
            const sel = sh.sel === false ? null : sh.sel || (sh.close ? "[data-shot=" + sh.id + "]" : null);
            if (sel) { const el = p.locator(sel).first(); await el.screenshot({ path: out, animations: "disabled" }); }
            else await p.screenshot({ path: out, animations: "disabled" });
            await ctx.close();
          }
          rec.shots.push({ id: sh.id, file }); process.stdout.write(".");
        } catch (e) { console.error("\n" + file + ": " + e.message); }
      }
      manifest.concepts[c.id] = rec; console.log("\n" + c.id + ": " + rec.shots.length + " pictures");
    }
  });
  fs.writeFileSync(mf, JSON.stringify(manifest, null, 1)); console.log("wrote " + OUT);
}
main().catch(e => { console.error(e); process.exitCode = 1; });
