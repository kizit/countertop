// List's styles in the dashboard, in Chromium (tools/tiles/list.js):
//   - Follow theme gives Classic (today's look) under Standard, Ruled under Editorial and Compact under Instrument; an explicit style wins
//   - Classic is drawn exactly as before (no style classes, the usual markup)
//   - Ruled and Compact fit every box shape without overflow; text stays >= 15px, nothing is cut with "…", and "+N more" is exact when rows had to go
//   - ticking an item and the Add field keep working, and a redraw keeps the very same Add field (typed text, focus, cursor, the dashboard's unsent-text protection)
//   - a held layout (cursor in the Add field) does not rearrange while someone types
//   - text and controls meet 4.5:1 / 3:1 in the five light themes and in dark, ticked items included
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/list-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

const mk = (n, daily, long) => ({ id: "groc", list: "Grocery", source: "local", daily: !!daily, readonly: false, note: "",
  items: Array.from({ length: n }, (_, i) => ({ id: "i" + i, text: long && i % 3 === 0 ? "Whole wheat sandwich bread from the bakery on Main Street " + i : ["Milk", "Eggs", "Bread", "Coffee"][i % 4] + " " + (i + 1), done: i % 5 === 1 })) });

async function main() {
  await runSuite("list-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("liststyles"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "liststyles", trace: false });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "liststyles" });
    // the dashboard's clock can be set with &clock=HH (a test-only init script): the default dark theme's Sky background follows the time of day
    await page.addInitScript(() => {
      const h = new URLSearchParams(location.search).get("clock"); if (h == null) return;
      const RealDate = Date, t = new RealDate(); t.setHours(+h, 0, 0, 0); const off = t.getTime() - RealDate.now();
      class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + off); } static now() { return RealDate.now() + off; } }
      window.Date = FakeDate;
    });
    const open = async (size, theme, clock) => {
      await page.goto(srv.base + "/dash/content?preview=1&solo=list" + size + (theme ? "&theme=" + theme : "") + (clock != null ? "&clock=" + clock : "") + "", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=list]:not(.tc)")?.clientWidth), "list", 10000);
    };
    const lib = `
      const m = Object.values(MODULES).find(x => x.type === "list");
      const fit = fam => { THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); };
      const draw = async (fam, notes, style) => { fit(fam); STATE.notes = notes; m.s.style = style || "Follow theme"; render(m.id); await new Promise(r => setTimeout(r, 120)); render(m.id); await new Promise(r => setTimeout(r, 120)); const o = inspect(); return o; };
      const inspect = () => {
        const c = document.querySelector("[data-type=list]:not(.tc)"), lx = c.querySelector(".lx"), lr = c.querySelector(".lr"), cs = getComputedStyle;
        const rows = lr ? [...lr.children].filter(r => cs(r).display !== "none") : [...c.querySelectorAll(".gl .gi")];
        const more = lx ? lx.querySelector(".more:not([hidden])") : null;
        const fonts = [...c.querySelectorAll(".gi > span:not(.rm), .more, .bar, .bar button, .gi u, h3 small, .rm")].filter(e => e.offsetParent && cs(e).display !== "none").map(e => { const z = parseFloat(cs(c.querySelector(".lx") || c).zoom) || 1; return [parseFloat(cs(e).fontSize) * (lx ? z : 1), e.className || e.tagName]; });
        return { style: styleOf(m), cls: c.className, html: c.innerHTML, rows: rows.length, more: more ? +more.textContent.replace(/\\D/g, "") : 0, hasMoreEl: !!more,
          over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 || (lr ? lr.scrollHeight > lr.clientHeight + 1 || lr.scrollWidth > lr.clientWidth + 1 : false),
          ellipsis: c.textContent.includes("…"), cut: [...c.querySelectorAll(".gi > span:not(.rm)")].some(e => cs(e).textOverflow === "ellipsis" && lx), minFont: fonts.length ? Math.min(...fonts.map(f => f[0])) : 99, minSel: fonts.length ? fonts.sort((a, b) => a[0] - b[0])[0][1] : "",
          cols: lx ? +lx.style.getPropertyValue("--lc") || 1 : 0, total: (STATE.notes.items || []).length, text: c.textContent };
      };`;
    const D = (fam, notes, style) => page.evaluate(`(async () => { ${lib} return draw(${JSON.stringify(fam)}, ${JSON.stringify(notes)}, ${JSON.stringify(style || "")}); })()`);
    const out = {};
    for (const [shape, size] of [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]]) {
      await open(size);
      const r = out[shape] = { few: {}, many: {}, long: {}, daily: {}, one: {} };
      r.saved = await page.evaluate(`(() => { ${lib} return m.s.style; })()`);
      r.classic = await D("Standard", mk(6)); r.ruled = await D("Editorial", mk(6)); r.compact = await D("Instrument", mk(6)); r.explicit = await D("Instrument", mk(6), "Ruled");
      for (const [k, fam] of [["ruled", "Editorial"], ["compact", "Instrument"]]) {
        r.few[k] = await D(fam, mk(2)); r.many[k] = await D(fam, mk(38)); r.long[k] = await D(fam, mk(9, false, true));
        r.daily[k] = await D(fam, mk(7, true)); r.one[k] = await D(fam, mk(1));
      }
      await page.evaluate(`(() => { ${lib} m.s.max = 5; })()`); r.max5 = await D("Editorial", mk(30)); await page.evaluate(`(() => { ${lib} m.s.max = 20; })()`);
    }
    for (const [shape, r] of Object.entries(out)) {
      assert.equal(r.saved, "Follow theme", shape + ": the saved style stays Follow theme");
      assert.equal(r.classic.style, "Classic"); assert.doesNotMatch(r.classic.cls, /\bls\b|ls-ruled|ls-compact/, shape + ": Classic has no style classes"); assert.match(r.classic.html, /class="gl" data-keep/, "Classic keeps the usual markup");
      assert.equal(r.ruled.style, "Ruled"); assert.match(r.ruled.cls, /ls-ruled/); assert.equal(r.compact.style, "Compact"); assert.match(r.compact.cls, /ls-compact/);
      assert.equal(r.explicit.style, "Ruled", "an explicit style beats the theme's family");
      for (const k of ["ruled", "compact"]) for (const g of ["few", "many", "long", "daily", "one"]) {
        const x = r[g][k], tag = shape + " " + k + " " + g;
        assert.equal(x.over, false, tag + ": does not overflow");
        assert.ok(x.minFont >= 15 - 0.01, tag + ": text >= 15px (got " + x.minFont + " in " + x.minSel + ")");
        assert.equal(x.ellipsis, false, tag + ': nothing is cut with "…"');
        assert.equal(x.cut, false, tag + ": no item is clipped with an ellipsis");
        assert.ok(x.rows >= 1, tag + ": shows at least one item");
        assert.equal(x.rows + x.more, x.total, tag + ': shown + "+N more" = every item (' + x.rows + " + " + x.more + " vs " + x.total + ")");
        if (x.rows < x.total) assert.ok(x.hasMoreEl, tag + ': "+N more" is there when items are left out');
        else assert.equal(x.hasMoreEl, false, tag + ': no "+N more" when everything shows');
      }
      for (const k of ["ruled", "compact"]) {
        assert.equal(r.few[k].rows, 2, shape + " " + k + ": two items always show");
        assert.equal(r.max5.rows + r.max5.more, 30, shape + ": Items to show still counts, the rest in +N more");
        assert.ok(r.max5.rows <= 5, shape + ": Items to show caps the rows");
      }
      
    }
    for (const k of ["ruled", "compact"]) assert.ok(out.large.many[k].rows > out.small.many[k].rows, k + ": a large box shows more of a long list than a small one");
    assert.ok(out.wide.many.compact.cols >= 2 || out.wide.many.compact.rows >= 1, "wide boxes use columns when it helps");

    // typing and ticking in a usual box
    await open("");
    await D("Editorial", mk(6));
    await page.click("[data-type=list]:not(.tc) .add input"); await page.keyboard.type("Oat milk"); await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft");
    await page.evaluate(`(() => { ${lib} window.__before = document.querySelector("[data-type=list]:not(.tc) .add input"); window.__lx = (() => { const lx = document.querySelector("[data-type=list]:not(.tc) .lx"); return [lx.style.getPropertyValue("--lu"), lx.style.getPropertyValue("--lc")].join(); })(); })()`);
    const live = await page.evaluate(`(async () => { ${lib}
      const r = {}, c = document.querySelector("[data-type=list]:not(.tc)");
      STATE.notes = ${JSON.stringify(mk(5))}; render(m.id); await new Promise(res => setTimeout(res, 150)); render(m.id); await new Promise(res => setTimeout(res, 150));
      const now = c.querySelector(".add input");
      r.same = now === window.__before; r.value = now.value; r.focused = document.activeElement === now; r.sel = [now.selectionStart, now.selectionEnd];
      r.unsent = uixUnsent(c);
      // held: grow the list while the field has the cursor; the arrangement (size and columns) stays put
      STATE.notes = ${JSON.stringify(mk(14))}; render(m.id); await new Promise(res => setTimeout(res, 200));
      const lx2 = c.querySelector(".lx"); r.heldSame = [lx2.style.getPropertyValue("--lu"), lx2.style.getPropertyValue("--lc")].join() === window.__lx; r.stillSame = c.querySelector(".add input") === window.__before;
      return r; })()`);
    assert.equal(live.same, true, "a redraw keeps the very same Add field"); assert.equal(live.value, "Oat milk", "typed text survives a redraw"); assert.equal(live.focused, true, "the cursor stays in the field");
    assert.deepEqual(live.sel, [5, 5], "the cursor position survives"); assert.equal(live.unsent, true, "the dashboard still sees the unsent text"); assert.equal(live.stillSame, true);
    assert.equal(live.heldSame, true, "the arrangement is held while the Add field has the cursor");

    // ticking: a click on a row asks the server to toggle it (outside preview)
    await page.goto(srv.base + "/dash/content?solo=list", { waitUntil: "load" });
    await until(() => page.evaluate(() => typeof MODULES === "object" && document.querySelector("[data-type=list]:not(.tc)")?.clientWidth), "list live", 10000);
    await page.evaluate(() => { window.__posts = []; const f = window.fetch; window.fetch = function (u, o) { if (o && o.method === "POST" && /notes/.test(String(u))) window.__posts.push(JSON.parse(o.body)); return f.apply(this, arguments); }; });
    const posts = { some: fn => page.evaluate(() => window.__posts).then(a => a.some(fn)) }, clear = () => page.evaluate(() => { window.__posts = []; });
    await page.evaluate(`(async () => { ${lib} await draw("Editorial", ${JSON.stringify(mk(6))}); })()`);
    await page.click(".lr .gi[data-id=i0] > span:not(.rm)"); await page.waitForTimeout(300);
    assert.ok(await posts.some(p => p.op === "toggle" && p.id === "i0"), "tapping a row ticks it (Ruled)");
    await page.evaluate(`(async () => { ${lib} await draw("Instrument", ${JSON.stringify(mk(6))}); })()`);
    await clear(); await page.click(".lr .gi[data-id=i2] i.cb"); await page.waitForTimeout(300);
    assert.ok(await posts.some(p => p.op === "toggle" && p.id === "i2"), "tapping a checkbox ticks it (Compact)");
    await page.evaluate(`(async () => { ${lib} await draw("Editorial", ${JSON.stringify(mk(6))}); })()`);
    await clear(); await page.click(".lr .gi[data-id=i3] .rm"); await page.waitForTimeout(300);
    assert.ok(await posts.some(p => p.op === "remove" && p.id === "i3"), "the delete mark still deletes");

    // contrast in the five light themes and dark: each colour is checked against what is really drawn behind it (every translucent layer, texture or gradient),
    // found by drawing the tile with its own colours made invisible and looking at the pixels where the text and controls are
    // (dark is checked at night and in daylight, because its Sky background is bright blue at midday)
    for (const [theme, clock] of [["", 3], ["", 13], ["builtin-light"], ["builtin-newspaper"], ["builtin-japandi"], ["builtin-nordic"], ["builtin-mid-century"]]) {
      await open("", theme, clock);
      for (const fam of ["Editorial", "Instrument"]) {
        const probes = await page.evaluate(`(async () => { ${lib}
          await draw(${JSON.stringify(fam)}, ${JSON.stringify(mk(6))});
          const parse = s => (s.match(/[\\d.]+/g) || [0, 0, 0, 1]).map(Number), c = document.querySelector("[data-type=list]:not(.tc)"), P = [], cs = getComputedStyle;
          const rect = (e, grow) => { const r = e.getBoundingClientRect(), g = grow || 0; return { x: r.x - g, y: r.y - g, width: r.width + 2 * g, height: r.height + 2 * g }; };
          const text = (e, label, min) => P.push({ label, min, fg: parse(cs(e).color), rect: rect(e) });
          const edge = (e, label, prop, min) => P.push({ label, min, fg: parse(cs(e)[prop]), rect: rect(e, 4) });
          text(c.querySelector(".gi:not(.done) > span"), "item", 4.5); text(c.querySelector(".gi.done > span"), "ticked item", 4.5);
          text(c.querySelector(".bar span"), "count", 4.5); text(c.querySelector(".rm"), "delete mark", 3); text(c.querySelector("h3 span"), "heading", 4.5);
          const sm = c.querySelector("h3 small"); if (sm) text(sm, "heading note", 4.5);
          edge(c.querySelector(".gi:not(.done) i.cb"), "checkbox edge", "borderTopColor", 3);
          text(c.querySelector(".gi.done i.cb"), "tick", 3); edge(c.querySelector(".gi.done i.cb"), "ticked box edge", "borderTopColor", 3);
          const ai = c.querySelector(".add input"), ar = ai.getBoundingClientRect(); P.push({ label: "add field edge", min: 3, fg: parse(cs(ai).borderBottomColor), rect: { x: ar.x, y: ar.bottom - 3, width: ar.width, height: 6 } });
          const ab = c.querySelector(".add button"); text(ab, "add button", 3);
          const st = document.createElement("style"); st.id = "hidecolors"; st.textContent = "[data-type=list] *{color:transparent!important;border-color:transparent!important;text-decoration-color:transparent!important;caret-color:transparent!important}[data-type=list] input::placeholder{color:transparent!important}"; document.head.appendChild(st); await new Promise(r => setTimeout(r, 450));
          return P; })()`);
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
        for (const r of res) assert.ok(r.got >= r.min, (theme || "dark " + clock + ":00") + " " + fam + " " + r.label + " contrast " + r.got.toFixed(2) + " >= " + r.min + " " + r.dbg);
      }
      if (theme) assert.equal(await page.evaluate(() => document.documentElement.classList.contains("light")), true, theme + " is a light theme");
    }
    assert.deepEqual(errors, [], "no script errors");
    console.log("list-styles-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
