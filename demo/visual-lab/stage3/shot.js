// Quick single picture of a prototype composition:  node shot.js <comp> <out.png> [vp=1920x1080] [extra query like fx=busy&night=1]
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../../..");
const MIME = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };
(async () => {
  const s = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader("Content-Type", MIME[path.extname(p)] || "application/octet-stream"); fs.createReadStream(p).pipe(r); });
  await new Promise(r => s.listen(0, "127.0.0.1", r)); const base = "http://127.0.0.1:" + s.address().port;
  const [comp, out, vp = "1920x1080", extra = ""] = process.argv.slice(2), [W, H] = vp.split("x").map(Number);
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
  pg.on("pageerror", e => console.error("PAGE ERROR", e.message, (e.stack||"").split("\n").slice(0,3).join(" | "))); pg.on("console", m => m.type() === "error" && console.error("console:", m.text()));
  await pg.goto(base + "/demo/visual-lab/stage3/stage3.html?c=" + comp + "&vp=" + vp + "&" + extra); await pg.evaluate(() => document.fonts.ready); await pg.waitForFunction(() => window.__AUDIT); await pg.waitForTimeout(300);
  const a = await pg.evaluate(() => window.__AUDIT); console.log(JSON.stringify({ overflow: a.overflow }));
  await pg.screenshot({ path: out }); await b.close(); s.close();
})();
