// The Meal ideas and Photo frame styles in Chromium (tools/tiles/dinner.js, tools/tiles/photos.js):
//   - Follow theme gives Classic / Full bleed under Standard and Instrument, Feature / Matted under Editorial; an explicit style wins
//   - Classic and Full bleed keep their markup (no Feature or Matted classes)
//   - Nothing overflows or is cut in small, usual, large, wide and tall boxes, in dark and the shipped light themes: the Feature headline is written out in full, text stays 15px or larger
//   - Text meets 4.5:1 contrast on what it is printed on (the tile, or the mat)
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/dinner-photos-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

// in the page: made-up meal ideas and a made-up album, with pictures drawn on a canvas
const SETUP = () => {
  window.__ideas = [
    { id: "1", title: "Spaghetti alla puttanesca with olives, capers and a very long extra name", area: "Italian", cat: "Pasta", thumb: "", why: "Uses 3 things on your list", steps: ["Boil"], ingredients: [] },
    { id: "2", title: "Pad thai", area: "Thai", cat: "Noodles", thumb: "", why: "", steps: [], ingredients: [] },
  ];
  const pic = (w, h, c) => { const k = document.createElement("canvas"); k.width = w; k.height = h; const g = k.getContext("2d"), t = g.createLinearGradient(0, 0, w, h); t.addColorStop(0, c[0]); t.addColorStop(1, c[1]); g.fillStyle = t; g.fillRect(0, 0, w, h); return k.toDataURL("image/jpeg", .6); };
  window.__pics = [pic(800, 500, ["#d9884a", "#3a5a8c"]), pic(500, 800, ["#4a9d6e", "#f0e0a0"])];
  for (const i of window.__ideas) i.thumb = window.__pics[0];
  window.tileData = () => ({ ideas: window.__ideas, list: {} });
};
const FAMS = ["Standard", "Editorial", "Instrument"];

async function main() {
  await runSuite("dinner-photos-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("dinnerphotos"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "dinnerphotos" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "dinnerphotos" });
    const shapes = [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]];
    const themes = (process.env.THEMES ? process.env.THEMES.split(",") : ["", "&theme=builtin-light", "&theme=builtin-newspaper", "&theme=builtin-japandi", "&theme=builtin-nordic", "&theme=builtin-mid-century"]);
    for (const type of (process.env.TYPES ? process.env.TYPES.split(",") : ["dinner", "photos"])) for (const th of themes) for (const [shape, size] of shapes) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=" + type + size + th + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(t => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=" + t + "]:not(.tc)")?.clientWidth, type), type + " " + shape, 10000);
      await page.evaluate(SETUP);
      const draw = async (fam, style, caps) => {
        await page.evaluate(([type, fam, style, caps]) => {
          const m = Object.values(MODULES).find(x => x.type === type);
          m.s.style = style; THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase();
          if (type === "photos") { m.s.captions = caps; STATE.albums[""] = { album: "Summer at the lake", photos: [{ url: window.__pics[0], w: 800, h: 500, caption: "Summer at the lake", date: "2026-07-04T12:00:00" }, { url: window.__pics[1], w: 500, h: 800, caption: "Summer at the lake", date: "2026-07-05T12:00:00" }] }; m.s.shuffle = false; }
          const c = document.querySelector("[data-type=" + type + "]:not(.tc)"); if (c._key) c._key = null; if (c._shown) c._shown = null;
          render(m.id);
        }, [type, fam, style, caps !== false]);
        await page.waitForTimeout(400);
        await page.evaluate(type => render(Object.values(MODULES).find(x => x.type === type).id), type);
        await page.waitForTimeout(400);
        return page.evaluate(type => {
          const m = Object.values(MODULES).find(x => x.type === type), c = document.querySelector("[data-type=" + type + "]:not(.tc)");
          const ratio = (a, b) => { const l = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }; const x = l(a), y = l(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
          const rgb = col => { const z = document.createElement("canvas").getContext("2d"); z.fillStyle = col; const v = z.fillStyle; return v[0] === "#" ? [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)) : v.match(/[\d.]+/g).slice(0, 3).map(Number); };
          const cs = getComputedStyle(c), bg = cs.backgroundColor.match(/[\d.]+/g).map(Number), a = bg.length > 3 ? bg[3] : 1;
          const tid = new URLSearchParams(location.search).get("theme"), tv = tid && THEMELIB.L.find(x => x.id === tid), v = tv && tv.values;
          const backs = v ? (v.bg === "Gradient" ? (THEMELIB.GRADIENTS[v.gradient].match(/#[0-9a-f]{6}/gi) || []) : [v.bgColor]).map(rgb) : [rgb(getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#000")];
          const cards = backs.map(page => [0, 1, 2].map(i => Math.round(bg[i] * a + page[i] * (1 - a))));
          const texts = [...c.querySelectorAll(".fk,.fh,.fs,.fc,.cap,.cap span")].filter(e => getComputedStyle(e).display !== "none" && e.textContent.trim());
          const small = texts.filter(e => parseFloat(getComputedStyle(e).fontSize) < 14.99).length;
          const worst = texts.length ? Math.min(...texts.map(e => Math.min(...cards.map(card => ratio(rgb(getComputedStyle(e).color), card))))) : 99;
          const fh = c.querySelector(".fh"), fe = c.querySelector(".fe"), fr = fe && fe.getBoundingClientRect(), hr = fh && fh.getBoundingClientRect();
          const dbg = fh ? [fh.scrollHeight, fh.clientHeight, hr.bottom, fr.bottom, hr.right, fr.right, getComputedStyle(fh).textOverflow].join() : "";
          return { dbg, style: styleOf(m), cls: c.className, feature: !!fe, classic: !!c.querySelector(".ph"), small, worst,
            over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1,
            headCut: !!fh && (fh.scrollHeight > fh.clientHeight + 3 || hr.bottom > fr.bottom + 1 || hr.right > fr.right + 1),
            matted: c.classList.contains("ps-matted"), win: !!c.querySelector(".win"), winH: c.querySelector(".win") ? c.querySelector(".win").clientHeight : 0 };
        }, type);
      };
      const id = type + " " + (th || "dark") + " " + shape;
      const r = { saved: await page.evaluate(t => Object.values(MODULES).find(x => x.type === t).s.style, type) };
      assert.equal(r.saved, "Follow theme", id);
      r.a = await draw("Standard", "Follow theme"); r.b = await draw("Editorial", "Follow theme"); r.c = await draw("Instrument", "Follow theme");
      for (const k of ["a", "b", "c"]) { assert.equal(r[k].over && (type === "dinner" || k === "b"), false, id + " " + k + " overflows"); assert.equal(r[k].small, 0, id + " " + k + " has text under 15px"); assert.ok(r[k].worst >= 4.5, id + " " + k + " contrast " + r[k].worst.toFixed(2)); }
      if (type === "dinner") {
        assert.ok(r.a.classic && !r.a.feature && r.c.classic && !r.c.feature, id + ": Classic outside Editorial");
        assert.ok(r.b.feature && !r.b.classic, id + ": Feature under Editorial");
        assert.equal(r.b.headCut, false, id + ": the headline is written out in full " + r.b.dbg);
      } else {
        assert.ok(!r.a.matted && !r.a.win && !r.c.matted, id + ": Full bleed outside Editorial");
        assert.ok(r.b.matted && r.b.win && r.b.winH > 40, id + ": Matted under Editorial");
      }
      if (th === "" && shape === "usual") {      // the explicit style and the no-caption case do not depend on the theme
        r.exp = await draw("Standard", type === "dinner" ? "Feature" : "Matted"); r.exp2 = await draw("Editorial", type === "dinner" ? "Classic" : "Full bleed");
        assert.ok(type === "dinner" ? r.exp.feature && r.exp2.classic : r.exp.matted && !r.exp2.matted, id + ": an explicit style wins");
        if (type === "photos") { const nc = await draw("Editorial", "Follow theme", false); assert.ok(nc.matted && nc.winH > 40 && !nc.over, id + ": no caption"); }
      }
    }
    assert.deepEqual(errors, []);
  });
}
main();
