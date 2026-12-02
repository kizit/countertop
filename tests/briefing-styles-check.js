// The Daily briefing tile's styles in Chromium (tools/tiles/briefing.js):
//   - Follow theme gives Rows under Standard, Edition under Editorial, Glance under Instrument; an explicit style wins
//   - The part switches (weather, events, list) and the typed dinner are respected
//   - Nothing overflows or is cut in small, usual, large, wide and tall boxes, in dark and the five light themes, text is 15px or larger and nothing ends in "…"
//   - The weather and the events stay as long as the box has room for anything; dinner goes first
//   - Text meets 4.5:1 contrast against what is really drawn behind it
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/briefing-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("briefing-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("briefing"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "briefing" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "briefing" });
    await page.clock.setFixedTime(new Date(new Date().setHours(8, 0, 0, 0)));      // a morning, so the day's events are still ahead on any run
    const shapes = [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"], ["tiny", "&w=8&h=5"]];
    const themes = ["", "&theme=builtin-light", "&theme=builtin-newspaper", "&theme=builtin-japandi", "&theme=builtin-nordic", "&theme=builtin-mid-century"];
    const open = async (size, th) => {
      await page.goto(srv.base + "/dash/content?preview=1&solo=briefing" + size + th + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=briefing]:not(.tc)")?.clientWidth), "briefing", 10000);
    };
    // each step sets, waits here, then reads (a timer awaited inside one page.evaluate can stall in a page whose animations are held)
    const lib = `
      const at = (h, m) => { const d = new Date(); d.setHours(0, 0, 0, 0); return new Date(d.getTime() + (h * 60 + (m || 0)) * 60e3).toISOString(); };
      const busy = () => { STATE.events = [["Parent-teacher conference with Ms. Alvarez about the spring reading program", 11], ["Soccer practice", 13], ["Dinner with the Parks", 15], ["Book club", 17]].map(([t, h]) => ({ summary: t, start: at(h), cal: "x" }));
        STATE.rain = "Rain likely from 4 PM"; STATE.notes = { id: "g", list: "Weekend chores for the whole family", source: "local", items: ["Mow the lawn", "Wash the car", "Sort the recycling", "Water the plants"].map((t, i) => ({ id: "i" + i, text: t, done: i === 1 })) }; };
      const mod = () => Object.values(MODULES).find(x => x.type === "briefing");`;
    const draw = async (fam, set, scene) => {
      await page.evaluate(`(() => { ${lib}
        const m = mod(); m.s.style = "Follow theme"; m.s.weather = true; m.s.events = true; m.s.todo = true; m.s.dinner = "Slow-cooked beef and vegetable stew with crusty bread"; Object.assign(m.s, ${JSON.stringify(set || {})});
        ${scene === "busy" ? "busy();" : ""}
        THEMEV.tileStyle = ${JSON.stringify(fam)}; document.documentElement.dataset.family = ${JSON.stringify(fam)}.toLowerCase(); render(m.id); })()`);
      await page.waitForTimeout(350);
      return page.evaluate(() => {
        const m = Object.values(MODULES).find(x => x.type === "briefing"), c = document.querySelector("[data-type=briefing]:not(.tc)"), root = c.querySelector(".m-brief");
        const els = [...c.querySelectorAll(".bf-g,.bf-dt,.bf-l,.bf-v,.bf-d")].filter(e => getComputedStyle(e).display !== "none");
        return { style: styleOf(m), cls: root ? root.className : "", secs: [...c.querySelectorAll("[data-sec]")].map(e => e.dataset.sec),
          small: els.filter(e => parseFloat(getComputedStyle(e).fontSize) < 14.99).length, ellipsis: els.filter(e => getComputedStyle(e).textOverflow === "ellipsis" || /…/.test(e.textContent)).length,
          over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 || !!(root && m.over(root)), text: c.textContent };
      });
    };
    for (const th of themes) for (const [shape, size] of shapes) {
      await open(size, th);
      const id = (th || "dark") + " " + shape, r = {};
      r.a = await draw("Standard", {}, "busy"); r.b = await draw("Editorial", {}, "busy"); r.c = await draw("Instrument", {}, "busy");
      r.q = await draw("Editorial", {}, "demo");
      assert.match(r.a.cls, /bs-rows/, id); assert.match(r.b.cls, /bs-edition/, id); assert.match(r.c.cls, /bs-glance/, id);
      for (const k of ["a", "b", "c", "q"]) {
        assert.equal(r[k].over, false, id + " " + k + " overflows"); assert.equal(r[k].small, 0, id + " " + k + " has text under 15px"); assert.equal(r[k].ellipsis, 0, id + " " + k + " cuts text with an ellipsis");
        if (shape !== "tiny") assert.ok(r[k].secs.includes("weather") && r[k].secs.includes("events"), id + " " + k + " keeps weather and events: " + r[k].secs);
        assert.ok(r[k].secs.length >= 1, id + " " + k + " shows something");
      }
      if (shape === "large" || shape === "usual") assert.ok(r.a.secs.includes("dinner") && r.a.secs.includes("todo"), id + ": a roomy box shows everything: " + r.a.secs);
      if (shape === "small" || shape === "tiny") assert.ok(!r.a.secs.includes("dinner") || r.a.secs.includes("todo"), id + ": dinner is not kept over the list");
      if (th === "" && shape === "usual") {      // the explicit style and the part switches do not depend on the theme: once is enough
        const ex = await draw("Standard", { style: "Glance" }, "busy"); assert.equal(ex.style, "Glance", id + ": explicit style wins"); assert.match(ex.cls, /bs-glance/, id);
        const off = await draw("Editorial", { weather: false, events: false, todo: false, dinner: "" }, "busy"); assert.deepEqual(off.secs, [], id + ": switches respected");
        const nodin = await draw("Editorial", { dinner: "" }, "busy"); assert.ok(!nodin.secs.includes("dinner"), id + ": no dinner without text");
        const nowx = await draw("Editorial", { weather: false }, "busy"); assert.ok(!nowx.secs.includes("weather") && nowx.secs.includes("events"), id + ": weather switch");
      }
    }

    // contrast in the five light themes and dark: each colour is checked against what is really drawn behind it (every translucent layer, texture or gradient),
    // found by drawing the tile with its own colours made invisible and looking at the pixels where the text is
    for (const th of themes) {
      await open("", th);
      for (const fam of ["Standard", "Editorial", "Instrument"]) {
        await draw(fam, {}, "busy");
        const probes = await page.evaluate(() => {
          const parse = s => (s.match(/[\d.]+/g) || [0, 0, 0, 1]).map(Number), c = document.querySelector("[data-type=briefing]:not(.tc)"), P = [], cs = getComputedStyle;
          for (const e of c.querySelectorAll(".bf-g,.bf-dt,.bf-l,.bf-v,.bf-d")) { if (cs(e).display === "none") continue; const r = e.getBoundingClientRect(); P.push({ label: e.className, min: 4.5, fg: parse(cs(e).color), rect: { x: r.x, y: r.y, width: r.width, height: r.height } }); }
          const st = document.createElement("style"); st.id = "hidecolors"; st.textContent = "[data-type=briefing] *{color:transparent!important;text-decoration-color:transparent!important}"; document.head.appendChild(st);
          return P;
        });
        await page.waitForTimeout(100);
        const shot = await page.screenshot();
        const res = await page.evaluate(async ([b64, probes]) => {
          const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
          const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const cx = cv.getContext("2d"); cx.drawImage(img, 0, 0);
          const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
          const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
          document.getElementById("hidecolors").remove();
          return probes.map(p => {
            const x = Math.max(0, Math.floor(p.rect.x)), y = Math.max(0, Math.floor(p.rect.y)), w = Math.max(1, Math.min(img.width - x, Math.ceil(p.rect.width))), h = Math.max(1, Math.min(img.height - y, Math.ceil(p.rect.height)));
            const d = cx.getImageData(x, y, w, h).data; let lo = null, hi = null;
            for (let i = 0; i < d.length; i += 4) { const c = [d[i], d[i + 1], d[i + 2]], l = lum(c); if (!lo || l < lum(lo)) lo = c; if (!hi || l > lum(hi)) hi = c; }
            const a = p.fg[3] == null ? 1 : p.fg[3], over = bg => [0, 1, 2].map(k => p.fg[k] * a + bg[k] * (1 - a));
            return { label: p.label, min: p.min, got: Math.min(ratio(over(lo), lo), ratio(over(hi), hi)), dbg: JSON.stringify({ fg: p.fg, lo, hi }) };
          });
        }, [shot.toString("base64"), probes]);
        assert.ok(res.length > 5, "contrast probes found");
        for (const r of res) assert.ok(r.got >= r.min, (th || "dark") + " " + fam + " " + r.label + " contrast " + r.got.toFixed(2) + " >= " + r.min + " " + r.dbg);
      }
    }
    assert.deepEqual(errors, [], "no script errors");
    console.log("briefing-styles-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
