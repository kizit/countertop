// Final acceptance, the parts a machine can check (needs Node, Python 3 and Playwright with Chromium):
//   F3  a tile's explicit style and a box's own appearance stay as set when the theme changes; a tile on Follow theme follows the theme's family
//   F9  every premade layout, and a theme carrying the newer settings, survive a share code and come back identical (boxes, places, context boxes,
//       windows, appearance, tiles and their settings)
//   F10 an install saved by v0.8.3 (tests/fixtures/compat/v0.8.3/dashboard.json) draws in the Standard family with no box appearance and no
//       new tile style, keeps its own explicit choices, and its pages and tiles are stored unchanged
// Run with: node tests/acceptance-check.js
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");
const FIX = path.join(__dirname, "fixtures", "compat", "v0.8.3", "dashboard.json");
const THEMES = ["builtin-dark", "builtin-light", "builtin-newspaper", "builtin-japandi", "builtin-morning-edition", "builtin-instrument"];
const FAM = { Standard: "Plain", Editorial: "Heading", Instrument: "Divider" };      // what Follow theme means for the Note tile

(async () => {
  await runSuite("acceptance-check", async ({ openContext, watchErrors, onCleanup }) => {
    // ---------- F3
    {
      const data = makeDataDir("acc-f3", {
        setup: (dir, cfg) => {
          const m = cfg.modules, t = (id, settings) => ({ id, type: "note", name: id, settings });
          m.tiles.settings.items.push(t("x_explicit", { text: ["Explicit"], style: "Heading" }), t("x_follow", { text: ["Follows"], style: "Follow theme" }));
          m.pages.settings.items.find(p => p.id === "main").slots = [
            { id: "XA", mod: "x_explicit", x: 0, y: 0, w: 24, h: 14, appearance: { surface: "scrim", opacity: 80, edge: "rule-top", accent: "#ff8800", title: "hide" } },
            { id: "XB", mod: "x_follow", x: 24, y: 0, w: 24, h: 14 }];
        },
      });
      onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
      const srv = await startServer(data); onCleanup(() => srv.stop());
      const ctx = await openContext({ base: srv.base, viewport: { width: 1280, height: 800 }, useFixtures: true, label: "accf3" });
      const errs = []; const p = await ctx.newPage(); watchErrors(p, errs, { prefix: "dash" });
      await p.goto(srv.base + "/dash/content?still=1");
      await until(() => p.evaluate(() => ["XA", "XB"].every(id => document.querySelector('.slot[data-slot="' + id + '"] > [data-mod]'))), "two boxes", 20000);
      let first = null;
      for (const id of THEMES) {
        const r = await p.evaluate(async id => {
          S("look").use = id; themeApply(); await new Promise(r => setTimeout(r, 300));
          const slot = document.querySelector('.slot[data-slot="XA"]');
          return { family: document.documentElement.dataset.family, a: styleOf(MODULES.x_explicit), b: styleOf(MODULES.x_follow), attrs: slot.getAttributeNames().filter(n => n.startsWith("data-ap-")).map(n => n + "=" + slot.getAttribute(n)).join(), accent: getComputedStyle(slot).getPropertyValue("--accent").trim() };
        }, id);
        const fam = r.family[0].toUpperCase() + r.family.slice(1);
        assert.equal(r.a, "Heading", id + ": an explicit style is never changed by the theme");
        assert.equal(r.b, FAM[fam], id + ": Follow theme follows the " + fam + " family");
        if (!first) first = r; else { assert.equal(r.attrs, first.attrs, id + ": the box keeps its own appearance"); assert.equal(r.accent, first.accent, id + ": the box keeps its own accent"); }
        assert.equal(r.accent, "#ff8800");
      }
      assert.deepEqual(errs, []);
      console.log("✓ F3: explicit styles and box appearance hold across " + THEMES.length + " themes; Follow theme follows the family");
    }

    // ---------- F10
    {
      const fx = JSON.parse(fs.readFileSync(FIX, "utf8"));
      const data = makeDataDir("acc-f10", { setup: (dir, cfg) => { for (const k of Object.keys(cfg)) delete cfg[k]; Object.assign(cfg, JSON.parse(JSON.stringify(fx))); } });
      onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
      const srv = await startServer(data); onCleanup(() => srv.stop());
      const ctx = await openContext({ base: srv.base, viewport: { width: 1280, height: 800 }, useFixtures: true, label: "accf10" });
      const errs = []; const p = await ctx.newPage(); watchErrors(p, errs, { prefix: "dash" });
      await p.goto(srv.base + "/dash/content?still=1");
      await until(() => p.evaluate(() => document.querySelectorAll(".slot[data-slot]").length >= 5), "the old layout", 20000);
      await p.waitForTimeout(800);
      const r = await p.evaluate(() => ({
        family: document.documentElement.dataset.family, boxes: [...document.querySelectorAll(".slot[data-slot]")].map(s => s.dataset.slot),
        ap: [...document.querySelectorAll(".slot")].filter(s => s.getAttributeNames().some(n => n.startsWith("data-ap-"))).length,
        styles: Object.fromEntries(Object.entries(MODULES).map(([id, m]) => [id, styleOf(m) || null])), clock: MODULES.clock && MODULES.clock.s.style,
        mode: (slotById("m_stage") || {}).mode || null, every: (slotById("m_stage") || {}).every }));
      assert.equal(r.family, "standard", "an old install draws in the Standard family");
      assert.equal(r.ap, 0, "no box has an appearance of its own");
      for (const [id, s] of Object.entries(r.styles)) assert.ok(!/^(Banner|Ring|Heading|Divider|Hero|Whole|Quiet|Hybrid|Edition|Dot matrix|Instrument|Editorial)/.test(s || ""), id + " draws in the usual style, not " + s);
      assert.equal(r.clock, "Serif", "the clock keeps the style the person chose");
      assert.equal(r.mode, null, "a stack of tiles still takes turns"); assert.equal(r.every, 75);
      const stored = (await (await fetch(srv.base + "/config")).json()).modules;
      assert.deepEqual(stored.pages.settings.items, fx.modules.pages.settings.items, "pages are stored exactly as they were");
      assert.deepEqual(stored.tiles.settings.items, fx.modules.tiles.settings.items, "tiles are stored exactly as they were");
      assert.deepEqual(errs, []);
      console.log("✓ F10: a v0.8.3 install draws in the Standard family, keeps its choices and stores its pages and tiles unchanged");
    }

    // ---------- F9
    {
      const data = makeDataDir("acc-f9"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
      const srv = await startServer(data); onCleanup(() => srv.stop());
      const ctx = await openContext({ base: srv.base, viewport: { width: 1280, height: 900 }, useFixtures: true, label: "accf9" });
      const errs = []; const ctl = await ctx.newPage(); watchErrors(ctl, errs, { prefix: "ctl" });
      await ctl.goto(srv.base + "/control");
      await until(() => ctl.evaluate(() => typeof libPack === "function" && typeof installStarter === "function" && !!mods.tiles && typeof LIB !== "undefined"), "Controls");
      const r = await ctl.evaluate(() => {
        const sig = () => {
          const main = gpAll().find(p => p.id === "main"), by = Object.fromEntries(tileList().map(t => [t.id, t]));
          return main.slots.map(s => {
            const ids = [s.mod].concat(s.more || []), pos = id => ids.indexOf(id);
            return { x: s.x, y: s.y, w: s.w, h: s.h, p: s.p || null, loff: !!s.loff, ts: s.ts || 1, every: ids.length > 1 ? s.every || null : null, mode: s.mode || null,
              primary: s.primary === undefined ? undefined : s.primary === null ? null : pos(s.primary), rest: (s.rest || []).map(pos), win: (s.win || []).map(w => Object.assign({}, w, { t: pos(w.t) })),
              appearance: s.appearance || null, tiles: ids.map(id => { const t = by[id] || { type: id }; return { type: t.type, name: t.name || null, settings: t.settings || null }; }) };
          });
        };
        const out = {};
        out.own = Object.fromEntries(Object.entries(DEFS).map(([t, d]) => [t, Object.entries(d.settings || {}).filter(([, v]) => v.share === false).map(([k]) => k)]));      // a person's own text is never shared
        for (const key of Object.keys(STARTERS)) {
          if (STARTERS[key].full) continue;
          installStarter(key, true, false);
          const before = sig(), main = gpAll().find(p => p.id === "main");
          const { pkg } = libPack(main, {}, key, "");
          LIB.imp = libRead(libParse(libCode(pkg))); LIB.impRaw = libParse(libCode(pkg));
          installStarter("import", true, false);
          out[key] = { before, after: sig() };
        }
        // a theme with every newer setting
        const vals = { mode: "Light", accent: "#a2662f", bg: "Color", bgColor: "#efe6d6", textColor: "#221e18", bigColor: "#111111", track: "#d8d2c4", scrim: "#101010", icons: "Line", tileStyle: "Editorial", surface: "Outline", shape: "Square", fontBody: "Fraunces", fontDisplay: "DM Serif Display", themeWins: true };
        looks().push({ id: "acc_t", name: "Acceptance", values: vals });
        SHARE.key = ""; const pkg = (shareScreen("theme:acc_t"), sharePack("theme:acc_t")), back = themeRead(libParse(libCode(pkg)));
        out.theme = { want: vals, got: Object.fromEntries(Object.keys(vals).map(k => [k, back.values[k]])) };
        return out;
      });
      const theme = r.theme, own = r.own; delete r.theme; delete r.own;
      const keys = Object.keys(r); assert.ok(keys.length >= 8, "every premade layout is checked: " + keys.join());
      // everything a layout says comes back; opening a file also fills in a tile's defaults, which is allowed, so settings are compared as "at least what was there"
      const strip = o => JSON.parse(JSON.stringify(o, (k, v) => k === "settings" ? undefined : v));
      for (const k of keys) {
        assert.deepEqual(r[k].after.map(strip), r[k].before.map(strip), k + ": the layout comes back identical from a share code");
        r[k].before.forEach((b, i) => b.tiles.forEach((t, j) => { const got = r[k].after[i].tiles[j].settings || {};
          for (const [sk, sv] of Object.entries(t.settings || {})) if (!(own[t.type] || []).includes(sk)) assert.deepEqual(got[sk], sv, k + " box " + i + " tile " + t.type + ": setting " + sk + " survives"); }));
      }
      assert.deepEqual(theme.got, theme.want, "a theme's newer settings survive a share code");
      assert.deepEqual(errs, []);
      console.log("✓ F9: " + keys.length + " premade layouts and a theme with the newer settings round-trip losslessly (" + keys.join(", ") + ")");
    }
  });
})().catch(e => { console.error(e); process.exit(1); });
