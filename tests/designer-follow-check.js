// A new Tile Designer design starts from the look a tile shows now. On Follow theme that is the look the theme's family asks
// for (Clock: Classic, Edition, Dot matrix), never the words "Follow theme" and never a fixed default.
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/designer-follow-check.js
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");
(async () => {
  await runSuite("designer-follow-check", async ({ openContext, watchErrors, onCleanup }) => {
    const srv = await startServer(makeDataDir("designer-follow", {})); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1280, height: 800 }, useFixtures: true, label: "dzf" });
    const p = await ctx.newPage(); const errs = []; watchErrors(p, errs, { prefix: "dash" });
    await p.goto(srv.base + "/dash/content?preview=1&solo=clock&still=1");
    await until(() => p.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length), "dashboard", 15000);
    const r = await p.evaluate(() => {
      const m = Object.values(MODULES).find(x => x.type === "clock"), out = {};
      for (const f of ["Standard", "Editorial", "Instrument"]) {
        THEMEV.tileStyle = f; document.documentElement.dataset.family = f.toLowerCase();
        out[f] = { follows: m.s.style, style: styleOf(m), parts: JSON.stringify(designFromPreset(m).parts) };
      }
      return out;
    });
    assert.deepEqual(Object.values(r).map(x => x.follows), ["Follow theme", "Follow theme", "Follow theme"], "the tile stays on Follow theme");
    assert.deepEqual(Object.values(r).map(x => x.style), ["Classic", "Edition", "Dot matrix"], "the resolved look follows the family");
    assert.equal(new Set(Object.values(r).map(x => x.parts)).size, 3, "a new design starts from the look the family shows");
    assert.deepEqual(errs, [], "page errors");
    console.log("✓ a new design starts from the resolved look of a Follow theme tile, in each family");
  });
})().catch(e => { console.error(e); process.exit(1); });
