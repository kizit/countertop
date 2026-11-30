// node demo/visual-lab/stage3c/capture.js [outDir]   LAB_C=c1,c2   LAB_X=1 also the extra pictures
// Headless Chromium only, offline (every non-local request is aborted). Twelve primary pictures (3 compositions x 4 moments) plus a few close-ups.
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../../..");
const OUT = path.resolve(process.argv[2] || path.join(root, "visual-lab-out", "stage3c"));
const MIME = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };
const ONLY = (process.env.LAB_C || "").split(",").filter(Boolean);
const COMPS = ["c1", "c2", "c3"].filter(c => !ONLY.length || ONLY.includes(c)), PRE = ["calm", "normal", "takeover", "evening"];
const EXTRA = [ // [id, comp, query, closeBox]
  ["c1-takeover-today-engine", "c1", "preset=takeover&engine=today"], ["c3-takeover-follow", "c3", "preset=takeover&follow=1"], ["c1-takeover-port", "c1", "preset=takeover&vp=1080x1920"], ["c2-takeover-port", "c2", "preset=takeover&vp=1080x1920"], ["c3-calm-port", "c3", "preset=calm&vp=1080x1920"],
  ["c1-takeover-small", "c1", "preset=takeover&vp=1280x800"]];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const s = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader("Content-Type", MIME[path.extname(p)] || "application/octet-stream"); fs.createReadStream(p).pipe(r); });
  await new Promise(r => s.listen(0, "127.0.0.1", r)); const base = "http://127.0.0.1:" + s.address().port, b = await chromium.launch(), manifest = {};
  async function shot(id, comp, query, opt) {
    const vp = (/vp=(\d+)x(\d+)/.exec(query) || [0, 1920, 1080]).slice(1).map(Number), ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: (opt && opt.dsf) || 1 });
    await ctx.route("**/*", r => r.request().url().startsWith(base) || r.request().url().startsWith("data:") ? r.continue() : r.abort());
    const pg = await ctx.newPage(); pg.on("pageerror", e => console.error("\n" + id + " page error: " + e.message));
    await pg.goto(base + "/demo/visual-lab/stage3c/simulator.html?shot=1&c=" + comp + "&" + query); await pg.evaluate(() => document.fonts.ready); await pg.waitForFunction(() => window.__AUDIT); await pg.waitForTimeout(250);
    const a = await pg.evaluate(() => ({ audit: window.__AUDIT, over: [...document.querySelectorAll(".bx[data-overflow]")].map(e => e.dataset.box) }));
    if (opt && opt.box) await pg.locator('[data-box="' + opt.box + '"]').screenshot({ path: path.join(OUT, id + ".png") }); else await pg.screenshot({ path: path.join(OUT, id + ".png") });
    manifest[id] = { comp, query, why: a.audit.why, pick: a.audit.picks, over: a.over }; await ctx.close(); process.stdout.write(".");
  }
  for (const c of COMPS) for (const p of PRE) await shot(c + "-" + p, c, "preset=" + p);
  if (process.env.LAB_X) for (const [id, c, q] of EXTRA) await shot(id, c, q);
  fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 1)); await b.close(); s.close(); console.log("\ndone", OUT);
})();
