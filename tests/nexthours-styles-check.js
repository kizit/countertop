// Next hours' styles in the dashboard, in Chromium (tools/tiles/nexthours.js):
//   - Follow theme gives Classic under Standard, Quiet under Editorial and Hybrid under Instrument; an explicit style wins
//   - Classic keeps its dark stage (no themed class); Quiet and Hybrid sit on the theme's own tile color
//   - No overflow or script errors across small, usual, large, wide and tall boxes, with no events, a busy evening and a long title
//   - In dark and in shipped light themes the chart's text colors keep 4.5:1 against the tile they draw on
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/nexthours-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("nexthours-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("nexthours"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "nexthours" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "nexthours" });
    const shapes = [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"], ["short", "&w=24&h=5"]];
    for (const theme of ["", "&theme=builtin-light", "&theme=builtin-newspaper", "&theme=builtin-japandi", "&theme=builtin-nordic", "&theme=builtin-mid-century"]) {
      for (const [shape, size] of shapes) {
        await page.goto(srv.base + "/dash/content?preview=1&solo=nexthours" + size + theme + "&still=1", { waitUntil: "load" });
        await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=nexthours]:not(.tc)")?.clientWidth), shape, 10000);
        const r = await page.evaluate(async themeId => {
          const m = Object.values(MODULES).find(x => x.type === "nexthours"), out = {};
          const inH = (h, mm) => new Date(Date.now() + (h * 60 + (mm || 0)) * 60e3).toISOString();
          const sets = {
            none: [],
            aligned: [2, 4, 6, 8, 10, 13].map((h, i) => ({ summary: ["Dentist", "Piano lesson with Mr. Okafor at the community music school", "Swim", "Dinner with the Parks", "Parent-teacher conference with Ms. Alvarez about the spring reading program", "Trash"][i], start: inH(h, i % 2 ? 0 : 3), color: i % 2 ? "#3ba55d" : "#ffd166" })),
            busy: [{ summary: "Pick up the kids", start: inH(1, 10), color: "#ffd166" }, { summary: "Soccer practice", start: inH(2), color: "#3ba55d" }, { summary: "Parent-teacher conference with Ms. Alvarez about the spring reading program", start: inH(3, 30), color: "#7cb7ff" }, { summary: "Dinner", start: inH(5) }, { summary: "Book club", start: inH(5, 40), color: "#c792ea" }],
          };
          const ratio = (a, b) => { const l = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }; const x = l(a), y = l(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
          const rgb = col => { const z = document.createElement("canvas").getContext("2d"); z.fillStyle = col; const v = z.fillStyle; return v[0] === "#" ? [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)) : v.match(/[\d.]+/g).slice(0, 3).map(Number); };
          for (const fam of ["Standard", "Editorial", "Instrument"]) for (const [sn, evs] of Object.entries(sets)) {
            THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); m.s.style = "Follow theme";
            STATE.events = evs.map(e => Object.assign({}, e, { cal: "x" })).filter(e => !isNaN(evDate(e)));
            render(m.id); await new Promise(res => setTimeout(res, 150)); render(m.id); await new Promise(res => setTimeout(res, 150));
            const c = document.querySelector("[data-type=nexthours]:not(.tc)"), cs = getComputedStyle(c);
            const bg = cs.backgroundColor.match(/[\d.]+/g).map(Number), a = bg.length > 3 ? bg[3] : 1;
            // what lies behind a see-through tile: the theme's own page color (both ends of a gradient; the solo preview paints no page)
            const tv = themeId && THEMELIB.L.find(x => x.id === themeId), v = tv && tv.values;
            const backs = v ? (v.bg === "Gradient" ? (THEMELIB.GRADIENTS[v.gradient].match(/#[0-9a-f]{6}/gi) || []) : [v.bgColor]).map(rgb) : [rgb(getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#000")];
            const cards = backs.map(page => [0, 1, 2].map(i => Math.round(bg[i] * a + page[i] * (1 - a))));
            const worst = col => Math.min(...cards.map(card => ratio(rgb(col), card)));
            out[fam + "/" + sn] = { style: styleOf(m), themed: c.classList.contains("nh-th"), over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1,
              text: worst(getComputedStyle(c).getPropertyValue("--text") || "#fff"), dim: worst(getComputedStyle(c).getPropertyValue("--text-dim") || "#fff"),
              info: worst(getComputedStyle(c).getPropertyValue("--info")),
              hits: c._v && c._v.hits ? JSON.parse(JSON.stringify(c._v.hits)) : null,
              sum: c.querySelector(".gs").textContent };
          }
          m.s.style = "Quiet"; THEMEV.tileStyle = "Standard"; render(m.id); out.explicit = styleOf(m);
          return out;
        }, theme.replace("&theme=", ""));
        const tag = (theme || "dark") + " " + shape;
        assert.equal(r.explicit, "Quiet", tag + ": an explicit style wins");
        for (const sc of ["none", "busy", "aligned"]) {
          assert.equal(r["Standard/" + sc].style, "Classic", tag); assert.equal(r["Standard/" + sc].themed, false, tag + ": Classic keeps its dark stage");
          assert.equal(r["Editorial/" + sc].style, "Quiet", tag); assert.equal(r["Instrument/" + sc].style, "Hybrid", tag);
          for (const f of ["Editorial", "Instrument"]) {
            const x = r[f + "/" + sc];
            assert.equal(x.themed, true, tag);
            assert.ok(!x.over, tag + " " + f + " " + sc + ": nothing overflows");
            assert.ok(x.text >= 4.5, tag + " " + f + ": text contrast " + x.text.toFixed(2));
            assert.ok(x.dim >= 4.5, tag + " " + f + ": dim text contrast " + x.dim.toFixed(2));
            for (const k of ["info"]) assert.ok(x[k] >= 4.5, tag + " " + f + ": " + k + " label contrast " + x[k].toFixed(2));
            const h = x.hits; assert.ok(h, tag + " " + f + ": drew");
            const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
            for (const l of h.labels) for (const m of h.markers) assert.ok(!hit(l, m), tag + " " + f + " " + sc + ": a temperature or icon sits under an event marker");
            h.chips.forEach((k, i) => {
              assert.equal(k.text, k.full, tag + " " + f + " " + sc + ": an event title is shown whole (possibly on two lines), never cut");
              assert.ok(k.rect.x >= 0 && k.rect.x + k.rect.w <= h.W && k.rect.y >= 0 && k.rect.y + k.rect.h <= h.H, tag + " " + f + " " + sc + ": a chip stays inside the box");
              h.chips.slice(i + 1).forEach(o => assert.ok(!hit(k.rect, o.rect), tag + " " + f + " " + sc + ": two chips overlap"));
            });
            if (sc !== "none" && h.skipped && !h.more) assert.match(x.sum, /\d+ events? coming/, tag + " " + f + " " + sc + ": events without a chip are counted (+N more, or N events coming in the summary)");
            assert.ok(x.sum && !/…/.test(x.sum), tag + " " + f + ": the summary is whole facts, never cut");
          }
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log("✓ Next hours: Classic unchanged, Quiet and Hybrid follow the theme family, fit every box shape, stay readable in dark and five light themes");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
