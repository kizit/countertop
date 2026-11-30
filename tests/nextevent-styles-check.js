// Next event's styles in the dashboard, in Chromium (tools/tiles/nextevent.js):
//   - Follow theme gives Plain (today's look) under Standard, Banner under Editorial and Ring under Instrument; an explicit style wins
//   - Plain is drawn exactly as before (no style classes, the usual markup)
//   - Banner and Ring keep the title, the start time and the place, and the tile does not overflow in a wide, shallow or a tall, narrow box
//   - the close-to-start emphasis shows while the start is within the take-over minutes and is gone on the next draw once it isn't
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/nextevent-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("nextevent-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("nextevent"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "nextevent" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "nextevent" });
    const out = {};
    for (const [shape, size] of [["usual", ""], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]]) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=nextevent" + size + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type]:not(.tc)")?.clientWidth), shape, 10000);
      out[shape] = await page.evaluate(async () => {
        const m = Object.values(MODULES).find(x => x.type === "nextevent"), r = {};
        const at = mins => { STATE.events = [{ summary: "Soccer practice", start: new Date(Date.now() + mins * 60e3).toISOString(), location: "Riverside Park", cal: "x" }]; };
        const draw = async (fam, mins) => {
          THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); at(mins); render(m.id); await new Promise(res => setTimeout(res, 200));
          const c = document.querySelector("[data-type=nextevent]:not(.tc)");
          return { style: styleOf(m), cls: c.className, text: c.textContent, svg: !!c.querySelector("svg.ring"), over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1, html: c.innerHTML };
        };
        r.saved = m.s.style;
        r.plain = await draw("Standard", 12);
        r.banner = await draw("Editorial", 12); r.bannerFar = await draw("Editorial", 300);
        r.ring = await draw("Instrument", 12); r.ringFar = await draw("Instrument", 300);
        m.s.style = "Banner"; r.explicit = await draw("Instrument", 12); m.s.style = r.saved;
        return r;
      });
    }
    for (const [shape, r] of Object.entries(out)) {
      assert.equal(r.saved, "Follow theme", shape + ": the saved style stays Follow theme");
      assert.equal(r.plain.style, "Plain"); assert.doesNotMatch(r.plain.cls, /ns-|\bem\b/, "Plain has no style classes");
      assert.match(r.plain.html, /<div class="when">[^<]*<\/div><div class="what" data-keep/, "Plain keeps the usual markup");
      assert.equal(r.banner.style, "Banner"); assert.match(r.banner.cls, /ns-banner/); assert.match(r.banner.cls, /\bem\b/, shape + ": close to the start the Banner is emphasized");
      assert.doesNotMatch(r.bannerFar.cls, /\bem\b/, shape + ": and plain again when the start is hours away");
      assert.equal(r.ring.style, "Ring"); assert.ok(r.ring.svg, "the Ring draws a ring"); assert.match(r.ring.cls, /\bem\b/); assert.doesNotMatch(r.ringFar.cls, /\bem\b/);
      assert.match(r.ring.text, /12/); assert.match(r.ring.text, /Soccer practice/); assert.match(r.ring.text, /Riverside Park/);
      for (const k of ["banner", "bannerFar", "ring", "ringFar"]) { assert.match(r[k].text, /Soccer practice/, shape + " " + k + " keeps the title"); assert.match(r[k].text, /Riverside Park/, shape + " " + k + " keeps the place"); assert.equal(r[k].over, false, shape + " " + k + " does not overflow"); }
      assert.equal(r.explicit.style, "Banner", "an explicit style beats the theme's family");
    }
    assert.deepEqual(errors, [], "no script errors");
    console.log("nextevent-styles-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
