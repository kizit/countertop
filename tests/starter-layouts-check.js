// The validation layouts Morning Edition and Instrument: every box follows the theme's tile style (no tile has a style of its
// own), so the same layout reads as Editorial or Instrument under its own theme and switches to the other families with the
// theme; nothing overflows its box at 1920x1080 or 1280x800 in any of the three families.
// Run with: node tests/starter-layouts-check.js
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");
const WANT = { morning: { theme: "builtin-morning-edition", family: "Editorial", boxes: 9 }, instrument: { theme: "builtin-instrument", family: "Instrument", boxes: 10 }, ambient: { theme: "builtin-living-ambient", family: "Standard", boxes: 3, explicit: true } };

(async () => {
  await runSuite("starter-layouts-check", async ({ openContext, watchErrors, onCleanup }) => {
    for (const [key, W] of Object.entries(WANT)) {
      const srv = await startServer(makeDataDir("starter-" + key, {})); onCleanup(() => srv.stop());
      for (const [w, h] of [[1920, 1080], [1280, 800]]) {
        const ctx = await openContext({ base: srv.base, viewport: { width: w, height: h }, useFixtures: true, realSaves: true, label: key + w });
        const errs = [];
        const ctl = await ctx.newPage(); watchErrors(ctl, errs, { prefix: "ctl" });
        await ctl.goto(srv.base + "/control");
        await until(() => ctl.evaluate(() => typeof installStarter === "function" && !!mods.tiles && typeof LIB !== "undefined"), "Controls");
        if (w === 1920) {
          const info = await ctl.evaluate(k => ({ theme: STARTERS[k].theme, tileStyle: STARTERS[k].look.tileStyle || "Standard", boxes: STARTERS[k].boxes.map(b => ({ type: b.type, style: (b.settings || {}).style || null })) }), key);
          assert.equal(info.theme, W.theme); assert.equal(info.tileStyle, W.family);
          assert.equal(info.boxes.length, W.boxes);
          for (const b of info.boxes) if (!W.explicit) assert.equal(b.style, null, key + ": " + b.type + " follows the theme's tile style");
          console.log("✓ " + key + ": " + W.boxes + " boxes, theme " + W.theme + ", no explicit tile style");
        }
        await ctl.evaluate(k => { installStarter(k, true, true); save(true); }, key);
        await ctl.waitForTimeout(2500);
        for (const fam of ["Editorial", "Standard", "Instrument"]) {
          const p = await ctx.newPage(); watchErrors(p, errs, { prefix: "dash" });
          await p.goto(srv.base + "/dash/content?still=1");
          await until(() => p.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length), "dash", 15000);
          const r = await p.evaluate(async f => {
            THEMEV.tileStyle = f; document.documentElement.dataset.family = f.toLowerCase(); Object.keys(MODULES).forEach(id => render(id));
            await new Promise(x => setTimeout(x, 600));
            const slots = [...document.querySelectorAll(".slot")].filter(s => { const b = s.getBoundingClientRect(); return b.width > 0 && b.left >= 0 && b.right <= innerWidth + 1 && b.top >= 0 && b.bottom <= innerHeight + 1; });
            return { n: slots.length, over: slots.filter(s => { const c = s.querySelector(".card") || s; return c.scrollHeight > c.clientHeight + 2 || c.scrollWidth > c.clientWidth + 2; }).map(s => s.dataset.type || s.className) };
          }, fam);
          assert.equal(r.n, W.boxes, key + " " + w + " " + fam + ": every box is on the screen");
          assert.deepEqual(r.over, [], key + " " + w + " " + fam + ": nothing overflows its box");
          await p.close();
        }
        assert.deepEqual(errs, [], "page errors");
      }
      console.log("✓ " + key + " draws without overflow in all three families at 1920x1080 and 1280x800");
    }
  });
})().catch(e => { console.error(e); process.exit(1); });
