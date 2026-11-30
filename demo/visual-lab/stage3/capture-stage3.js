// Stage 3 capture:  node demo/visual-lab/stage3/capture-stage3.js [outDir]     LAB_S=s1a,s2   only some compositions
// Three kinds of pictures (labeled on the gallery):
//   real      the actual Countertop renderer (current main code, throwaway demo data, frozen clock): the "current Countertop" comparison
//   proto     the Stage 3 prototype (stage3/kit): the proposed model made executable. Standalone, NOT Countertop code.
//   ref       the closest Wildcard prototype, as the design reference
const fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const { root, makeDataDir, startServer, runSuite } = require("../../../tests/pw-helper");
const lab = require("../lab-core");
const OUT = path.resolve(process.argv[2] || path.join(root, "visual-lab-out", "stage3"));
const ONLY = (process.env.LAB_S || "").split(",").filter(Boolean);
const MIME = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };
const staticServer = () => new Promise(res => { const s = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader("Content-Type", MIME[path.extname(p)] || "application/octet-stream"); fs.createReadStream(p).pipe(r); }); s.listen(0, "127.0.0.1", () => res({ s, base: "http://127.0.0.1:" + s.address().port })); });
const CLOSE = { s1a: ["hours", "agenda"], s1b: ["horizon", "next"], s2: ["date", "dinner"], s3: ["brief", "agenda"], s4: ["month", "week"], s5a: ["clock", "next"], s5b: ["photo", "next"], s6: ["fc", "cd"], s7: ["horizon", "stack"] };
const NIGHT = ["s1a", "s1b", "s5a", "s6", "s7"], REF = { s1b: ["w8"], s2: ["w7"], s3: ["w2"], s4: ["w1"], s5a: ["w3"], s6: ["w4", "w5"], s7: ["w8"] };
const COMPS = ["s1a", "s1b", "s2", "s3", "s4", "s5a", "s5b", "s6", "s7"].filter(c => !ONLY.length || ONLY.includes(c));
async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const ss = await staticServer(), manifest = { shots: {}, audits: {} }; Object.assign(manifest, lab.baselineInfo(), { fixedTime: lab.NOW });
  await runSuite("visual-lab-stage3", async ({ browser, onCleanup }) => {
    onCleanup(() => ss.s.close());
    const ctxFor = (vp, dsf) => browser.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: dsf || 1 });
    async function open(ctx, q) { const p = await ctx.newPage(); await ctx.route("**/*", r => r.request().url().startsWith(ss.base) || r.request().url().startsWith("data:") ? r.continue() : r.abort()); p.on("pageerror", e => console.error("\n" + q + " page error: " + e.message)); await p.goto(ss.base + "/demo/visual-lab/stage3/stage3.html?" + q, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => window.__AUDIT); await p.waitForTimeout(250); return p; }
    const rec = (id, o) => { manifest.shots[id] = o; process.stdout.write("."); };
    async function proto(id, comp, vp, extra, o) {
      const ctx = await ctxFor(vp), q = "c=" + comp + "&vp=" + vp.join("x") + (extra ? "&" + extra : ""), p = await open(ctx, q), file = id + ".png";
      await p.screenshot({ path: path.join(OUT, file) }); const a = await p.evaluate(() => window.__AUDIT); manifest.audits[id] = a; rec(id, Object.assign({ kind: "proto", file, comp, vp }, o)); await ctx.close(); return a;
    }
    async function close(id, comp, boxId, extra) {
      const ctx = await ctxFor([1920, 1080], 2), p = await open(ctx, "c=" + comp + "&vp=1920x1080" + (extra ? "&" + extra : "")), file = id + ".png";
      await p.locator('[data-box="' + boxId + '"]').screenshot({ path: path.join(OUT, file) }); rec(id, { kind: "proto", file, comp, close: boxId }); await ctx.close();
    }
    for (const c of COMPS) {
      const comp = c, L = [1920, 1080];
      await proto(c + "-land", comp, L, "", { title: "Landscape, normal household", tag: "land" });
      await proto(c + "-busy", comp, L, "fx=busy", { title: "Landscape, busy household (long titles, 20 items, 9 events today)", tag: "busy" });
      await proto(c + "-sparse", comp, L, "fx=sparse", { title: "Landscape, nearly empty content", tag: "sparse" });
      await proto(c + "-port", comp, [1080, 1920], "", { title: "Portrait (1080x1920)", tag: "port" });
      await proto(c + "-small", comp, [1280, 800], "", { title: "Small screen (Echo Show 8 class, 1280x800), same layout", tag: "small" });
      if (NIGHT.includes(c)) await proto(c + "-night", comp, L, "night=1", { title: "Night (22:10), the theme's night appearance", tag: "night" });
      for (const b of CLOSE[c] || []) await close(c + "-close-" + b, comp, b, "");
      if (c === "s5a") for (const sc of ["morning", "dusk", "sage", "snow"]) await proto(c + "-bg-" + sc, comp, L, "bg=" + sc, { title: "Different background: " + sc + " (brightness and contrast change; same layout and scrims)", tag: "bg" });
      if (c === "s5a") { const wh = "bg=snow"; }
      for (const w of REF[c] || []) { const ctx = await ctxFor(L), p = await ctx.newPage(); await ctx.route("**/*", r => r.request().url().startsWith(ss.base) || r.request().url().startsWith("data:") ? r.continue() : r.abort()); await p.goto(ss.base + "/demo/visual-lab/wildcard/protos/" + w + ".html"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600); await p.screenshot({ path: path.join(OUT, c + "-ref-" + w + ".png") }); rec(c + "-ref-" + w, { kind: "ref", file: c + "-ref-" + w + ".png", comp: c, ref: w }); await ctx.close(); }
    }
    if (!ONLY.length || ONLY.includes("e")) {
      for (const e of ["e1", "e2", "e3", "e4", "e5", "e6", "e7"]) { await proto(e + "-land", e, [1920, 1080], "", { title: e, tag: "e" }); }
      await proto("e2-port", "e2", [1080, 1920], "", { tag: "e" }); await proto("e3-port", "e3", [1080, 1920], "", { tag: "e" });
      await proto("e2-icons-emoji", "e2", [1920, 1080], "icons=emoji", { tag: "e", note: "user's explicit Emoji preference kept" });
      await proto("e2-icons-words", "e2", [1920, 1080], "icons=words", { tag: "e", note: "words only: functional icons stay" });
      await proto("e3-night", "e3", [1920, 1080], "night=1", { tag: "e" });
      await proto("e2-busy", "e2", [1920, 1080], "fx=busy", { tag: "e" }); await proto("e3-busy", "e3", [1920, 1080], "fx=busy", { tag: "e" });
      await proto("e1-small", "e1", [1280, 800], "", { tag: "e" }); await proto("e3-small", "e3", [1280, 800], "", { tag: "e" });
    }
    if (!ONLY.length || ONLY.includes("real")) {
      const data = makeDataDir("visual-lab-s3"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
      const srv = await startServer(data); onCleanup(() => srv.stop());
      await lab.installLayout(browser, srv, "everyday");
      for (const tid of ["dark", "newspaper"]) for (const [vp, tag] of [[[1920, 1080], "land"], [[1080, 1920], "port"]]) {
        const ctx = await lab.newCtx(browser, srv, vp[0], vp[1], null), p = await ctx.newPage(), file = "real-everyday-" + tid + "-" + tag + ".png";
        await lab.shoot(p, srv, { layout: "everyday" }, tid, path.join(OUT, file)); rec("real-everyday-" + tid + "-" + tag, { kind: "real", file, theme: tid, tag }); await ctx.close();
      }
    }
  });
  const mf = path.join(OUT, "manifest.json"); const old = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, "utf8")) : { shots: {}, audits: {} };
  Object.assign(old.shots, manifest.shots); Object.assign(old.audits, manifest.audits); Object.assign(old, { baselineCommit: manifest.baselineCommit, baselineVersion: manifest.baselineVersion, fixedTime: manifest.fixedTime });
  fs.writeFileSync(mf, JSON.stringify(old, null, 1)); console.log("\nwrote " + OUT);
}
main().catch(e => { console.error(e); process.exitCode = 1; });
