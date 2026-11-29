// Shared pieces for the Visual Lab capture scripts: frozen clock, offline contexts, variant overlays, screenshots.
const fs = require("node:fs");
const path = require("node:path");
const { execSync } = require("node:child_process");
const { root, until, fixtures } = require("../../tests/pw-helper");

const NOW = "2026-11-19T09:24:00-07:00";          // Thursday morning; the demo events are placed relative to this
const TZ = "America/Denver";
// Frozen time. (Playwright's page.clock can stall later screenshots on full dashboards, so the page's Date is fixed here.)
const FREEZE = "(() => { const R = Date, T = new R(" + JSON.stringify(NOW) + ").getTime();\n" +
  "class FD extends R { constructor(...a) { if (a.length === 0) super(T); else super(...a); } static now() { return T; } }\n" +
  "window.Date = FD;\nlet a = 0x9e3779b9; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();\n";

// The code the baseline was drawn from: the last commit that changed anything under tools/, and the version in it.
function baselineInfo() {
  const sh = c => execSync(c, { cwd: root, encoding: "utf8" }).trim();
  const sha = sh("git log -1 --format=%H -- tools tests/fake_ha.py demo/fixtures demo/work");
  const ver = (fs.readFileSync(path.join(root, "tools", "countertop.py"), "utf8").match(/^VERSION = "([^"]+)"/m) || [])[1];
  return { baselineCommit: sha, baselineShort: sha.slice(0, 7), baselineVersion: ver, baselineDate: sh("git log -1 --format=%cs " + sha) };
}

// A browser context with the frozen clock, no network, the demo data, and (if the variant has any) its overlay.
async function newCtx(browser, srv, W, H, variant, scene) {
  const NOWS = (scene && scene.now) || NOW;      // a scene may ask for another moment, e.g. late afternoon
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, timezoneId: TZ, locale: "en-US", deviceScaleFactor: 1 });
  await ctx.addInitScript(FREEZE.replace(JSON.stringify(NOW), JSON.stringify(NOWS)) + "if (!location.pathname.startsWith('/tile-frame')) {\nwindow.__DEMO_TIME = " + JSON.stringify(new Date(NOWS).toISOString()) + ";\nwindow.__DEMO_SAVE_CONFIG = true;\n" + fixtures + "\n}");
  const fxs = require("./fixtures/data").initScript(scene && scene.fx);
  if (fxs) await ctx.addInitScript("if (!location.pathname.startsWith('/tile-frame')) {\n" + fxs + "\n}");
  await ctx.route("**/*", r => { const u = r.request().url(); return u.startsWith(srv.base) || u.startsWith("data:") || u.startsWith("blob:") ? r.continue() : r.abort(); });
  await ctx.route(u => /^\/demo-food\/[a-z-]+\.jpg$/.test(new URL(u).pathname), r => r.fulfill({ contentType: "image/jpeg", body: fs.readFileSync(path.join(root, "demo", "fixtures", "food", new URL(r.request().url()).pathname.slice(11))) }));
  if (variant && variant.general) variant.config = m => Object.assign(m.general.settings, variant.general);
  if (variant && variant.config) {      // change the saved settings the page loads (a function that edits the modules), never the real ones
    await ctx.route(u => new URL(u).pathname === "/config", async r => {
      if (r.request().method() !== "GET") return r.continue();
      const j = await (await fetch(srv.base + "/config" + new URL(r.request().url()).search)).json();
      variant.config(j.modules); r.fulfill({ contentType: "application/json", body: JSON.stringify(j) });
    });
  }
  const sceneJs = scene && (scene.js || scene.css) ? { id: 'scene', js: scene.js, css: scene.css } : null;
  if ((variant && (variant.js || variant.css || variant.general)) || sceneJs || (scene && scene.fx)) {
    // the overlay runs right after the built-in tiles are defined and before the dashboard starts (boot() follows tiles.js)
    await ctx.route(u => new URL(u).pathname === "/tiles.js", async r => {
      const res = await fetch(srv.base + "/tiles.js");
      let body = await res.text();
      if (variant && variant.css) body += "\n;(()=>{const s=document.createElement('style');s.dataset.lab=" + JSON.stringify(variant.id) + ";s.textContent=" + JSON.stringify(variant.css) + ";document.head.appendChild(s);})();\n";
      if (scene && scene.fx) body += "\n;(()=>{ if (typeof demoJSON === 'function'){ const o = demoJSON; window.demoJSON = function(u){ if (/^\\/events/.test(u) && window.__LAB_EVENTS) return window.__LAB_EVENTS; if (/^\\/notes/.test(u) && window.__LAB_LISTS){ const id = (u.match(/[?&]list=([\\w-]+)/) || [])[1]; return window.__LAB_LISTS[id] || window.__LAB_LISTS[window.__LAB_LIST_DEFAULT]; } return o.apply(this, arguments); }; } })();\n";
      if (sceneJs && sceneJs.css) body += "\n;(()=>{const s=document.createElement('style');s.dataset.lab='scene';s.textContent=" + JSON.stringify(sceneJs.css) + ";document.head.appendChild(s);})();\n";
      if (variant && variant.general) body += "\n;(()=>{ if (typeof demoConfig === 'function'){ const o = demoConfig; window.demoConfig = function(){ o.apply(this, arguments); Object.assign(CFG.general.settings, " + JSON.stringify(variant.general) + "); }; } })();\n";
      if (sceneJs && sceneJs.js) body += "\n;(()=>{\n" + sceneJs.js + "\n})();\n";
      if (variant && variant.js) body += "\n;(()=>{\n" + variant.js + "\n})();\n";
      r.fulfill({ contentType: "application/javascript", body });
    });
  }
  return ctx;
}

// Put a starter layout on the main page ("Use on Main", as the baseline does) from a fresh copy of the demo settings.
async function installLayout(browser, srv, key, prep) {
  const saved = await (await fetch(srv.base + "/config")).json();
  await fetch(srv.base + "/config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modules: saved.modules }) });
  const ctx = await newCtx(browser, srv, 1920, 1080), p = await ctx.newPage();
  await p.goto(srv.base + "/control");
  await p.waitForFunction(() => typeof installStarter === "function" && typeof everyday !== "undefined" && everyday);
  await p.evaluate(async ([k, prepSrc]) => {
    if (k === "everyday") { const main = gpAll().find(q => q.id === "main"); main.slots = []; }
    installStarter(k, true);
    if (prepSrc) new Function("mods", prepSrc)(mods);
    const r = await fetch("/config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modules: mods }) });
    const j = await r.json(); if (!r.ok || j.error) throw new Error("save failed " + (j.error || r.status));
  }, [key, prep || ""]);
  await ctx.close();
}

const HIDE = "#hint,#gear,#dots{display:none!important}";
// One picture. scene.tile: that tile alone in a w x h grid box (the tile store's preview); scene.layout: the whole dashboard.
async function shoot(page, srv, scene, tid, file, variant) {
  const theme = tid === "own" ? "" : "&theme=builtin-" + tid;
  if (scene.tile) {
    const [w, h] = scene.grid;
    await page.goto(srv.base + "/dash/content?preview=1&solo=" + scene.tile + "&w=" + w + "&h=" + h + "&still=1" + theme + (scene.query || ""), { waitUntil: "load" });
    await page.addStyleTag({ content: HIDE });
    await until(() => page.evaluate(() => { const c = document.querySelector("[data-type]:not(.tc)"); return c && !c.hidden && c.clientWidth > 0; }), scene.tile, 10000);
    await page.waitForTimeout((variant && variant.js) || scene.js ? 3800 : 900);      // overlay scripts finish their passes before the page freezes at 3.5 s
    const box = await page.evaluate(() => { const c = document.querySelector("[data-type]:not(.tc)"); const r = (c && c.parentNode || document.body).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    if (scene.actions) await scene.actions(page);
    const vp = page.viewportSize(), pad = 12;
    var metrics = scene.metrics ? await measure(page) : undefined;
    await page.screenshot({ path: file, clip: { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: Math.min(vp.width, box.w + 2 * pad), height: Math.min(vp.height, box.h + 2 * pad) } });
  } else {
    await page.goto(srv.base + "/dash/content?still=1" + theme + (scene.query || ""), { waitUntil: "load" });
    await page.addStyleTag({ content: HIDE });
    await page.waitForTimeout(5000);
    if (scene.actions) await scene.actions(page);
    var metrics = scene.metrics ? await measure(page) : undefined;
    await page.screenshot({ path: file, animations: "disabled", timeout: 90000, clip: scene.clip });
  }
  return metrics;
}
// How much text there is and how small: counts of visible text elements by font size (CSS px at the screen's width, scaled to 1920).
async function measure(page) {
  return page.evaluate(() => {
    const k = 1920 / innerWidth, out = { text: 0, lt13: 0, lt15: 0, lt17: 0, lt20: 0 };
    document.querySelectorAll("body *").forEach(el => {
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") return;
      const f = parseFloat(cs.fontSize) * k; out.text++; if (f < 13) out.lt13++; if (f < 15) out.lt15++; if (f < 17) out.lt17++; if (f < 20) out.lt20++;
    });
    return out;
  });
}

// A second throwaway server whose main page shows Home, Sensor and Picture tiles against the test Home Assistant (tests/fake_ha.py).
async function startHaServer(makeDataDir, startServer, startFakeHA, onCleanup) {
  const ha = await startFakeHA(); onCleanup(() => ha.stop());
  const d2 = makeDataDir("visual-lab-ha", { setup: (dir, cfg) => {
    const srcFile = path.join(dir, "sources.json"), src = fs.existsSync(srcFile) ? JSON.parse(fs.readFileSync(srcFile, "utf8")) : {};
    src.homeassistant = [{ id: "ha1", name: "Home", url: ha.url, token: "countertop-test" }];
    fs.writeFileSync(srcFile, JSON.stringify(src));
    cfg.modules.tiles.settings.items.push(
      { id: "lab_ha", type: "ha", settings: { src: "ha1", entities: ["light.kitchen", "light.porch", "switch.fountain", "lock.front_door", "cover.garage"] } },
      { id: "lab_sensor", type: "hasensor", settings: { src: "ha1", entity: "cover.garage" } });
    const main = cfg.modules.pages.settings.items.find(q => q.id === "main");
    main.slots = [{ id: "c1", mod: "lab_ha", x: 0, y: 0, w: 16, h: 16 }, { id: "c2", mod: "lab_sensor", x: 17, y: 0, w: 10, h: 10 }];
  } });
  onCleanup(() => fs.rmSync(d2, { recursive: true, force: true }));
  const srv = await startServer(d2); onCleanup(() => srv.stop());
  return srv;
}

module.exports = { startHaServer,  NOW, TZ, FREEZE, baselineInfo, newCtx, installLayout, shoot };
