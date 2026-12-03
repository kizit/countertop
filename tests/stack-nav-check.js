// Stack navigation on the real screen. At rest a box with several tiles shows only its dots along the bottom, which are one touch
// target: a tap shows the next tile (wrapping), a press of about half a second opens the tile selector, a sheet in the middle of the
// screen, and is then not also a tap. Tiles are never used for navigation. Checked here: the strip's size and that nothing else is
// drawn at rest; tap, wrap and the hold line; hold without a tap; no whole-tile gestures; keyboard and the Choose tile button; the
// selector's content, wrapping, centering and focus; the amber waiting-alert dot and announcements, also for an alert already there on
// load; contrast in light and dark themes; portrait; an empty context box; real tile content.
// With SHOTS=<folder> it also writes screenshots of each state. Needs Node, Python 3 and Playwright with Chromium.
// Run with: node tests/stack-nav-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

const LONG = "A very long tile name that will not fit in the small space it gets, honestly";
async function main() {
  await runSuite("stack-nav-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("stack-nav", {
      setup(dir, cfg) {
        const m = cfg.modules, items = m.tiles.settings.items;
        const note = (k, n) => items.push({ id: "n_" + k, type: "note", name: n, settings: { text: [n + " tile"] } });
        for (const [k, n] of [["b", "Rain alert"], ["d", "Dinner note"]]) note(k, n);
        for (const [k, n] of [["s_a", "Weather note"], ["s_b", "Rain alert"], ["w_b", "Rain alert"], ["t_a", "Weather note"], ["t_b", "Rain alert"], ["t_c", "Dinner note"],
          ["m_a", "Weather note"], ["m_b", "Rain alert"], ["m_c", "Dinner note"], ["m_d", "Chores"], ["m_e", "Bins"], ["m_f", "Garden"], ["m_g", "Pets"],
          ["l_a", LONG], ["l_b", "Rain alert"], ["l_c", "Dinner note"], ["g_a", "Weather note"], ["g_b", "Rain alert"], ["g_c", "Dinner note"], ["g_d", "Chores"], ["g_e", "Bins"], ["e_a", "Weather note"], ["e_b", "Rain alert"], ["u_a", "Dinner note"], ["u_b", "Chores"]]) items.push({ id: k, type: "note", name: n, settings: { text: [n + " tile"] } });
        const main = m.pages.settings.items.find(p => p.id === "main");
        main.slots = [
          { id: "usual", mod: "weather", more: ["n_b", "dinner"], mode: "ctx", primary: "weather", every: 45, x: 0, y: 0, w: 16, h: 16 },
          { id: "small", mod: "s_a", more: ["s_b"], mode: "ctx", primary: "s_a", every: 45, x: 16, y: 0, w: 8, h: 8 },
          { id: "wide", mod: "week", more: ["w_b", "radar", "hours"], mode: "ctx", primary: "week", every: 45, x: 24, y: 0, w: 24, h: 8 },
          { id: "tall", mod: "t_a", more: ["t_b", "t_c"], mode: "ctx", primary: "t_a", every: 45, x: 16, y: 8, w: 8, h: 24 },
          { id: "many", mod: "m_a", more: ["m_b", "m_c", "m_d", "m_e", "m_f", "m_g"], mode: "ctx", primary: "m_a", every: 45, x: 24, y: 8, w: 24, h: 8 },
          { id: "long", mod: "l_a", more: ["l_b", "l_c"], mode: "ctx", primary: "l_a", every: 45, x: 24, y: 16, w: 16, h: 8 },
          { id: "low", mod: "g_a", more: ["g_b", "g_c", "g_d", "g_e"], mode: "ctx", primary: "g_a", every: 45, x: 8, y: 24, w: 8, h: 8 },
          { id: "empty", mod: "e_a", more: ["e_b"], mode: "ctx", primary: null, every: 45, x: 0, y: 16, w: 8, h: 8 },
          { id: "turns", mod: "u_a", more: ["u_b"], every: 5, x: 40, y: 16, w: 8, h: 8 },
        ];
      },
    });
    onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data);
    onCleanup(() => srv.stop());
    const errors = [];
    const mk = async (viewport, qs = "", label = "nav") => {
      const ctx = await openContext({ base: srv.base, viewport, useFixtures: true, label });
      await ctx.addInitScript(() => { const n = Date.now.bind(Date); window.__skew = 0; Date.now = () => n() + window.__skew; window.__sig = {}; });
      const page = await ctx.newPage();
      watchErrors(page, errors, { prefix: "dash" });
      await page.goto(srv.base + "/dash/content?still=1" + qs);
      await until(() => page.evaluate(() => document.querySelectorAll(".slot.stack").length >= 9), "stacked boxes");
      // alerts for the tests: n_b of any box is urgent when window.__sig.b is set (with its reason)
      await page.evaluate(() => { tileSignal = id => MODULES[id] && MODULES[id].name === "Rain alert" && window.__sig.b ? { urgent: true, reason: window.__reason || "Rain in 10 minutes" } : {}; stackTick(); });
      return page;
    };
    const page = await mk({ width: 1280, height: 800 });
    const tick = ms => page.evaluate(ms => { window.__skew += ms; stackTick(); }, ms);
    const box = id => page.locator('.slot[data-slot="' + id + '"]');
    const info = id => page.evaluate(id => {
      const d = document.querySelector('.slot[data-slot="' + id + '"]'), st = d.querySelector(".stkstrip"), r = st.getBoundingClientRect(), dr = d.getBoundingClientRect();
      return { cur: d._cur, w: Math.round(dr.width), sw: Math.round(r.width), sh: Math.round(r.height), label: st.getAttribute("aria-label"), sr: d.querySelector(".stk-sr").textContent,
        dots: [...d.querySelectorAll(".stkdots i")].map(i => (i.classList.contains("on") ? "on" : "") + (i.classList.contains("alert") ? "alert" : "")), hold: parseFloat(d.querySelector(".stkhold").style.width) || 0 };
    }, id);
    const sheet = () => page.evaluate(() => { const el = document.getElementById("stksheet"); if (!el || el.hidden) return null; const p = el.querySelector(".stkpanel").getBoundingClientRect();
      return { cx: Math.round(p.left + p.width / 2), cy: Math.round(p.top + p.height / 2), w: Math.round(p.width), inside: p.left >= 0 && p.right <= innerWidth && p.top >= 0 && p.bottom <= innerHeight,
        rows: [...el.querySelectorAll(".stkopt")].map(b => b.innerText.replace(/\n/g, " | ")), head: (el.querySelector(".stkmt") || {}).textContent || "", auto: !!el.querySelector(".stkmenu-auto"), vw: innerWidth, vh: innerHeight, focus: document.activeElement.className }; });
    const hold = async (loc, ms = 650) => { const r = await loc.boundingBox(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); };
    await tick(0);

    // 1. one strip per box, at least 132 x 44 (or the box's width), and nothing else of navigation drawn at rest
    for (const id of ["usual", "small", "wide", "tall", "many", "long", "empty", "low"]) {
      const i = await info(id); assert.ok(i.sw >= Math.min(132, i.w - 2) && i.sh >= 44, id + " strip " + i.sw + "x" + i.sh);
    }
    assert.equal(await page.locator(".slot .stkpill, .slot .stkmore, .slot .stknav, .slot .stklist, .slot .stkname-b").count(), 0, "no pills, buttons or menus inside boxes");
    assert.equal(await page.locator(".slot.single .stkstrip").count(), 0);
    // the position dots sit at the top right by default, and along the bottom edge when the setting says Bottom
    const pos = () => page.evaluate(() => { const d = document.querySelector('.slot[data-slot="usual"]'), r = d.querySelector(".stkstrip").getBoundingClientRect(), b = d.getBoundingClientRect(); return { top: r.top - b.top < 4, right: b.right - r.right < 4, bottom: b.bottom - r.bottom < 4 }; });
    let dp = await pos(); assert.ok(dp.top && dp.right && !dp.bottom, "dots default to the top right " + JSON.stringify(dp));
    await page.evaluate(() => { document.documentElement.dataset.stackdots = "bottom"; }); dp = await pos(); assert.ok(dp.bottom && !dp.top, "Bottom puts the dots along the bottom edge " + JSON.stringify(dp));
    await page.evaluate(() => { document.documentElement.dataset.stackdots = "top"; });
    assert.deepEqual((await info("usual")).dots, ["on", "", ""]);
    const cw = await page.evaluate(() => getComputedStyle(document.querySelector('.slot[data-slot="usual"] .stkchoose')).width); assert.equal(cw, "1px", "the Choose tile button is not drawn until the strip has focus " + cw);
    console.log("✓ the dots are one 132 x 44 px target and nothing else shows at rest");

    // 2. a tap shows the next tile and wraps; a held pick shows as a line that runs out; Auto in the selector lets go
    const strip = id => box(id).locator(".stkstrip");
    await strip("usual").click(); assert.equal((await info("usual")).cur, "n_b");
    await strip("usual").click(); assert.equal((await info("usual")).cur, "dinner");
    await strip("usual").click(); assert.equal((await info("usual")).cur, "weather", "wraps around");
    let i = await info("usual"); assert.ok(i.hold > 80, "the hold line starts nearly full: " + i.hold);
    await tick(30000); const h2 = (await info("usual")).hold; assert.ok(h2 < i.hold - 30 && h2 > 0, "and runs out: " + h2);
    await tick(31000); assert.equal((await info("usual")).hold, 0, "it is gone when the hold ends");
    console.log("✓ tap cycles with wrap; the hold line runs out");

    // 3. a press of about half a second opens the selector and is not also a tap
    const before = (await info("usual")).cur;
    await hold(strip("usual"), 300); assert.equal(await sheet(), null, "300 ms is a tap, not a hold"); assert.notEqual((await info("usual")).cur, before, "the short press tapped");
    await tick(61000);
    const b2 = (await info("usual")).cur;
    await hold(strip("usual"), 650);
    let sh = await sheet(); assert.ok(sh, "a 650 ms press opens the selector"); assert.equal((await info("usual")).cur, b2, "and releasing it does not also change tile");
    assert.ok(Math.abs(sh.cx - sh.vw / 2) <= 2 && Math.abs(sh.cy - sh.vh / 2) <= 2 && sh.inside, "centered on the screen: " + JSON.stringify(sh));
    assert.equal(sh.rows.length, 3);
    await page.keyboard.press("Escape"); assert.equal(await sheet(), null);
    assert.equal(await page.evaluate(() => document.activeElement.className), "stkstrip", "focus goes back to the dots");
    // sliding off the strip cancels both
    const r0 = await strip("usual").boundingBox(); await page.mouse.move(r0.x + 60, r0.y + 20); await page.mouse.down(); await page.mouse.move(r0.x + 60, r0.y - 120, { steps: 4 }); await page.waitForTimeout(650); await page.mouse.up();
    assert.equal(await sheet(), null); assert.equal((await info("usual")).cur, b2);
    console.log("✓ a long press opens the selector once and is not also a tap");

    // 4. no whole-tile navigation gestures: a swipe across the tile does nothing to the stack, and the tile keeps its own touches
    const tr = await box("usual").boundingBox();
    await page.mouse.move(tr.x + 250, tr.y + 120); await page.mouse.down(); await page.mouse.move(tr.x + 90, tr.y + 122, { steps: 6 }); await page.mouse.up();
    assert.equal((await info("usual")).cur, b2, "the swipe left the stack alone (it is the page gesture)"); assert.equal(await sheet(), null);
    await page.evaluate(() => dashGoPage("main")); await page.waitForTimeout(800);
    const touched = await page.evaluate(() => { const d = document.querySelector('.slot[data-slot="usual"]'), t = d.querySelector("[data-mod]:not(.stk-off)"); let n = 0; t.addEventListener("click", () => n++); t.click(); return n; });
    assert.equal(touched, 1, "a click on the tile reaches the tile");
    console.log("✓ a swipe across a tile does nothing; tiles keep their own touches");

    // 5. keyboard: Enter/Space next, arrows previous/next, Shift+Enter and the Choose tile button open the selector
    await tick(61000);
    await strip("usual").focus();
    await page.keyboard.press("Enter"); assert.equal((await info("usual")).cur, "n_b");
    await page.keyboard.press("Space"); assert.equal((await info("usual")).cur, "dinner");
    await page.keyboard.press("ArrowLeft"); assert.equal((await info("usual")).cur, "n_b");
    await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); assert.equal((await info("usual")).cur, "weather", "wraps");
    await page.keyboard.press("Shift+Enter"); assert.ok(await sheet(), "Shift+Enter opens the selector"); await page.keyboard.press("Escape");
    await page.keyboard.press("ContextMenu"); assert.ok(await sheet(), "the Menu key opens it too"); await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.className), "stkchoose", "the next tab stop is the Choose tile button");
    assert.ok((await page.evaluate(() => document.activeElement.getBoundingClientRect().width)) > 40, "which shows itself while it has focus");
    await page.keyboard.press("Enter"); assert.ok(await sheet(), "and opens the selector without a long press");
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => document.activeElement.className), "stkstrip");
    await page.evaluate(() => document.activeElement.blur());
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.slot[data-slot="usual"] .stkchoose')).width), "1px", "and is gone again without focus");
    console.log("✓ keyboard: next, arrows, and two ways to open the selector");

    // 6. the selector says what each tile is and wraps; a pick holds and closes it; Auto sits at the top during a hold
    await tick(61000);
    await page.evaluate(() => { window.__reason = "Heavy rain is expected over your street within the next ten minutes, so bring the washing in"; window.__sig.b = true; stackTick(); });
    await strip("long").click();
    await hold(strip("long"));
    sh = await sheet(); assert.ok(sh);
    assert.match(sh.rows[0], /A very long tile name/); assert.match(sh.rows[0], /Resting tile/); assert.match(sh.rows[1], /Alert waiting: Heavy rain is expected/); assert.match(sh.rows[2], /Dinner note/);
    assert.match(sh.head, /^Auto in 1:00$/); assert.equal(sh.auto, true);
    const wrap = await page.evaluate(() => [...document.querySelectorAll("#stksheet .stkopt")].map(b => ({ fits: b.scrollWidth <= b.clientWidth + 1, h: Math.round(b.getBoundingClientRect().height) })));
    assert.ok(wrap.every(w => w.fits), "nothing is cut"); assert.ok(wrap[0].h > 50 && wrap[1].h > 60, "long names and reasons wrap: " + JSON.stringify(wrap));
    await page.locator('#stksheet .stkopt[data-id="l_c"]').click();
    assert.equal(await sheet(), null); assert.equal((await info("long")).cur, "l_c"); assert.equal(await page.evaluate(() => document.activeElement.className), "stkstrip");
    // an alert waits behind the pick: its dot is amber, and it is applied when the hold ends if still true
    i = await info("long"); assert.deepEqual(i.dots, ["", "alert", "on"]);
    const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim());
    assert.ok(await page.evaluate(() => getComputedStyle(document.querySelector('.slot[data-slot="long"] .stkdots i.alert')).backgroundColor !== getComputedStyle(document.querySelector('.slot[data-slot="long"] .stkdots i:not(.alert):not(.on)')).backgroundColor), "the waiting dot is coloured, accent " + accent);
    assert.match(i.label, /Alert waiting/); assert.match(i.sr, /Rain alert: Alert waiting/);
    await tick(61000); i = await info("long"); assert.equal(i.cur, "l_b", "applied after the hold"); assert.match(i.sr, /Rain alert: Heavy rain/);
    await hold(strip("long")); await page.locator("#stksheet .stkopt").first().evaluate(() => {});
    assert.match((await sheet()).rows[1], /Showing now · Heavy rain/); await page.keyboard.press("Escape");
    await page.evaluate(() => { window.__reason = ""; window.__sig.b = false; stackTick(); }); await tick(60000);
    // Auto in the selector lets go of a pick
    await strip("long").click(); await hold(strip("long")); await page.locator("#stksheet .stkmenu-auto").click();
    assert.equal(await sheet(), null); assert.equal((await info("long")).hold, 0); await tick(45000);
    console.log("✓ the selector wraps its text, marks showing, resting, waiting and quiet tiles, and Auto is inside it");

    // 7. a takeover adds no chrome (the tile shows its own reason); an alert already active on load is announced
    await tick(120000);
    await page.evaluate(() => { window.__sig.b = true; stackTick(); });
    i = await info("usual"); assert.equal(i.cur, "n_b"); assert.match(i.sr, /Rain alert: Rain in 10 minutes/);
    assert.equal(await page.locator('.slot[data-slot="usual"]').evaluate(d => d.querySelectorAll(".stkpill, .stkmore, .stknav").length), 0);
    await page.evaluate(() => { window.__sig.b = false; stackTick(); }); await tick(60000);
    await page.evaluate(() => { window.__sig.b = true; const d = document.querySelector('.slot[data-slot="small"]'); d._said = undefined; d._cur = undefined; d._stk = {}; d.querySelector(".stk-sr").textContent = ""; stackTick(); });
    i = await info("small"); assert.equal(i.cur, "s_b"); assert.match(i.sr, /Rain alert: Rain in 10 minutes/, "an alert already there on load is explained");
    await page.evaluate(() => { window.__sig.b = false; stackTick(); }); await tick(60000);
    console.log("✓ a takeover adds no chrome; an alert already active on load is announced");

    // 8. contrast of the selector in light and dark themes
    const lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const rgb = x => (x.match(/[\d.]+/g) || []).map(Number);
    for (const theme of ["builtin-dark", "builtin-light", "builtin-minimal", "builtin-newspaper", "builtin-glass", "builtin-retro-digital"]) {
      const p2 = await mk({ width: 1280, height: 800 }, "&theme=" + theme, "c-" + theme);
      await p2.evaluate(() => stackSheet(document.querySelector('.slot[data-slot="usual"]'), true));
      const c = await p2.evaluate(() => { const e = document.querySelector("#stksheet .stkpanel"), cs = getComputedStyle(e); return [cs.color, cs.backgroundColor]; });
      const fg = rgb(c[0]), bg = rgb(c[1]);
      for (const under of [[0, 0, 0], [255, 255, 255]]) { const a = bg[3] === undefined ? 1 : bg[3], mix = [0, 1, 2].map(k => bg[k] * a + under[k] * (1 - a)), l1 = lum(fg), l2 = lum(mix), ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); assert.ok(ratio >= 7, theme + " selector contrast " + ratio.toFixed(1)); }
    }
    console.log("✓ the selector keeps 7:1 contrast in light and dark themes");

    // 9. an empty context box stays reachable here and in portrait; the selector is centered in portrait too
    assert.deepEqual((await info("empty")).dots, ["", ""]); assert.equal((await info("empty")).cur, null);
    const port = await mk({ width: 1080, height: 1920 }, "", "portrait");
    const pr = await port.evaluate(() => [...document.querySelectorAll(".slot.stack")].map(d => { const r = d.querySelector(".stkstrip").getBoundingClientRect(); return [d.dataset.slot, r.width >= Math.min(132, d.clientWidth) - 2 && r.height >= 44]; }));
    for (const [id, ok] of pr) assert.ok(ok, id + " keeps a full-size strip in portrait");
    await port.locator('.slot[data-slot="empty"] .stkstrip').click(); assert.equal(await port.evaluate(() => document.querySelector('.slot[data-slot="empty"]')._cur), "e_a", "a tap reaches a tile of the empty box");
    await port.evaluate(() => stackSheet(document.querySelector('.slot[data-slot="empty"]'), true));
    const ps = await port.evaluate(() => { const p = document.querySelector("#stksheet .stkpanel").getBoundingClientRect(); return [Math.round(p.left + p.width / 2), Math.round(p.top + p.height / 2), innerWidth, innerHeight, p.width <= innerWidth - 30]; });
    assert.ok(Math.abs(ps[0] - ps[2] / 2) <= 2 && Math.abs(ps[1] - ps[3] / 2) <= 2 && ps[4], "centered in portrait " + ps);
    console.log("✓ an empty context box stays reachable, also in portrait");

    // 10. a box that takes turns uses the same strip
    const t0 = (await info("turns")).cur; await strip("turns").click(); assert.notEqual((await info("turns")).cur, t0, "a tap shows the other tile"); await tick(8000);
    console.log("✓ a box that takes turns uses the same strip");
    assert.deepEqual(errors, [], "no page errors");

    if (process.env.SHOTS) {
      const out = process.env.SHOTS; fs.mkdirSync(out, { recursive: true });
      const picks = { usual: "dinner", small: "s_a", wide: "radar", tall: "t_c", many: "m_c", long: "l_c" };
      const states = async (name, viewport, qs) => {
        const pg = await mk(viewport, qs, name), tk = ms => pg.evaluate(ms => { window.__skew += ms; stackTick(); }, ms), shot = async st => { await pg.waitForTimeout(700); await pg.screenshot({ path: out + "/" + name + "-" + st + ".png" }); };
        await pg.evaluate(() => { window.__reason = "Heavy rain is expected over your street within the next ten minutes, so bring the washing in"; });
        await tk(0); await shot("1-resting");
        await pg.evaluate(picks => { for (const id in picks){ const d = document.querySelector('.slot[data-slot="' + id + '"]'); if (d) stackHold(d, picks[id]); } }, picks); await tk(20000); await shot("2-manual-hold-line");
        await pg.evaluate(() => { window.__sig.b = true; stackTick(); }); await shot("3-alert-waiting");
        await pg.evaluate(() => { stackSheet(document.querySelector('.slot[data-slot="usual"]'), true); }); await shot("5-selector");
        await pg.keyboard.press("Escape");
        await pg.evaluate(() => { for (const d of document.querySelectorAll(".slot.stack")) stackAuto(d); stackTick(); }); await shot("4-automatic-takeover");
        await pg.evaluate(() => stackSheet(document.querySelector('.slot[data-slot="long"]'), true)); await shot("6-selector-wrapped");
      };
      await states("echo-1280x800-dark", { width: 1280, height: 800 }, "");
      await states("echo-1280x800-light", { width: 1280, height: 800 }, "&theme=builtin-light");
      await states("echo-1280x800-photo", { width: 1280, height: 800 }, "&theme=builtin-photo-frame");
      await states("pc-1920x1080-dark", { width: 1920, height: 1080 }, "");
      await states("portrait-1080x1920-dark", { width: 1080, height: 1920 }, "");
    }
    console.log("stack-nav-check passed");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
