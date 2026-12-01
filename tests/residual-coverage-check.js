// Residual browser test coverage (test-only, no production changes):
//   1. Scheduled theme switch: a schedule rule activates/deactivates by clock time; the dashboard updates light/dark,
//      data-family, Follow-theme tiles re-resolve (explicit styles stay put), and per-box appearance re-resolves.
//   2. Stacks: rotation skips members whose has() is false and includes them once has() turns true; manual dot pick
//      switches immediately; takeover rules promote an urgent member and return to rotation once cleared; stack members
//      (types, names, settings, every) persist through layout export/import.
//   3. Text-size override: per-box slot.ts and theme textScale scale text without overflow/clipping, survive theme
//      switches, and survive layout export/import round trips.
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/residual-coverage-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("residual-coverage-check", async ({ openContext, watchErrors, onCleanup }) => {
    // ── Part 1 & 2a & 3a: Dashboard runtime checks (scheduled theme switch, stacks, text-size override) ──
    const data = makeDataDir("residual", {
      setup(dir, cfg) {
        const m = cfg.modules;
        m.look.settings.use = "";
        m.look.settings.items = [
          { id: "sched_inst", name: "Workday", values: { mode: "Light", tileStyle: "Instrument", accent: "#2563eb", textScale: 115 } },
        ];
        m.look.settings.rules = [
          { id: "r_work", look: "sched_inst", on: true, when: { from: "09:00", to: "17:00" } },
        ];
        const future = new Date(Date.now() + 20 * 86400e3).toISOString().slice(0, 10);
        const t = (id, type, settings, name) => ({ id, type, name, settings: settings || {} });
        m.tiles.settings.items.push(
          t("rc_cd_fol", "countdown", { style: "Follow theme", dates: ["Trip, " + future] }, "Follow"),
          t("rc_cd_exp", "countdown", { style: "Number", dates: ["Trip, " + future] }, "Explicit"),
          t("rc_stk_a", "note", { text: ["Stack Alpha"] }, "Alpha"),
          t("rc_stk_b", "note", { text: ["Stack Beta"] }, "Beta"),
          t("rc_stk_empty", "countdown", { dates: [] }, "Empty"),
          t("rc_stk_urg", "nextevent", { takeover: true, soon: 30 }, "Urgent"),
          t("rc_ts_sm", "note", { text: ["Small text override"] }, "Small"),
          t("rc_ts_nm", "note", { text: ["Normal text size"] }, "Normal"),
          t("rc_ts_lg", "note", { text: ["Large text override"] }, "Large"),
        );
        const main = m.pages.settings.items.find(p => p.id === "main");
        main.slots = [
          { id: "F1", mod: "rc_cd_fol", x: 0, y: 0, w: 12, h: 10, appearance: { surface: "tint", tint: "#2563eb", opacity: 25, edge: "rule-top" } },
          { id: "F2", mod: "rc_cd_exp", x: 12, y: 0, w: 12, h: 10 },
          { id: "ST", mod: "rc_stk_a", more: ["rc_stk_b", "rc_stk_empty", "rc_stk_urg"], every: 5, x: 24, y: 0, w: 24, h: 12 },
          { id: "TS1", mod: "rc_ts_sm", ts: 0.8, x: 0, y: 12, w: 16, h: 10 },
          { id: "TS2", mod: "rc_ts_nm", ts: 1.0, x: 16, y: 12, w: 16, h: 10 },
          { id: "TS3", mod: "rc_ts_lg", ts: 1.35, x: 32, y: 12, w: 16, h: 10 },
        ];
      },
    });
    onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data);
    onCleanup(() => srv.stop());

    const errors = [];
    const ctx = await openContext({ base: srv.base, viewport: { width: 1280, height: 800 }, useFixtures: true, label: "residual" });
    // Controllable wall clock starting at 08:00 local (outside 09:00..17:00 schedule)
    await ctx.addInitScript(() => {
      const RealDate = Date;
      const base = new RealDate(); base.setHours(8, 0, 0, 0);
      window.__clockMs = base.getTime();
      function FakeDate(...args) {
        if (!new.target) return new RealDate(window.__clockMs).toString();
        return args.length ? new RealDate(...args) : new RealDate(window.__clockMs);
      }
      FakeDate.prototype = RealDate.prototype;
      FakeDate.now = () => window.__clockMs;
      FakeDate.parse = RealDate.parse;
      FakeDate.UTC = RealDate.UTC;
      window.Date = FakeDate;
    });
    const page = await ctx.newPage();
    watchErrors(page, errors, { prefix: "dash" });
    await page.goto(srv.base + "/dash/content?still=1", { waitUntil: "load" });
    await until(() => page.evaluate(() => ["F1", "F2", "ST", "TS1", "TS2", "TS3"].every(id => document.querySelector('.slot[data-slot="' + id + '"] > [data-mod]'))), "all slots mounted", 15000);
    await page.waitForTimeout(300);

    // ── 1. Scheduled theme switch (08:00 Standard dark -> 10:00 Instrument light -> 18:00 Standard dark) ──
    const snap = () => page.evaluate(() => {
      const fol = MODULES.rc_cd_fol, exp = MODULES.rc_cd_exp;
      const f1Card = document.querySelector('.slot[data-slot="F1"] > [data-mod]');
      const f1Slot = document.querySelector('.slot[data-slot="F1"]');
      const tsZoom = id => {
        const el = document.querySelector('.slot[data-slot="' + id + '"] > .card');
        const tx = el.querySelector(".nt, .tx, p, div");
        return {
          zoom: tx ? parseFloat(getComputedStyle(tx).zoom) || 1 : 1,
          over: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1,
        };
      };
      return {
        themeId: THEME ? THEME.id : "default",
        isLight: document.documentElement.classList.contains("light"),
        family: document.documentElement.dataset.family,
        rootTs: getComputedStyle(document.documentElement).getPropertyValue("--ts").trim(),
        tscale: document.documentElement.classList.contains("tscale"),
        folStyle: styleOf(fol),
        folRing: !!f1Card.querySelector("svg.dw.ring"),
        expStyle: styleOf(exp),
        f1Bg: getComputedStyle(f1Card).backgroundColor,
        f1BgImg: getComputedStyle(f1Card).backgroundImage,
        f1ApEdge: f1Slot.getAttribute("data-ap-edge"),
        ts: { sm: tsZoom("TS1"), nm: tsZoom("TS2"), lg: tsZoom("TS3") },
      };
    });

    const at8 = await snap();
    assert.equal(at8.themeId, "default", "08:00 is outside schedule: Everyday theme active");
    assert.equal(at8.isLight, false, "08:00 is dark");
    assert.equal(at8.family, "standard", "08:00 is Standard family");
    assert.equal(at8.folStyle, "Number", "Follow-theme Countdown resolves to Number under Standard");
    assert.equal(at8.folRing, false);
    assert.equal(at8.expStyle, "Number");
    assert.equal(at8.f1ApEdge, "rule-top", "per-box appearance active at 08:00");
    assert.match(at8.f1BgImg, /linear-gradient/, "per-box tint active at 08:00");

    // Advance clock to 10:00 (inside 09:00..17:00 schedule rule) and apply theme
    await page.evaluate(() => {
      window.__clockMs += 2 * 3600e3;
      themeApply();
      Object.keys(MOUNTED).forEach(id => render(id));
    });
    await page.waitForTimeout(250);

    const at10 = await snap();
    assert.equal(at10.themeId, "sched_inst", "10:00 matches schedule rule");
    assert.equal(at10.isLight, true, "10:00 switches to Light");
    assert.equal(at10.family, "instrument", "10:00 switches family to Instrument");
    assert.equal(at10.folStyle, "Ring", "Follow-theme Countdown re-resolves to Ring");
    assert.equal(at10.folRing, true, "Countdown renders Ring SVG after theme switch");
    assert.equal(at10.expStyle, "Number", "explicit-style Countdown stays Number");
    assert.notEqual(at10.f1Bg, at8.f1Bg, "per-box surface re-resolves against the new Light theme");
    assert.match(at10.f1BgImg, /linear-gradient/, "per-box tint persists after theme switch");
    assert.equal(at10.f1ApEdge, "rule-top", "per-box edge persists after theme switch");
    assert.equal(at10.tscale, true, "scheduled theme textScale (115%) activates html.tscale");
    assert.equal(at10.rootTs, "1.15", "scheduled theme sets --ts to 1.15");

    // Advance clock to 18:00 (outside schedule) and verify revert
    await page.evaluate(() => {
      window.__clockMs += 8 * 3600e3;
      themeApply();
      Object.keys(MOUNTED).forEach(id => render(id));
    });
    await page.waitForTimeout(250);
    const at18 = await snap();
    assert.equal(at18.themeId, "default", "18:00 leaves schedule window and reverts to Everyday");
    assert.equal(at18.isLight, false);
    assert.equal(at18.family, "standard");
    assert.equal(at18.folStyle, "Number", "Follow-theme tile reverts to Standard look");
    assert.equal(at18.folRing, false);
    console.log("✓ scheduled theme switch updates theme, family, Follow-theme tiles, and per-box appearance");

    // ── 3a. Text-size override (per-box ts + global textScale, no clipping, survives theme change) ──
    for (const [label, st] of [["08:00 Standard", at8], ["10:00 Instrument + textScale 115%", at10], ["18:00 reverted", at18]]) {
      assert.ok(st.ts.sm.zoom < st.ts.nm.zoom && st.ts.nm.zoom < st.ts.lg.zoom,
        label + ": per-box ts scales monotonically (" + JSON.stringify(st.ts) + ")");
      assert.equal(st.ts.sm.over, false, label + ": ts 0.8 does not overflow");
      assert.equal(st.ts.nm.over, false, label + ": ts 1.0 does not overflow");
      assert.equal(st.ts.lg.over, false, label + ": ts 1.35 does not overflow");
    }
    console.log("✓ per-box text-size override and theme textScale scale without clipping and survive theme changes");

    // ── 2a. Stacks: has() filtering, manual dot pick, takeover rules ──
    // Clear events so rc_stk_urg.has() is false; rc_stk_empty.has() is already false (dates: [])
    const stState = () => page.evaluate(() => {
      stackTick();
      const d = document.querySelector('.slot[data-slot="ST"]');
      const s = slotById("ST");
      return { cur: d._cur, why: d.dataset.why, has: live(s).filter(tileHas), dots: d.querySelectorAll(".stkdots i").length };
    });
    await page.evaluate(() => { STATE.events = []; Object.keys(MOUNTED).forEach(id => render(id)); });
    let st = await stState();
    assert.deepEqual(st.has, ["rc_stk_a", "rc_stk_b"], "has() filters out empty Countdown and empty Next event");
    assert.equal(st.dots, 4, "dots reflect all 4 mounted stack members");

    // Rotate through several turns and verify empty members never appear
    const seen = new Set([st.cur]);
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => { window.__clockMs += 5000; });
      st = await stState();
      seen.add(st.cur);
      assert.ok(st.cur === "rc_stk_a" || st.cur === "rc_stk_b", "empty member never shown: " + st.cur);
    }
    assert.equal(seen.size, 2, "rotates across both live has() members");

    // Give rc_stk_empty a future date so its has() flips to true -> joins rotation
    await page.evaluate(() => {
      const future = new Date(Date.now() + 10 * 86400e3).toISOString().slice(0, 10);
      MODULES.rc_stk_empty.s.dates = ["Added, " + future];
      render("rc_stk_empty");
    });
    st = await stState();
    assert.deepEqual(st.has, ["rc_stk_a", "rc_stk_b", "rc_stk_empty"], "member joins has() list once it has content");
    const seen3 = new Set([st.cur]);
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => { window.__clockMs += 5000; });
      st = await stState();
      seen3.add(st.cur);
    }
    assert.ok(seen3.has("rc_stk_empty"), "newly populated member participates in rotation: " + [...seen3].join(","));

    // Manual dot pick: clicking the dots switches immediately to the next member
    const beforeDot = st.cur;
    await page.locator('.slot[data-slot="ST"] .stkdots').click();
    await page.waitForTimeout(100);
    const afterDot = await stState();
    assert.notEqual(afterDot.cur, beforeDot, "manual dot pick switches member immediately");
    assert.equal(afterDot.why, "manual", "manual dot pick sets why=manual");

    // Takeover rule: add an event 10 min from now -> rc_stk_urg becomes urgent and takes over (after dot pick hold expires)
    await page.evaluate(() => {
      window.__clockMs += 120000; // clear manual pick hold
      STATE.events = [{ summary: "Dentist", start: new Date(Date.now() + 10 * 60e3).toISOString(), cal: "x" }];
      render("rc_stk_urg");
    });
    st = await stState();
    assert.equal(st.cur, "rc_stk_urg", "urgent takeover member takes over the stack");
    assert.equal(st.why, "urgent", "takeover sets why=urgent");

    // Clear the urgent event and advance past the 20s settling window -> returns to normal rotation
    await page.evaluate(() => {
      STATE.events = [];
      render("rc_stk_urg");
      window.__clockMs += 30000;
    });
    st = await stState();
    assert.notEqual(st.cur, "rc_stk_urg", "after urgent signal clears and settling passes, stack leaves takeover tile");
    console.log("✓ stack has() rotation, manual dot pick, and takeover rules work");

    // ── 2b & 3b. Layout export/import persistence for stack members + settings + per-box text size ──
    const ctl = await ctx.newPage();
    watchErrors(ctl, errors, { prefix: "ctl" });
    await ctl.goto(srv.base + "/control", { waitUntil: "load" });
    await until(() => ctl.evaluate(() => typeof libPack === "function" && typeof installStarter === "function" && typeof mods !== "undefined" && !!mods.tiles && typeof LIB !== "undefined"), "Controls ready", 15000);

    const rt = await ctl.evaluate(() => {
      const tiles = tileList();
      tiles.push(
        { id: "p_a", type: "note", name: "First note", settings: { text: ["Hello stack"], big: 36 } },
        { id: "p_b", type: "countdown", name: "Trip clock", settings: { style: "Ring" } },
        { id: "p_c", type: "note", name: "Sized note", settings: { text: ["Big box"] } },
      );
      const pg = {
        id: "rt_res", name: "Residual", cols: 48, on: true,
        slots: [
          { id: "s_stk", mod: "p_a", more: ["p_b"], every: 45, ts: 1.25, x: 0, y: 0, w: 24, h: 16 },
          { id: "s_txt", mod: "p_c", ts: 0.75, x: 24, y: 0, w: 24, h: 16 },
        ],
      };
      const { pkg } = libPack(pg, {}, "Residual", "");
      const out = {};
      for (const [k, raw] of [["code", libParse(libCode(pkg))], ["file", libParse(JSON.stringify(pkg))]]) {
        LIB.imp = libRead(raw); LIB.impRaw = raw;
        installStarter("import", true, false);
        const main = gpAll().find(p => p.id === "main");
        const byId = Object.fromEntries(tileList().map(x => [x.id, x]));
        out[k] = main.slots.map(s => ({
          ts: s.ts || 1,
          every: s.every || null,
          members: smods(s).map(id => ({ type: byId[id].type, name: byId[id].name || "", style: byId[id].settings.style || null, big: byId[id].settings.big || null })),
        }));
      }
      return out;
    });
    const expected = [
      { ts: 1.25, every: 45, members: [{ type: "note", name: "First note", style: null, big: 36 }, { type: "countdown", name: "Trip clock", style: "Ring", big: null }] },
      { ts: 0.75, every: null, members: [{ type: "note", name: "Sized note", style: null, big: null }] },
    ];
    assert.deepEqual(rt.code, expected, "stack members, settings, every, and ts survive share-code round trip");
    assert.deepEqual(rt.file, expected, "stack members, settings, every, and ts survive JSON file round trip");
    console.log("✓ stack members, member settings, rotation interval, and text-size override survive layout round trip");

    assert.deepEqual(errors, [], "no page errors");
    console.log("residual-coverage-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
