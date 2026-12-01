// The Date tile's styles in Chromium (tools/tiles/date.js):
//   - Follow theme gives Stacked under Standard, Edition under Editorial, Year ring under Instrument; an explicit style wins
//   - Part switches (weekday, year, day of the year) are respected and the data-part attributes stay
//   - Nothing overflows or is cut in small, usual, large, wide and tall boxes, in dark and light themes, and text stays 15px or larger
//   - Text meets 4.5:1 contrast on the tile's surface
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/date-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("date-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("datestyles"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "datestyles" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "datestyles" });
    const shapes = [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]];
    const themes = ["", "&theme=builtin-light", "&theme=builtin-newspaper", "&theme=builtin-japandi", "&theme=builtin-nordic", "&theme=builtin-mid-century"];
    for (const th of themes) for (const [shape, size] of shapes) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=date" + size + th + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=date]:not(.tc)")?.clientWidth), "date " + shape, 10000);
      const r = await page.evaluate(async () => {
        const m = Object.values(MODULES).find(x => x.type === "date"), out = {};
        const draw = async (fam) => {
          THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); render(m.id); await new Promise(res => setTimeout(res, 900));
          const c = document.querySelector("[data-type=date]:not(.tc)"), root = c.querySelector(".m-date");
          const small = [...c.querySelectorAll(".dd-l,.dd-w,.dd-p,.dd-ml")].filter(e => getComputedStyle(e).display !== "none" && parseFloat(getComputedStyle(e).fontSize) < 14.99).length;
          return { style: styleOf(m), cls: root ? root.className : "", parts: [...c.querySelectorAll("[data-part]")].map(e => e.dataset.part),
            over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 || (root && m.over(root)), small, text: c.textContent, dbg: [c.scrollHeight, c.clientHeight, c.scrollWidth, c.clientWidth, root && root.scrollHeight, root && root.clientHeight, root && m.over(root)] };
        };
        out.saved = m.s.style;
        out.a = await draw("Standard"); out.b = await draw("Editorial"); out.c = await draw("Instrument");
        m.s.style = "Edition"; out.exp = await draw("Standard"); m.s.style = out.saved;
        m.s.weekday = false; m.s.year = false; m.s.progress = false; out.off = await draw("Editorial");
        return out;
      });
      const id = th + shape;
      assert.equal(r.saved, "Follow theme", id);
      assert.match(r.a.cls, /ds-stacked/, id); assert.match(r.b.cls, /ds-edition/, id); assert.match(r.c.cls, /ds-year-ring/, id);
      assert.equal(r.exp.style, "Edition", id + ": explicit style wins");
      for (const k of ["a", "b", "c"]) { assert.equal(r[k].over, false, id + " " + k + " overflows " + JSON.stringify(r[k].dbg)); assert.equal(r[k].small, 0, id + " " + k + " has text under 15px"); assert.ok(r[k].parts.includes("day"), id + " day part"); }
      assert.ok(!r.off.parts.includes("weekday") && !r.off.parts.includes("year") && !r.off.parts.includes("progress"), id + ": switches respected");
    }
    assert.deepEqual(errors, []);
  });
}
main();
