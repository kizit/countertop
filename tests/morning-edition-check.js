// The Morning Edition layout: nine boxes, no tile set to a style of its own (every style follows the theme, so the layout
// reads as Editorial under its own theme and switches to Standard or Instrument with the theme), a rule or no edge on each
// box, nothing overflowing its box at 1920x1080 or 1280x800 in any of the three families. Run with: node tests/morning-edition-check.js
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

(async () => {
  await runSuite("morning-edition-check", async ({ openContext, watchErrors, onCleanup }) => {
    const srv = await startServer(makeDataDir("morning-edition", {})); onCleanup(() => srv.stop());
    for (const [w, h] of [[1920, 1080], [1280, 800]]) {
      const ctx = await openContext({ base: srv.base, viewport: { width: w, height: h }, useFixtures: true, realSaves: true, label: "me" + w });
      const errs = [];
      const ctl = await ctx.newPage(); watchErrors(ctl, errs, { prefix: "ctl" });
      await ctl.goto(srv.base + "/control");
      await until(() => ctl.evaluate(() => typeof installStarter === "function" && !!mods.tiles && typeof LIB !== "undefined"), "Controls");
      if (w === 1920) {
        const info = await ctl.evaluate(() => ({ theme: STARTERS.morning.theme, tileStyle: STARTERS.morning.look.tileStyle, boxes: STARTERS.morning.boxes.map(b => ({ type: b.type, style: (b.settings || {}).style || null, edge: (b.appearance || {}).edge || null })) }));
        assert.equal(info.theme, "builtin-morning-edition"); assert.equal(info.tileStyle, "Editorial");
        assert.equal(info.boxes.length, 9);
        for (const b of info.boxes) assert.equal(b.style, null, b.type + " follows the theme's tile style");
        assert.deepEqual(info.boxes.slice(0, 3).map(b => b.edge), ["rule-thick", "rule-thick", "rule-thick"], "a thick rule across the masthead");
        console.log("✓ Morning Edition: nine boxes, no explicit tile style, masthead rules");
      }
      await ctl.evaluate(() => { installStarter("morning", true, true); save(true); });
      await ctl.waitForTimeout(2500);
      for (const fam of ["Editorial", "Standard", "Instrument"]) {
        const p = await ctx.newPage(); watchErrors(p, errs, { prefix: "dash" });
        await p.goto(srv.base + "/dash/content?still=1");
        await until(() => p.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length), "dash", 15000);
        const r = await p.evaluate(async f => {
          THEMEV.tileStyle = f; document.documentElement.dataset.family = f.toLowerCase(); Object.keys(MODULES).forEach(id => render(id));
          await new Promise(x => setTimeout(x, 600));
          const slots = [...document.querySelectorAll(".slot")].filter(s => { const b = s.getBoundingClientRect(); return b.width > 0 && b.left >= 0 && b.right <= innerWidth + 1 && b.top >= 0 && b.bottom <= innerHeight + 1; });
          return { n: slots.length, ty: slots.map(s => s.dataset.type || s.className.slice(0, 30)), over: slots.filter(s => { const c = s.querySelector(".card") || s; return c.scrollHeight > c.clientHeight + 2 || c.scrollWidth > c.clientWidth + 2; }).map(s => s.dataset.type || s.className) };
        }, fam);
        assert.equal(r.n, 9, w + " " + fam + ": nine boxes on the screen " + JSON.stringify(r.ty));
        assert.deepEqual(r.over, [], w + " " + fam + ": nothing overflows its box");
        await p.close();
      }
      assert.deepEqual(errs, [], "page errors");
    }
    console.log("✓ Morning Edition draws without overflow in all three families at 1920x1080 and 1280x800");
  });
})().catch(e => { console.error(e); process.exit(1); });
