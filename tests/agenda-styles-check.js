// Agenda's styles in the dashboard, in Chromium (tools/tiles/agenda.js):
//   - Follow theme gives List (today's look) under Standard, Timetable under Editorial and Timeline under Instrument; an explicit style wins (Day periods is explicit only)
//   - List is drawn exactly as before (no style classes, the usual markup, "How many events" still limits it)
//   - Day periods, Timetable and Timeline show every event that fits, in all five box shapes, and the tile does not overflow
//   - "+N more" appears only when events were left out, and its number is exactly the number left out
//   - the timeline marks "now", each event keeps its calendar color, and the drawn lines and text use the theme's own readable colors
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/agenda-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("agenda-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("agenda"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "agenda" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "agenda" });
    const out = {};
    for (const [shape, size] of [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]]) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=agenda" + size + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type]:not(.tc)")?.clientWidth), shape, 10000);
      out[shape] = await page.evaluate(async () => {
        const m = Object.values(MODULES).find(x => x.type === "agenda"), r = {};
        const mk = n => { const a = []; for (let i = 0; i < n; i++) a.push({ summary: "Event " + (i + 1), start: new Date(Date.now() + (i * 55 + 20) * 60e3 + (i > 3 ? i * 6 * 3600e3 : 0)).toISOString(), color: i % 2 ? "#3ba55d" : "#7cb7ff", cal: "x" }); return a; };
        const draw = async (fam, n, style) => {
          STATE.events = mk(n); THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase();
          if (style) m.s.style = style; else m.s.style = "Follow theme";
          render(m.id); await new Promise(res => setTimeout(res, 250));
          const c = document.querySelector("[data-type=agenda]:not(.tc)"), ag = c.querySelector(".ag"), more = c.querySelector(".more");
          const shown = c.querySelectorAll(".ev:not(.now)").length;
          return { style: styleOf(m), cls: c.className, html: c.innerHTML, shown, more: more ? +more.textContent.replace(/\D/g, "") : 0, over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 || !!ag && (ag.scrollHeight > ag.clientHeight + 1 || ag.scrollWidth > ag.clientWidth + 1),
            now: !!c.querySelector(".now"), colors: [...c.querySelectorAll(".ev[style]")].length, text: c.textContent, h: c.clientHeight };
        };
        r.saved = m.s.style;
        r.list = await draw("Standard", 3);
        r.tt = await draw("Editorial", 3); r.tl = await draw("Instrument", 3); r.per = await draw("Standard", 3, "Day periods");
        r.explicit = await draw("Instrument", 3, "Timetable");
        r.many = {}; for (const [k, fam, sty] of [["per", "Standard", "Day periods"], ["tt", "Editorial", ""], ["tl", "Instrument", ""]]) r.many[k] = await draw(fam, 40, sty);
        r.few = {}; for (const [k, fam, sty] of [["per", "Standard", "Day periods"], ["tt", "Editorial", ""], ["tl", "Instrument", ""]]) r.few[k] = await draw(fam, 2, sty);
        r.count = await draw("Standard", 40);
        // the timeline's drawn parts use the theme's colors: dots outlined in the text color, the line in the track color, text in text or dim
        STATE.events = mk(3); THEMEV.tileStyle = "Instrument"; m.s.style = "Follow theme"; render(m.id); await new Promise(res => setTimeout(res, 250));
        const c = document.querySelector("[data-type=agenda]:not(.tc)"), cs = e => getComputedStyle(e), rs = getComputedStyle(document.documentElement);
        const dot = cs(c.querySelector(".ev:not(.now) .dt"), "::before"), dotB = getComputedStyle(c.querySelector(".ev:not(.now) .dt"), "::before"), rail = getComputedStyle(c.querySelector(".dt"), "::after");
        r.tlStyle = { dotBorder: dotB.borderTopColor, dotW: dotB.borderTopWidth, dotFill: dotB.backgroundColor, rail: rail.backgroundColor, track: rs.getPropertyValue("--track"), fg: cs(c.querySelector(".ev:not(.now) .tt")).color, dim: cs(c.querySelector(".gh .gl, .more") || c.querySelector(".tm")).color, minFont: Math.min(...[...c.querySelectorAll(".ag .tm,.ag .tt,.ag .gl,.ag .more")].map(e => parseFloat(cs(e).fontSize))) };
        m.s.style = r.saved;
        return r;
      });
    }
    for (const [shape, r] of Object.entries(out)) {
      assert.equal(r.saved, "Follow theme", shape + ": the saved style stays Follow theme");
      assert.equal(r.list.style, "List"); assert.doesNotMatch(r.list.cls, /as-(per|tt|tl)/, "List has no style classes"); assert.doesNotMatch(r.list.html, /class="ag"/); assert.match(r.list.html, /<div class="li" data-keep(="")?/, "List keeps the usual markup");
      assert.equal(r.tt.style, "Timetable"); assert.match(r.tt.cls, /as-tt/); assert.equal(r.tl.style, "Timeline"); assert.match(r.tl.cls, /as-tl/);
      assert.equal(r.per.style, "Day periods"); assert.match(r.per.cls, /as-per/); assert.equal(r.explicit.style, "Timetable", "an explicit style beats the theme's family");
      assert.ok(r.tl.now, shape + ": the timeline marks now"); assert.doesNotMatch(r.tt.cls, /as-tl/);
      for (const k of ["tt", "tl", "per"]) {
        assert.equal(r.few[k].more, 0, shape + " " + k + ": no +N more when everything is shown");
        assert.equal(r[k].over, false, shape + " " + k + " does not overflow");
        assert.ok(r[k].shown >= 1, shape + " " + k + " shows an event");
        assert.equal(r.few[k].over, false, shape + " " + k + " (2 events) does not overflow");
        const m = r.many[k]; assert.equal(m.over, false, shape + " " + k + " (40 events) does not overflow");
        assert.ok(m.shown >= 1, shape + " " + k + " keeps the first event");
        if (m.shown < 40) assert.equal(m.more, 40 - m.shown, shape + " " + k + ": +N more is exactly what was left out"); else assert.equal(m.more, 0);
        assert.ok(m.colors >= m.shown - 0, shape + " " + k + ": every event keeps its calendar color");
      }
      if (shape !== "small") for (const k of ["tt", "tl", "per"]) assert.equal(r.few[k].shown, 2, shape + " " + k + ": both events shown");
      assert.ok(r.many.tl.shown >= (shape === "small" ? 1 : 3), shape + ": the timeline fills the box");
      assert.equal(r.count.html.match(/class="li"/g).length + 0, 5, shape + ": List still shows its configured count"); 
      const t = r.tlStyle; assert.equal(t.dotW, "2px"); assert.equal(t.dotBorder, t.fg, "the dots are outlined in the text color"); assert.ok(t.minFont >= 15, shape + ": smallest text is " + t.minFont + "px");
      assert.notEqual(t.dotFill, "rgba(0, 0, 0, 0)", "dots are filled with the calendar color or the accent");
    }
    assert.deepEqual(errors, [], "no script errors");
    console.log("agenda-styles-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
