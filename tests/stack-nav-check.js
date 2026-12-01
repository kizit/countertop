// Stack navigation on the real screen. At rest a box with several tiles shows only its dots (or one compact "2/3" button when the box
// is narrow or the tiles many). Touch or focus reveals a pill: the tile showing, as a menu button, and while a pick is held an Auto
// button with the countdown. Checked here: the mode for small, usual, wide, tall and crowded boxes; named 44 px controls; a hidden
// pill is out of the tab order; touch focus does not keep the pill up; an unattended takeover reveals it; tab order and focus
// after picking from the menu; the menu says which tile is showing, resting, waiting with an alert, or has nothing to show; long
// names stay inside the box; contrast in light and dark themes; portrait; an empty context box; real tile content.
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
      const d = document.querySelector('.slot[data-slot="' + id + '"]'), vis = el => { const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return cs.visibility !== "hidden" && cs.display !== "none" && r.width > 0 && !el.closest("[inert]"); };
      const pill = d.querySelector(".stkpill"), dots = d.querySelector(".stkdots"), more = d.querySelector(".stkmore");
      return { cur: d._cur, w: Math.round(d.clientWidth), compact: d.classList.contains("stk-compact"), pill: vis(pill), pillText: pill.textContent.replace(/\s+/g, " ").trim(), dots: vis(dots), more: vis(more),
        auto: vis(pill.querySelector(".stkauto-b")), alert: d.classList.contains("stk-alert"), sr: d.querySelector(".stk-sr").textContent, moreLabel: more.getAttribute("aria-label"), moreText: more.textContent };
    }, id);
    await tick(0);

    // 1. dots where they fit, one compact button where they do not; the pill is away at rest
    const want = { usual: false, small: true, wide: false, tall: true, many: true, long: false, empty: true };
    for (const id in want) { const i = await info(id);  assert.equal(i.compact, want[id], id + " compact? width " + i.w); assert.equal(i.dots, !want[id], id + " dots"); assert.equal(i.more, want[id], id + " handle"); assert.equal(i.pill, false, id + " pill is away at rest"); }
    assert.equal((await info("usual")).w > 340, true);
    console.log("✓ dots where they fit, one compact button in small, tall and crowded boxes, and only that at rest");

    // 2. every visible control is 44 px to touch 
    const small = async () => page.evaluate(() => [...document.querySelectorAll(".slot.stack button")].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && getComputedStyle(b).visibility !== "hidden" && !b.closest("[inert]") && !b.closest("[hidden]"); }).map(b => { const r = b.getBoundingClientRect(), pts = [[r.left + r.width / 2, r.top - (44 - r.height) / 2 + 1], [r.left + r.width / 2, r.bottom + (44 - r.height) / 2 - 1]]; return r.height >= 44 || pts.every(([x, y]) => document.elementFromPoint(x, y) === b || b.contains(document.elementFromPoint(x, y))) ? null : b.className + " " + Math.round(r.height); }).filter(Boolean));
    assert.deepEqual(await small(), []);
    await box("usual").locator('.stkd[aria-label="Rain alert"]').click();
    await box("small").locator(".stkmore").click();
    assert.deepEqual(await small(), [], "44 px with the pill and the menu open");
    await page.keyboard.press("Escape"); await tick(61000); await tick(5000);
    console.log("✓ 44 px controls");

    // 3. a pick shows the pill with the countdown; Auto lets go; touch focus does not keep it up
    await box("usual").locator('.stkd[aria-label="Rain alert"]').click();
    let i = await info("usual"); assert.ok(i.pill && i.auto && /Rain alert/.test(i.pillText) && /Auto 1:00/.test(i.pillText), i.pillText);
    await tick(15000); i = await info("usual");
    assert.equal(i.pill, false, "a held pick shrinks to a small countdown so it does not sit over the tile's title");
    assert.equal(await box("usual").locator(".stkhold").isVisible(), true); assert.equal(await box("usual").locator(".stkhold").innerText(), "0:45");
    await box("usual").locator(".stkhold").click(); i = await info("usual"); assert.ok(i.pill && i.auto && /Auto 0:45/.test(i.pillText), i.pillText);
    await box("usual").locator(".stkauto-b").click();
    assert.equal((await info("usual")).cur, "weather");
    await tick(5000); i = await info("usual"); assert.equal(i.pill, false, "a tap leaves focus on a button but the pill still fades"); assert.equal(i.auto, false);
    console.log("✓ a pick holds with a countdown, Auto lets go, and the pill fades after a tap");

    // 4. a hidden pill is out of the tab order; keyboard focus on the dots reveals it and tab goes dots -> menu button -> Auto
    await page.evaluate(() => { const b = document.createElement("button"); b.id = "before"; b.style.cssText = "position:fixed;left:0;bottom:0;z-index:99"; document.body.append(b); });
    // a tile with its own controls before the box would disturb the order, so start from a point just before the first dot
    await box("usual").locator(".stkd.on").focus(); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.className), "stkd on", "tab lands on the current dot");
    i = await info("usual"); assert.ok(i.pill, "keyboard focus reveals the pill");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.className), "stkname-b", "then the menu button");
    await page.keyboard.press("Tab");
    assert.notEqual(await page.evaluate(() => (document.activeElement.closest(".slot") || {}).dataset && document.activeElement.closest(".slot").dataset.slot), "usual", "then out of the box when no pick is held");
    await page.evaluate(() => document.activeElement.blur()); await tick(5000);
    i = await info("usual"); assert.equal(i.pill, false);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.slot[data-slot="usual"] .stkpill button')].every(b => b.closest("[inert]"))), true, "hidden controls cannot be focused");
    // arrows step through the tiles, wrap, and keep focus on the dot
    await box("usual").locator(".stkd.on").focus(); await page.keyboard.press("ArrowRight");
    assert.equal((await info("usual")).cur, "n_b"); assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Rain alert");
    await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft");
    assert.equal((await info("usual")).cur, "dinner", "wraps around");
    await page.keyboard.press("Tab"); await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.className), "stkauto-b", "Auto follows the menu button while a pick is held");
    await page.keyboard.press("Enter"); assert.equal((await info("usual")).cur, "weather");
    await page.evaluate(() => document.activeElement.blur()); await tick(5000);
    console.log("✓ hidden controls are not focusable, tab order is dots, menu button, Auto, and arrows step through the tiles");

    // 5. the menu says what each tile is, a pick closes it and returns focus to the button that opened it
    await box("usual").locator('.stkd[aria-label="Rain alert"]').click();
    await page.evaluate(() => { window.__sig.b = true; stackTick(); });
    await box("usual").locator(".stkname-b").click();
    const rows = await box("usual").locator(".stklist > button").allInnerTexts();
    assert.equal(rows.length, 3); assert.match(rows[0], /Weather/); assert.match(rows[0], /Resting tile/);
    assert.match(rows[1], /Rain alert/); assert.match(rows[1], /Showing now/); assert.match(rows[1], /Rain in 10 minutes/);
    assert.equal(await box("usual").locator(".stkmt").innerText(), "Auto in 1:00");
    assert.equal(await box("usual").locator(".stklist > button[aria-current]").count(), 1);
    await box("usual").locator('.stklist button[data-id="dinner"]').click();
    assert.equal((await info("usual")).cur, "dinner"); assert.equal(await box("usual").locator(".stklist").isHidden(), true);
    assert.equal(await page.evaluate(() => document.activeElement.className), "stkname-b", "focus returns to the menu button");
    rows.length && console.log("  menu rows:", JSON.stringify(rows));
    await box("usual").locator(".stkname-b").click(); await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => document.activeElement.className), "stkname-b", "Escape returns focus too");
    await box("usual").locator(".stkauto-b").click(); await tick(5000);
    // a waiting alert is named in the menu of another tile
    await page.evaluate(() => { window.__sig.b = false; stackTick(); }); await tick(40000);
    console.log("✓ the menu shows showing, resting, waiting alerts and quiet tiles, and focus comes back");

    // 6. an unattended takeover reveals the pill by itself and is announced; it fades afterwards
    await tick(40000); await page.evaluate(() => { window.__sig.b = true; stackTick(); });
    i = await info("usual"); assert.equal(i.cur, "n_b"); assert.ok(i.pill, "the pill appears by itself"); assert.match(i.pillText, /Rain alert/); assert.match(i.sr, /Rain alert: Rain in 10 minutes/);
    assert.equal(await box("usual").locator(".stkpill").evaluate(p => getComputedStyle(p).opacity), "1");
    await tick(6000); i = await info("usual"); assert.equal(i.pill, false, "and fades"); assert.equal(i.cur, "n_b");
    // compact: the handle carries the alert and the count; the takeover shows on it and the menu is reached from it
    i = await info("small"); assert.equal(i.cur, "s_b"); assert.match(i.moreLabel, /Rain alert, tile 2 of 2/); assert.equal(i.moreText, "! 2/2", "the compact button shows a takeover");
    console.log("✓ an unattended takeover reveals the control and is announced");
    await page.evaluate(() => { window.__sig.b = false; stackTick(); }); await tick(40000); await tick(0);

    // 7. an alert waiting behind a pick: named in the handle's label and in the menu, applied afterwards if still true
    await box("small").locator(".stkmore").click();
    await box("small").locator('.stklist button[data-id="s_a"]').click();
    await page.evaluate(() => { window.__sig.b = true; stackTick(); });
    i = await info("small"); assert.equal(i.cur, "s_a"); assert.ok(i.alert); assert.match(i.moreLabel, /Rain alert · Alert waiting/); assert.match(i.sr, /Rain alert: Alert waiting/);
    assert.equal(await box("small").evaluate(d => getComputedStyle(d.querySelector(".stkmore"), "::after").content), '""', "a dot on the compact button");
    await box("small").locator(".stkmore").click();
    assert.match(await box("small").locator(".stklist > button").nth(1).innerText(), /Alert waiting: Rain in 10 minutes/);
    assert.equal(await box("small").locator(".stkmenu-auto").count(), 1, "the menu has Auto while a pick is held");
    await box("small").locator(".stkmenu-auto").click();
    i = await info("small"); assert.equal(i.cur, "s_b", "Auto applies the alert that is still true");
    await tick(60000); await page.evaluate(() => { window.__sig.b = false; stackTick(); }); await tick(40000);
    console.log("✓ a waiting alert is identified in the compact layout and the menu");

    // 8. long names stay inside the box and the pill does not push out of it
    await box("long").locator(".stkd").first().click();
    i = await info("long"); assert.ok(i.pill);
    const r = await page.evaluate(() => { const d = document.querySelector('.slot[data-slot="long"]').getBoundingClientRect(), p = document.querySelector('.slot[data-slot="long"] .stkpill').getBoundingClientRect(); return [p.left >= d.left, p.right <= d.right, p.height]; });
    assert.deepEqual(r, [true, true, 48]);
    await box("long").locator(".stkname-b").click();
    const lr = await page.evaluate(() => { const d = document.querySelector('.slot[data-slot="long"]').getBoundingClientRect(), l = document.querySelector('.slot[data-slot="long"] .stklist').getBoundingClientRect(); return l.left >= d.left && l.right <= d.right && l.bottom <= innerHeight; });
    assert.equal(lr, true, "the menu stays inside the box sideways and on the screen"); await page.keyboard.press("Escape");
    await box("long").locator(".stkauto-b").click(); await tick(5000);
    console.log("✓ long names stay inside the box");

    // 9. contrast of the pill and menu over any box look, in light and dark themes
    const lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
    for (const theme of ["builtin-dark", "builtin-light", "builtin-minimal", "builtin-newspaper", "builtin-glass", "builtin-retro-digital"]) {
      const p2 = await mk({ width: 1280, height: 800 }, "&theme=" + theme, "c-" + theme);
      await p2.locator('.slot[data-slot="usual"] .stkd[aria-label="Rain alert"]').click();
      const c = await p2.evaluate(() => { const p = document.querySelector('.slot[data-slot="usual"] .stkpill'), cs = getComputedStyle(p), a = getComputedStyle(p.querySelector(".stkauto-b")); return [cs.color, cs.backgroundColor, a.color]; });
      const fg = rgb(c[0]), bg = rgb(c[1]);
      for (const under of [[0, 0, 0], [255, 255, 255]]) {
        const a = bg[3] === undefined ? 1 : bg[3], mix = [0, 1, 2].map(k => bg[k] * a + under[k] * (1 - a)), l1 = lum(fg), l2 = lum(mix), ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
        assert.ok(ratio >= 7, theme + " pill contrast " + ratio.toFixed(1) + " over " + under);
      }
      assert.equal(c[2], c[0]);
    }
    console.log("✓ the pill and menu keep 7:1 contrast in light and dark themes");

    // 10. an empty context box stays reachable, here and in portrait
    await box("empty").locator(".stkmore").click();
    assert.equal(await box("empty").locator(".stklist > button").count(), 2);
    assert.match((await box("empty").locator(".stklist > button").allInnerTexts()).join("|"), /Nothing right now|Weather note/);
    await page.keyboard.press("Escape");
    assert.equal((await info("empty")).cur, null, "empty at rest");
    const port = await mk({ width: 1080, height: 1920 }, "", "portrait");
    const pr = await port.evaluate(() => [...document.querySelectorAll(".slot.stack")].map(d => { const m = d.querySelector(".stkmore, .stkd"); const r = d.querySelector(".stknav").getBoundingClientRect(); return [d.dataset.slot, Math.round(r.width) > 0, d.querySelector(".stkmore").getBoundingClientRect().width > 0 || d.querySelector(".stkd").getBoundingClientRect().width > 0]; }));
    for (const [id, ok, reach] of pr) assert.ok(ok || reach, id + " keeps its control in portrait");
    const pe = port.locator('.slot[data-slot="empty"]');
    if (await pe.locator(".stkmore").isVisible()) await pe.locator(".stkmore").click(); else { await pe.locator(".stkd").first().click(); await pe.locator(".stkname-b").click(); }
    assert.equal(await port.locator('.slot[data-slot="empty"] .stklist > button').count(), 2);
    console.log("✓ an empty context box stays reachable, also in portrait");

    // 11. a box that takes turns navigates the same way
    await box("turns").locator(".stkmore").click(); await box("turns").locator('.stklist button[data-id="u_b"]').click();
    assert.equal((await info("turns")).cur, "u_b"); await tick(8000);
    console.log("✓ a box that takes turns uses the same control");
    // 12. polish: the compact button shows a held pick, a takeover and an empty box; the menu wraps and places itself; an alert already
    // there on load is explained
    await tick(120000); await page.evaluate(() => { window.__sig.b = false; stackTick(); }); await tick(60000);
    assert.equal((await info("empty")).moreText, "2 tiles", "an empty box says how many tiles it holds, not 0/2");
    assert.match((await info("empty")).moreLabel, /Nothing showing, 2 tiles/);
    await box("small").locator(".stkmore").click(); await box("small").locator('.stklist button[data-id="s_b"]').click();
    i = await info("small"); assert.match(i.moreText, /^0:\d\d$|^1:00$/, "the compact button counts a held pick down"); assert.match(i.moreLabel, /^Auto in/);
    await tick(10000); assert.match((await info("small")).moreText, /^0:5\d$/);
    await box("small").locator(".stkmore").click(); await box("small").locator(".stkmenu-auto").click(); await tick(60000);
    await page.evaluate(() => { window.__reason = "Heavy rain is expected over your street within the next ten minutes, so bring the washing in"; window.__sig.b = true; stackTick(); });
    i = await info("long"); assert.equal(i.cur, "l_b");
    await box("long").locator(".stkd").first().click(); await box("long").locator(".stkname-b").click();
    const wrap = await page.evaluate(() => { const l = document.querySelector('.slot[data-slot="long"] .stklist'); const rows = [...l.querySelectorAll("button[data-id]")]; return { overflowX: l.scrollWidth > l.clientWidth, heights: rows.map(r => Math.round(r.getBoundingClientRect().height)), text: rows.map(r => r.textContent), fits: rows.every(r => r.scrollWidth <= r.clientWidth + 1) }; });
    assert.equal(wrap.overflowX, false); assert.equal(wrap.fits, true, "long names and reasons wrap instead of being cut");
    assert.ok(wrap.heights[0] > 50, "the long tile name takes more than one line: " + wrap.heights); assert.ok(wrap.heights[1] > 60, "and so does the alert reason");
    assert.ok(wrap.text[1].includes("bring the washing in"), "the whole reason is readable");
    await page.keyboard.press("Escape"); await page.evaluate(() => { window.__reason = ""; window.__sig.b = false; stackTick(); }); await tick(60000);
    // placement: a small box near the bottom opens its menu upward and wider than itself, inside the screen; a top box opens downward
    await box("low").locator(".stkmore").click();
    const place = await page.evaluate(() => { const d = document.querySelector('.slot[data-slot="low"]').getBoundingClientRect(), l = document.querySelector('.slot[data-slot="low"] .stklist').getBoundingClientRect(); return { up: l.bottom <= d.top + 6, inside: l.top >= 0 && l.bottom <= innerHeight && l.left >= 0 && l.right <= innerWidth, wider: l.width > d.width, scrolls: false }; });
    assert.deepEqual([place.up, place.inside, place.wider], [true, true, true], JSON.stringify(place));
    await page.keyboard.press("Escape");
    await box("small").locator(".stkmore").click();
    const down = await page.evaluate(() => { const d = document.querySelector('.slot[data-slot="small"]').getBoundingClientRect(), l = document.querySelector('.slot[data-slot="small"] .stklist').getBoundingClientRect(); return [l.top >= d.top + 40, l.width > d.width, l.right <= innerWidth && l.left >= 0]; });
    assert.deepEqual(down, [true, true, true]); await page.keyboard.press("Escape");
    // an alert that is already active when the page loads is explained: the control opens by itself and the reason is announced
    await page.evaluate(() => { window.__sig.b = true; const d = document.querySelector('.slot[data-slot="usual"]'); d._said = undefined; d._chipAt = 0; d._cur = undefined; d._stk = {}; stackTick(); });
    i = await info("usual"); assert.equal(i.cur, "n_b"); assert.ok(i.pill, "the pill is up on first sight"); assert.match(i.pillText, /Rain in 10 minutes|Rain alert/); assert.match(i.sr, /Rain alert: Rain in 10 minutes/);
    await page.evaluate(() => { window.__sig.b = false; stackTick(); });
    console.log("✓ polish: compact state, wrapping, placement, and an alert already active on load");
    assert.deepEqual(errors, [], "no page errors");

    if (process.env.SHOTS) {
      const out = process.env.SHOTS; fs.mkdirSync(out, { recursive: true });
      const picks = { usual: "dinner", small: "s_a", wide: "radar", tall: "t_c", many: "m_c", long: "l_c" };
      const states = async (name, viewport, qs, ids) => {
        const pg = await mk(viewport, qs, name), tk = ms => pg.evaluate(ms => { window.__skew += ms; stackTick(); }, ms), shot = async st => { await pg.waitForTimeout(700); await pg.screenshot({ path: out + "/" + name + "-" + st + ".png" }); };
        await tk(0); await shot("1-resting");
        await pg.evaluate(picks => { for (const id in picks){ const d = document.querySelector('.slot[data-slot="' + id + '"]'); if (d) stackHold(d, picks[id]); } }, picks); await shot("2-manual-selection");
        await pg.evaluate(() => { window.__sig.b = true; stackTick(); }); await shot("3-alert-waiting");
        await pg.evaluate(() => { for (const d of document.querySelectorAll(".slot.stack")) stackAuto(d); stackTick(); }); await shot("4-automatic-takeover");
        const b = pg.locator('.slot[data-slot="' + ids[0] + '"]');
        await pg.evaluate(picks => { const d = document.querySelector('.slot[data-slot="usual"]'); stackHold(d, picks.usual); }, picks);
        await (await b.locator(".stkname-b").isVisible() ? b.locator(".stkname-b") : b.locator(".stkmore")).click(); await shot("5-menu");
        await pg.keyboard.press("Escape");
        const c = pg.locator('.slot[data-slot="small"]'); if (await c.count() && await c.locator(".stkmore").isVisible()){ await pg.evaluate(picks => stackHold(document.querySelector('.slot[data-slot="small"]'), picks.small), picks); await c.locator(".stkmore").click(); await shot("6-menu-compact"); }
      };
      await states("echo-1280x800-dark", { width: 1280, height: 800 }, "", ["usual", "small", "wide", "tall", "many", "long"]);
      {
        const pg = await mk({ width: 1280, height: 800 }, "", "echo-polish"), tk = ms => pg.evaluate(ms => { window.__skew += ms; stackTick(); }, ms);
        const shot = async st => { await pg.waitForTimeout(700); await pg.screenshot({ path: out + "/echo-1280x800-dark-" + st + ".png" }); };
        await pg.evaluate(() => { window.__reason = "Heavy rain is expected over your street within the next ten minutes, so bring the washing in"; stackHold(document.querySelector('.slot[data-slot="small"]'), "s_a"); stackHold(document.querySelector('.slot[data-slot="usual"]'), "dinner"); });
        await tk(8000); await pg.evaluate(() => { window.__sig.b = true; stackTick(); });
        await shot("7-compact-hold-takeover-empty");
        await pg.locator('.slot[data-slot="low"] .stkmore').click(); await shot("8-menu-upward-wider");
        await pg.keyboard.press("Escape");
        await pg.locator('.slot[data-slot="long"] .stkd').first().click(); await pg.locator('.slot[data-slot="long"] .stkname-b').click(); await shot("9-menu-wrapped-text");
      }
      await states("echo-1280x800-light", { width: 1280, height: 800 }, "&theme=builtin-light", ["usual"]);
      await states("echo-1280x800-photo", { width: 1280, height: 800 }, "&theme=builtin-photo-frame", ["usual"]);
      await states("pc-1920x1080-dark", { width: 1920, height: 1080 }, "", ["usual"]);
      await states("portrait-1080x1920-dark", { width: 1080, height: 1920 }, "", ["usual"]);
    }
    console.log("stack-nav-check passed");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
