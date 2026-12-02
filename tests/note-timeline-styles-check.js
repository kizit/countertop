// Note's and Day timeline's styles in the dashboard, in Chromium (tools/tiles/note.js, tools/tiles/timeline.js):
//   - Follow theme gives Plain / Classic under Standard, Heading / Ruler under Editorial and Divider / Horizon under Instrument; an explicit style wins
//   - Plain and Classic are drawn exactly as before (the usual markup, no style classes)
//   - Heading, Divider, Ruler and Horizon do not overflow, keep text at 15px or larger, never cut anything with "…", and keep the first line / every shown title whole
//   - Timeline titles never overlap one another, and shown events plus "+N more" always add up to the day's events
//   - Text keeps 4.5:1 against the tile in dark and in the five shipped light themes
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/note-timeline-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

const LIB = `
  const ratio = (a, b) => { const l = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }; const x = l(a), y = l(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const rgb = col => { const z = document.createElement("canvas").getContext("2d"); z.fillStyle = col; const v = z.fillStyle; return v[0] === "#" ? [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)) : v.match(/[\\d.]+/g).slice(0, 3).map(Number); };
  const worstOf = (c, themeId) => {
    const bg = getComputedStyle(c).backgroundColor.match(/[\\d.]+/g).map(Number), a = bg.length > 3 ? bg[3] : 1;
    const tv = themeId && THEMELIB.L.find(x => x.id === themeId), v = tv && tv.values;
    const backs = v ? (v.bg === "Gradient" ? (THEMELIB.GRADIENTS[v.gradient].match(/#[0-9a-f]{6}/gi) || []) : [v.bgColor]).map(rgb) : [rgb(getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#000")];
    const cards = backs.map(p => [0, 1, 2].map(i => Math.round(bg[i] * a + p[i] * (1 - a))));
    return col => Math.min(...cards.map(card => ratio(rgb(col), card)));
  };
  const fontsOf = (c, sel) => { const z = parseFloat(getComputedStyle(c.querySelector(".nt, .tla") || c).zoom) || 1; return Math.min(99, ...[...c.querySelectorAll(sel)].filter(e => e.offsetParent && e.textContent.trim()).map(e => parseFloat(getComputedStyle(e).fontSize) * z)); };`;

async function main() {
  await runSuite("note-timeline-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("notetl"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "notetl", trace: false });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "notetl" });
    await page.clock.setFixedTime(new Date(new Date().setHours(14, 0, 0, 0)));
    const all = [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]];
    const themes = ["", "&theme=builtin-light", "&theme=builtin-newspaper", "&theme=builtin-japandi", "&theme=builtin-nordic", "&theme=builtin-mid-century"];
    const shapesFor = th => th === "" ? all : all.filter(s => ["small", "usual", "wide"].includes(s[0]));      // dark gets every shape; each light theme a few
    for (const type of ["note", "timeline"]) for (const th of themes) for (const [shape, size] of shapesFor(th)) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=" + type + size + th + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(t => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=" + t + "]:not(.tc)")?.clientWidth, type), type + " " + shape, 10000);
      const tag = type + " " + (th || "dark") + " " + shape;
      const out = await page.evaluate(`(async () => { ${LIB}
        const type = ${JSON.stringify(type)}, themeId = ${JSON.stringify(th.replace("&theme=", ""))}, m = Object.values(MODULES).find(x => x.type === type), res = {};
        const at = (h, mi) => { const d = new Date(); d.setHours(0, 0, 0, 0); return new Date(d.getTime() + (h * 60 + (mi || 0)) * 60e3).toISOString(); };
        const scenes = type === "note"
          ? { one: ["Welcome home!"], multi: ["Wi-Fi: HomeNetwork", "Password: sunny-days-42", "Guests are welcome to stay"], long: ["Please take the trash and recycling bins to the curb before 7 AM on Thursday morning", "Recycling goes out on alternating weeks, so check the calendar on the fridge", "Thank you!", "Love, the family"] }
          : { none: [], day: [{ summary: "School drop-off", start: at(8, 15), end: at(8, 45) }, { summary: "Dentist", start: at(13), end: at(14), color: "#7cb7ff" }, { summary: "Dinner with the Parks", start: at(18, 30), end: at(20, 30), color: "#ff8a5c" }],
              busy: [["Parent-teacher conference with Ms. Alvarez about the spring reading program", 9, 10.5], ["Standup", 9.25, 9.75], ["Lunch with Sam", 12, 13], ["Call the plumber about the upstairs bathroom", 12.5, 13.25], ["Gym", 13, 14], ["Groceries", 14.5, 15.25], ["Homework help", 15, 16], ["Pick up cake", 15.5, 15.8], ["Soccer practice at Riverside Park", 16.5, 18], ["Dinner", 18.25, 19.5], ["Book club", 19.5, 21], ["Call Mom", 20, 20.5]].map(([t, a, b]) => ({ summary: t, start: at(Math.floor(a), (a % 1) * 60), end: at(Math.floor(b), (b % 1) * 60) })) };
        for (const fam of ["Standard", "Editorial", "Instrument"]) for (const [sn, data] of Object.entries(scenes)) {
          THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); m.s.style = "Follow theme";
          if (type === "note") m.s.text = data; else STATE.events = data.map(e => Object.assign({}, e, { cal: "x" })).filter(e => !isNaN(evDate(e)));
          render(m.id); await new Promise(r => setTimeout(r, 150)); render(m.id); await new Promise(r => setTimeout(r, 150));
          const c = document.querySelector("[data-type=" + type + "]:not(.tc)"), worst = worstOf(c, themeId);
          const o = { style: styleOf(m), cls: c.className, html: c.innerHTML, over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1, ellipsis: c.textContent.includes("…") };
          if (type === "note") {
            const nt = c.querySelector(".nt"); o.styled = !!nt;
            if (nt) { o.over = o.over || nt.scrollHeight > nt.clientHeight + 1 || nt.scrollWidth > nt.clientWidth + 1; o.minFont = fontsOf(c, ".nt-h, .nt-s"); o.first = c.querySelector(".nt-h").textContent === data[0]; o.lines = +nt.dataset.lines; o.total = data.length;
              o.cHead = worst(getComputedStyle(c.querySelector(".nt-h")).color); const s = c.querySelector(".nt-s"); o.cSub = s ? worst(getComputedStyle(s).color) : 99; }
          } else {
            const ax = c.querySelector(".tla"); o.styled = !!ax;
            if (ax) {
              o.over = o.over || ax.scrollHeight > ax.clientHeight + 1 || ax.scrollWidth > ax.clientWidth + 1;
              o.minFont = fontsOf(c, ".tle, .tlh, .tlm, .tlq, h3, h3 small");
              const labs = [...ax.querySelectorAll(".tle")], R = ax.getBoundingClientRect();
              const rects = labs.map(e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
              o.inside = rects.every(b => b.x >= R.x - 1 && b.x + b.w <= R.x + R.width + 1 && b.y >= R.y - 1 && b.y + b.h <= R.y + R.height + 1);
              o.overlap = rects.some((a, i) => rects.slice(i + 1).some(b => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y));
              o.shown = labs.length; const mo = c.textContent.match(/\\+(\\d+) more/); o.more = mo ? +mo[1] : 0; o.total = data.length;
              o.whole = labs.every(e => data.some(d => d.summary === e.textContent));
              o.cLab = labs.length ? worst(getComputedStyle(labs[0]).color) : 99; o.cHour = worst(getComputedStyle(ax.querySelector(".tlh")).color);
            }
          }
          res[fam + "/" + sn] = o;
        }
        m.s.style = type === "note" ? "Heading" : "Ruler"; THEMEV.tileStyle = "Standard"; render(m.id); res.explicit = styleOf(m);
        return res; })()`);
      assert.equal(out.explicit, type === "note" ? "Heading" : "Ruler", tag + ": an explicit style wins");
      for (const [k, o] of Object.entries(out)) {
        if (k === "explicit") continue;
        const [fam, sc] = k.split("/"), want = type === "note" ? { Standard: "Plain", Editorial: "Heading", Instrument: "Divider" }[fam] : { Standard: "Classic", Editorial: "Ruler", Instrument: "Horizon" }[fam], id = tag + " " + k;
        assert.equal(o.style, want, id + ": follows the theme family");
        if (fam === "Standard") { assert.ok(!o.styled, id + ": the usual look keeps the usual markup"); assert.doesNotMatch(o.cls, /tl-ruler|tl-horizon|nt-on/, id); continue; }
        assert.ok(o.styled, id + ": drawn in the new style");
        assert.equal(o.over, false, id + ": does not overflow"); assert.equal(o.ellipsis, false, id + ': nothing cut with "…"');
        assert.ok(o.minFont >= 15 - 0.01, id + ": text >= 15px (got " + o.minFont + ")");
        if (type === "note") {
          assert.ok(o.first, id + ": the first line (headline) always shows whole"); assert.ok(o.lines >= 1 && o.lines <= o.total, id);
          if (sc !== "long") assert.equal(o.lines, o.total, id + ": a short note shows every line");
          assert.ok(o.cHead >= 4.5 && o.cSub >= 4.5, id + ": contrast " + o.cHead.toFixed(2) + " / " + o.cSub.toFixed(2));
        } else {
          assert.ok(o.inside, id + ": titles stay inside the tile"); assert.equal(o.overlap, false, id + ": titles do not overlap"); assert.ok(o.whole, id + ": every title is whole");
          assert.equal(o.shown + o.more, o.total, id + ': shown + "+N more" = every event (' + o.shown + " + " + o.more + " vs " + o.total + ")");
          if (sc === "day") assert.ok(o.shown >= 1, id + ": an ordinary day shows something");
          assert.ok(o.cLab >= 4.5 && o.cHour >= 4.5, id + ": contrast " + o.cLab.toFixed(2) + " / " + o.cHour.toFixed(2));
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log("✓ Note and Day timeline: Plain/Classic unchanged; Heading, Divider, Ruler and Horizon follow the theme family, fit every box shape, stay readable in dark and five light themes");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
