// Clock's styles in the dashboard, in Chromium (tools/tiles/clock.js):
//   - Follow theme gives Classic (today's look) under Standard, Edition under Editorial and Dot matrix under Instrument; an explicit style wins
//   - Classic is drawn exactly as before (no style classes, the usual markup)
//   - Edition and Dot matrix show the time, the date and the greeting and do not overflow in a small, usual, wide, large or tall box
//   - the time is drawn as dots (one line, or hours over minutes in a tall box) and read out as text; a box too small for dots falls back to Classic
//   - 24-hour time, seconds and no AM/PM are kept
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/clock-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("clock-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("clockstyles"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "clockstyles" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "clockstyles" });
    const out = {};
    for (const [shape, size] of [["small", "&w=8&h=10"], ["usual", ""], ["wide", "&w=24&h=8"], ["large", "&w=24&h=20"], ["tall", "&w=8&h=24"]]) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=clock" + size + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=clock]:not(.tc)")?.clientWidth), shape, 10000);
      out[shape] = await page.evaluate(async () => {
        const m = Object.values(MODULES).find(x => x.type === "clock"), r = {};
        const draw = async fam => {
          THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); render(m.id); await new Promise(res => setTimeout(res, 150)); render(m.id); await new Promise(res => setTimeout(res, 100));      // the second draw is the next tick: it settles anything that arrived late (an emoji font)
          const c = document.querySelector("[data-type=clock]:not(.tc)"), root = c.querySelector(".ed, .dm");
          const over = e => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1;
          return { style: styleOf(m), html: c.innerHTML, text: c.textContent, over: root ? over(root) : over(c), cls: (c.querySelector(".m-clock") || {}).className || "", svg: !!c.querySelector("svg.mx"), label: (c.querySelector("svg.mx") || { getAttribute: () => "" }).getAttribute("aria-label"), box: c.clientWidth + "x" + c.clientHeight };
        };
        r.saved = m.s.style;
        r.classic = await draw("Standard"); r.edition = await draw("Editorial"); r.dots = await draw("Instrument");
        m.s.style = "Edition"; r.explicit = await draw("Instrument");
        m.s.style = "Follow theme"; m.s.seconds = true; m.s.ampm = false; r.secs = await draw("Instrument"); r.secsEd = await draw("Editorial");
        m.s.seconds = false; m.s.ampm = true; m.s.date = false; m.s.greeting = false; r.bare = await draw("Editorial");
        return r;
      });
    }
    for (const [shape, r] of Object.entries(out)) {
      assert.equal(r.saved, "Follow theme", shape + ": the saved style stays Follow theme");
      assert.equal(r.classic.style, "Classic"); assert.match(r.classic.cls, /cs-classic/); assert.doesNotMatch(r.classic.html, /class="ed|class="dm/, "Classic keeps the usual markup");
      assert.equal(r.edition.style, "Edition"); assert.match(r.edition.cls, /cs-edition/); assert.equal(r.edition.over, false, shape + ": Edition does not overflow (" + r.edition.box + ")");
      assert.match(r.edition.text, /\d{1,2}:\d{2}/, shape + ": Edition shows the time"); assert.match(r.edition.text, /20\d\d/, shape + ": and the date");
      assert.equal(r.dots.style, "Dot matrix"); assert.equal(r.dots.over, false, shape + ": Dot matrix does not overflow (" + r.dots.box + ")");
      assert.ok(r.dots.svg, shape + ": Dot matrix draws dots"); assert.match(r.dots.label, /\d{1,2}:\d{2}/, "the dots are read out as the time"); assert.match(r.dots.text, /20\d\d/, shape + ": and the date is text");
      assert.equal(r.explicit.style, "Edition", "an explicit style beats the theme's family");
      assert.match(r.secs.label, /\d{1,2}:\d{2}:\d{2}$/, shape + ": seconds show in the dots, with no AM/PM when it is off"); assert.equal(r.secs.over, false);
      assert.match(r.secsEd.text, /\d:\d{2}:\d{2}/, shape + ": seconds show in Edition"); assert.equal(r.secsEd.over, false);
      assert.doesNotMatch(r.bare.text, /20\d\d/, "no date when the date is off"); assert.equal(r.bare.over, false);
    }
    // wide and shallow boxes lay Edition out in a row; tall ones stack hours over minutes
    assert.match(out.wide.edition.html, /class="ed wide"/); assert.match(out.tall.edition.html, /class="ed tall"/); assert.match(out.large.edition.html, /class="ed col"/);
    assert.equal(out.tall.dots.html.match(/<path/g).length, 2, "dots are two paths however many dots");
    assert.deepEqual(errors, [], "no script errors");
    console.log("clock-styles-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
