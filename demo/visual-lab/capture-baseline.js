// Visual Lab baseline: reproducible screenshots of the current implementation.
// Everything is deterministic: made-up demo data (demo/fixtures), a fixed date and time, a fixed time zone and locale,
// and no network (every request that is not the local test server is blocked).
//
//   node demo/visual-lab/capture-baseline.js [outDir]      (default: visual-lab-out/baseline)
//   LAB_ONLY=tiles|dashboards   run one part
//   LAB_TILES=clock,weather     limit the tile matrix to some tiles
//
// Part 1 "tiles": every built-in tile, 4 themes x 3 sizes (small = the tile's smallest box, medium = its usual box,
//   large = twice that), landscape 1920x1080, one picture per tile per theme (a row of the three sizes).
// Part 2 "dashboards": the Everyday layout and every starter layout, landscape and portrait, in 4 themes.
// LAB_ONLY=configured runs just part 3.
// Part 3 "configured": tiles that need a source or a picture (Home, Sensor, Picture), against the test Home Assistant
//   (tests/fake_ha.py) and a drawn picture, 4 themes.
// Uses a throwaway data folder: never reads or changes any real Countertop settings.
// Needs Node, Python 3 and Playwright with Chromium (the same as tests/*.js).
const fs = require("node:fs");
const path = require("node:path");
const { root, until, makeDataDir, startServer, startFakeHA, runSuite } = require("../../tests/pw-helper");

const OUT = path.resolve(process.argv[2] || path.join(root, "visual-lab-out", "baseline"));
const NOW = "2026-11-19T09:24:00-07:00";          // Thursday morning; demo events are placed relative to this
const TZ = "America/Denver";
// Frozen time. (Playwright's page.clock can stall later screenshots on full dashboards, so the page's Date is fixed here instead.)
const FREEZE = "(() => { const R = Date, T = new R(" + JSON.stringify(NOW) + ").getTime();\n" +
  "class FD extends R { constructor(...a) { if (a.length === 0) super(T); else super(...a); } static now() { return T; } }\n" +
  "window.Date = FD; })();\n";
// representative themes: dark, light, editorial (Newspaper), clear (Japandi)
const THEMES = [["dark", "Dark"], ["light", "Light"], ["newspaper", "Newspaper"], ["japandi", "Japandi"]];
const ONLY = process.env.LAB_ONLY || "";
const TILE_FILTER = (process.env.LAB_TILES || "").split(",").filter(Boolean);
const TILE_TYPES = fs.readdirSync(path.join(root, "tools", "tiles")).filter(f => f.endsWith(".js")).map(f => f.slice(0, -3)).sort()
  .filter(t => !TILE_FILTER.length || TILE_FILTER.includes(t));
const STARTERS = ["everyday", "atmospheric", "minimal", "kitchen", "weather", "planner"];

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const mf = path.join(OUT, "manifest.json");
  const manifest = Object.assign({ version: null, tiles: [], dashboards: [], configured: [] }, fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, "utf8")) : {},      // a partial run (LAB_ONLY) keeps the other parts
    { fixedTime: NOW, timeZone: TZ, themes: THEMES.map(t => t[0]) });
  if (ONLY !== "dashboards" && ONLY !== "configured") manifest.tiles = [];
  if (ONLY !== "tiles" && ONLY !== "configured") manifest.dashboards = [];
  await runSuite("visual-lab-baseline", async ({ browser, openContext, onCleanup }) => {
    const data = makeDataDir("visual-lab");
    onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data);
    onCleanup(() => srv.stop());
    manifest.version = (await (await fetch(srv.base + "/version")).text()).trim();
    const newCtx = async (W, H) => {
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, timezoneId: TZ, locale: "en-US" });
      const fx = require("../../tests/pw-helper").fixtures;
      await ctx.addInitScript(FREEZE + "if (!location.pathname.startsWith('/tile-frame')) {\nwindow.__DEMO_TIME = " + JSON.stringify(new Date(NOW).toISOString()) + ";\nwindow.__DEMO_SAVE_CONFIG = true;\n" + fx + "\n}");
      await ctx.route("**/*", r => { const u = r.request().url(); return u.startsWith(srv.base) || u.startsWith("data:") || u.startsWith("blob:") ? r.continue() : r.abort(); });
      await ctx.route(u => /^\/demo-food\/[a-z-]+\.jpg$/.test(new URL(u).pathname), r => r.fulfill({ contentType: "image/jpeg", body: fs.readFileSync(path.join(root, "demo", "fixtures", "food", new URL(r.request().url()).pathname.slice(11))) }));
      return ctx;
    };

    // ---------- Part 1: tiles ----------
    if (!ONLY || ONLY === "tiles") {
      const W = 1920, H = 1080, ctx = await newCtx(W, H);
      const pages = await Promise.all([0, 1, 2, 3].map(() => ctx.newPage()));
      await pages[0].goto(srv.base + "/dash/content?preview=1&solo=clock&still=1", { waitUntil: "load" });
      await until(() => pages[0].evaluate(() => typeof TYPES === "object" && Object.keys(TYPES).length > 10), "tile types", 10000);
      const SIZE = await pages[0].evaluate(() => Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, t.size || [12, 8, 8, 6]])));
      const jobs = [];
      for (const type of TILE_TYPES) for (const [tid] of THEMES) jobs.push({ type, tid });
      fs.mkdirSync(path.join(OUT, "tiles"), { recursive: true });
      let next = 0;
      await Promise.all(pages.map(async page => {
        for (let j; (j = next++) < jobs.length;) {
          const { type, tid } = jobs[j];
          const [w, h, mw, mh] = SIZE[type] || [12, 8, 8, 6];
          const sizes = [["small", mw, mh], ["medium", w, h], ["large", Math.min(48, w * 2), Math.min(32, h * 2)]];
          const files = [];
          for (const [label, sw, sh] of sizes) {
            await page.goto(srv.base + "/dash/content?preview=1&solo=" + type + "&w=" + sw + "&h=" + sh + "&still=1&theme=builtin-" + tid, { waitUntil: "load" });
            await page.evaluate(() => { const s = document.createElement("style"); s.textContent = "#hint,#gear,#dots{display:none!important}"; document.head.appendChild(s); });
            let ok = true;
            try { await until(() => page.evaluate(() => { const c = document.querySelector("[data-type]:not(.tc)"); return c && !c.hidden && c.clientWidth > 0; }), type, 8000); } catch (e) { ok = false; }
            await page.waitForTimeout(700);
            const box = await page.evaluate(() => { const c = document.querySelector("[data-type]:not(.tc)"); const r = (c && c.parentNode || document.body).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
            const pad = 12, clip = { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: Math.min(W, box.w + 2 * pad), height: Math.min(H, box.h + 2 * pad) };
            const f = "tiles/" + type + "." + tid + "." + label + ".png";
            await page.screenshot({ path: path.join(OUT, f), clip });
            files.push({ size: label, grid: sw + "x" + sh, file: f, ok });
          }
          manifest.tiles.push({ type, theme: tid, shots: files });
          process.stdout.write(".");
        }
      }));
      console.log("\ntiles: " + manifest.tiles.length + " tile/theme sets");
      await ctx.close();
    }

    // ---------- Part 2: whole dashboards ----------
    if (!ONLY || ONLY === "dashboards") {
      fs.mkdirSync(path.join(OUT, "dashboards"), { recursive: true });
      const ctl = await newCtx(1920, 1080), control = await ctl.newPage();
      const saved = await (await fetch(srv.base + "/config")).json();
      for (const key of STARTERS) {
        // put the starter on the main page, as "Use on Main" does, from a fresh copy of the demo settings
        await fetch(srv.base + "/config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modules: saved.modules }) });
        await control.goto(srv.base + "/control");
        await control.waitForFunction(() => typeof installStarter === "function" && typeof everyday !== "undefined" && everyday);
        await control.evaluate(async k => {
          if (k === "everyday") { const main = gpAll().find(p => p.id === "main"); main.slots = []; }
          installStarter(k, true);
          const r = await fetch("/config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modules: mods }) });
          const j = await r.json(); if (!r.ok || j.error) throw new Error("save failed " + (j.error || r.status));
        }, key);
        // the starter keeps its own theme; the matrix shows it in the lab's four representative themes as well
        const themeList = [["own", null]].concat(THEMES);
        for (const [orient, W, H] of [["landscape", 1920, 1080], ["portrait", 1080, 1920]]) {
          const c = await newCtx(W, H);
          for (const [tid] of themeList) {
            if (key !== "everyday" && tid !== "own" && tid !== "dark" && tid !== "light") continue;      // every starter in its own theme and dark/light; Everyday in all four
            const p = await c.newPage();      // a fresh page per picture: with the fixed clock, a second visit by the same page can stall screenshots
            await p.goto(srv.base + "/dash/content?still=1" + (tid === "own" ? "" : "&theme=builtin-" + tid), { waitUntil: "load" });
            await p.addStyleTag({ content: "#hint,#gear,#dots{display:none!important}" });
            await p.waitForTimeout(5000);
            const f = "dashboards/" + key + "." + tid + "." + orient + ".png";
            await p.screenshot({ path: path.join(OUT, f), animations: "disabled", timeout: 90000 });
            manifest.dashboards.push({ layout: key, theme: tid, orientation: orient, file: f });
            await p.close();
            process.stdout.write("+");
          }
          await c.close();
        }
      }
      console.log("\ndashboards: " + manifest.dashboards.length);
      await ctl.close();
    }

    // ---------- Part 3: tiles that need setup (Home Assistant and Picture), against the test Home Assistant ----------
    if (!ONLY || ONLY === "configured") {
      const ha = await startFakeHA(); onCleanup(() => ha.stop());
      const d2 = makeDataDir("visual-lab-cfg", { setup: (dir, cfg) => {
        const srcFile = path.join(dir, "sources.json"), src = fs.existsSync(srcFile) ? JSON.parse(fs.readFileSync(srcFile, "utf8")) : {};
        src.homeassistant = [{ id: "ha1", name: "Home", url: ha.url, token: "countertop-test" }];
        fs.writeFileSync(srcFile, JSON.stringify(src));
        const pic = "https://pics.lab.invalid/coffee-cake.jpg";
        cfg.modules.tiles.settings.items.push(
          { id: "lab_ha", type: "ha", settings: { src: "ha1", entities: ["light.kitchen", "light.porch", "switch.fountain", "lock.front_door", "cover.garage"] } },
          { id: "lab_sensor", type: "hasensor", settings: { src: "ha1", entity: "cover.garage" } },
          { id: "lab_img", type: "image", settings: { url: pic, caption: "Coffee cake" } });
        const main = cfg.modules.pages.settings.items.find(q => q.id === "main");
        main.slots = [{ id: "c1", mod: "lab_ha", x: 0, y: 0, w: 16, h: 16 }, { id: "c2", mod: "lab_sensor", x: 17, y: 0, w: 10, h: 10 }, { id: "c3", mod: "lab_img", x: 28, y: 0, w: 18, h: 12 }];
      } });
      onCleanup(() => fs.rmSync(d2, { recursive: true, force: true }));
      const s2 = await startServer(d2); onCleanup(() => s2.stop());
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, timezoneId: TZ, locale: "en-US" });
      const fx = require("../../tests/pw-helper").fixtures;
      await ctx.addInitScript(FREEZE + "if (!location.pathname.startsWith('/tile-frame')) {\nwindow.__DEMO_TIME = " + JSON.stringify(new Date(NOW).toISOString()) + ";\n" + fx + "\n}");
      await ctx.route("**/*", r => { const u = r.request().url(); return u.startsWith(s2.base) || u.startsWith("data:") || u.startsWith("blob:") ? r.continue() : r.abort(); });
      await ctx.route(u => /^\/demo-food\/[a-z-]+\.jpg$/.test(new URL(u).pathname), r => r.fulfill({ contentType: "image/jpeg", body: fs.readFileSync(path.join(root, "demo", "fixtures", "food", new URL(r.request().url()).pathname.slice(11))) }));
      await ctx.route(u => new URL(u).host === "pics.lab.invalid", r => r.fulfill({ contentType: "image/jpeg", body: fs.readFileSync(path.join(root, "demo", "fixtures", "food", "coffee-cake.jpg")) }));
      fs.mkdirSync(path.join(OUT, "configured"), { recursive: true });
      manifest.configured = [];
      for (const [tid] of THEMES) {
        const p = await ctx.newPage();
        await p.goto(s2.base + "/dash/content?still=1&theme=builtin-" + tid, { waitUntil: "load" });
        await p.addStyleTag({ content: "#hint,#gear,#dots{display:none!important}" });
        await p.waitForTimeout(4000);
        const f = "configured/home-and-picture." + tid + ".png";
        await p.screenshot({ path: path.join(OUT, f), clip: { x: 0, y: 0, width: 1920, height: 640 }, animations: "disabled", timeout: 90000 });
        manifest.configured.push({ scene: "Home, Sensor and Picture tiles", theme: tid, file: f });
        await p.close();
      }
      await ctx.close();
    }
  });
  fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 1));
  console.log("wrote " + OUT);
}
main().catch(e => { console.error(e); process.exitCode = 1; });
