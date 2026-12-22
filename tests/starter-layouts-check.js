// The starter layouts Morning Edition, Instrument and the refined Everyday: every box follows the theme's tile style (no tile has a style of its
// own), so the same layout reads as Editorial or Instrument under its own theme and switches to the other families with the
// theme; nothing overflows its box at 1920x1080 or 1280x800 in any of the three families.
// Run with: node tests/starter-layouts-check.js
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");
const WANT = { athome: { theme: "builtin-at-home", family: "Standard", ctx: 1, wins: 0, takes: ["radar"], landscapeOnly: true, families: ["Standard"], boxes: 8, explicit: { clock: "Serif", weather: "Classic", briefing: "Sentence", agenda: "Day periods", dinner: "Feature", list: "Classic", ha: "Whole rows" } }, ambient: { theme: "builtin-living-ambient", family: "Standard", ctx: 1, wins: 1, takes: ["hasensor", "nextevent", "radar", "team"], landscapeOnly: true, boxes: 3, explicit: { clock: "Minimal", weather: "Compact", nextevent: "Plain", agenda: "List" } }, signature: { theme: "builtin-signature", family: "Instrument", ctx: 2, wins: 3, takes: ["planes", "radar", "team"], landscapeOnly: true, families: ["Instrument"], boxes: 7, explicit: { briefing: "Sentence", dinner: "Feature", list: "Quiet" } }, contextualeveryday: { theme: "builtin-calm-navy", family: "Standard", ctx: 4, wins: 1, takes: ["nextevent", "radar", "team"], landscapeOnly: true, families: ["Standard"], boxes: 7, explicit: { agenda: "Day periods", week: "Today wash", nexthours: "Hybrid", list: "Quiet" } }, everydayrefined: { theme: "builtin-calm-navy", family: "Standard", landscapeOnly: true, families: ["Standard"], boxes: 10, explicit: { nexthours: "Hybrid", forecast: "Cards", agenda: "Day periods", week: "Today wash", list: "Quiet" } },  morning: { theme: "builtin-morning-edition", family: "Editorial", boxes: 9, explicit: { list: "Quiet" } } };

(async () => {
  await runSuite("starter-layouts-check", async ({ openContext, watchErrors, onCleanup }) => {
    for (const [key, W] of Object.entries(WANT)) {
      const srv = await startServer(makeDataDir("starter-" + key, {})); onCleanup(() => srv.stop());
      for (const [w, h] of [[1920, 1080], [1280, 800]].concat(W.landscapeOnly ? [] : [[1080, 1920]])) {
        const ctx = await openContext({ base: srv.base, viewport: { width: w, height: h }, useFixtures: true, realSaves: true, label: key + w });
        const errs = [];
        const ctl = await ctx.newPage(); watchErrors(ctl, errs, { prefix: "ctl" });
        await ctl.goto(srv.base + "/control");
        await until(() => ctl.evaluate(() => typeof installStarter === "function" && !!mods.tiles && typeof LIB !== "undefined"), "Controls");
        if (w === 1920) {
          const info = await ctl.evaluate(k => ({ theme: STARTERS[k].theme, tileStyle: STARTERS[k].look && STARTERS[k].look.tileStyle, boxes: STARTERS[k].boxes.flatMap(b => (b.tiles || [b]).map(t => ({ type: t.type, style: (t.settings || {}).style || null }))) }), key);
          if (W.theme) { assert.equal(info.theme, W.theme); assert.equal(info.tileStyle, W.family); }
          assert.equal(await ctl.evaluate(k => STARTERS[k].boxes.length, key), W.boxes);
          // only the styles a starter names itself are explicit; every other tile follows the theme's tile style
          const explicit = Object.fromEntries(info.boxes.filter(b => b.style).map(b => [b.type, b.style]));
          assert.deepEqual(explicit, W.explicit || {}, key + ": explicit tile styles");
          console.log("✓ " + key + ": " + W.boxes + " boxes, " + (W.explicit ? "only the named explicit styles" : "no explicit tile style"));
        }
        await ctl.evaluate(k => { installStarter(k, true, true); save(true); }, key);
        await ctl.waitForTimeout(2500);
        if (key === "athome" && w === 1920) {      // Today's routine gets a daily checklist of its own, not the grocery list (the server answers; the fixtures' stand-in would not)
          const rsrv = await startServer(makeDataDir("starter-routine", {})); onCleanup(() => rsrv.stop());
          const rctx = await openContext({ base: rsrv.base, viewport: { width: w, height: h }, realSaves: true, label: "routine" }), rp = await rctx.newPage();
          await rp.goto(rsrv.base + "/control"); await until(() => rp.evaluate(() => typeof installStarter === "function" && !!mods.tiles && typeof LIB !== "undefined"), "Controls (routine)");
          await rp.evaluate(() => { installStarter("athome", true, true); save(true); }); await rp.waitForTimeout(2000);
          const r = await rp.evaluate(() => { const t = tileList().find(t => t.name === "Today's routine"), l = (SRC.lists || []).find(l => t && l.id === t.settings.list); return { has: !!t, daily: !!(l && l.daily), name: l && l.name }; });
          await rctx.close();
          assert.ok(r.has && r.daily, "At Home: the routine box is bound to a daily checklist (got " + JSON.stringify(r) + ")");
          console.log("✓ athome: the routine box has its own daily checklist");
        }
        if (W.ctx) {      // the context boxes arrive as context boxes, resting on the tile named, with their windows on the right tiles
          const st = await ctl.evaluate(() => { const m = gpAll().find(p => p.id === "main").slots.filter(s => s.mode === "ctx"); return { n: m.length, wins: m.reduce((a, s) => a + (s.win || []).length, 0), ok: m.every(s => s.primary === null || s.primary === s.mod || (s.more || []).includes(s.primary)), takes: [...new Set(tileList().filter(t => t.settings && t.settings.takeover).map(t => t.type))].sort() }; });
          assert.equal(st.n, W.ctx, key + ": context boxes"); assert.equal(st.wins, W.wins, key + ": time windows"); assert.ok(st.ok, key + ": every primary is a tile of its box");
          assert.deepEqual(st.takes, W.takes, key + ": takeover tiles");
        }
        for (const fam of W.families || ["Editorial", "Standard", "Instrument"]) {
          const p = await ctx.newPage(); watchErrors(p, errs, { prefix: "dash" });
          await p.goto(srv.base + "/dash/content?still=1");
          await until(() => p.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length), "dash", 15000);
          const r = await p.evaluate(async f => {
            THEMEV.tileStyle = f; document.documentElement.dataset.family = f.toLowerCase(); Object.keys(MODULES).forEach(id => render(id));
            await new Promise(x => setTimeout(x, 600));
            const slots = [...document.querySelectorAll(".slot")].filter(s => { const b = s.getBoundingClientRect(); return b.width > 0 && b.left >= 0 && b.right <= innerWidth + 1 && b.top >= 0 && b.bottom <= innerHeight + 1; });
            return { n: slots.length, over: slots.filter(s => { const c = s.querySelector(".card") || s; return c.scrollHeight > c.clientHeight + 2 || c.scrollWidth > c.clientWidth + 2; }).map(s => (s.querySelector("[data-type]") || s).dataset.type || s.className) };
          }, fam);
          assert.equal(r.n, W.boxes, key + " " + w + " " + fam + ": every box is on the screen");
          assert.deepEqual(r.over, [], key + " " + w + " " + fam + ": nothing overflows its box");
          await p.close();
        }
        {      // the widest times (10:56 PM) must fit the clock's box as well as a short one; a few pixels of italic overhang are allowed
          const wp = await ctx.newPage(); watchErrors(wp, errs, { prefix: "dash" });
          await wp.clock.setFixedTime(new Date(new Date().setHours(22, 56, 0, 0)));
          await wp.goto(srv.base + "/dash/content?still=1");
          await until(() => wp.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length), "dash (wide time)", 15000);
          await wp.waitForTimeout(2000);
          const cut = await wp.evaluate(() => [...document.querySelectorAll(".m-clock")].flatMap(c => { const B = (c.closest(".slot") || c).getBoundingClientRect(); return [...c.querySelectorAll(".t, .t *, .dm *")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > B.right + 3 || r.left < B.left - 3); }).map(e => c.className + " " + (e.className.baseVal === undefined ? e.className : "svg")); }));
          assert.deepEqual(cut, [], key + " " + w + ": the clock shows 10:56 PM inside its box");
          await wp.close();
        }
        assert.deepEqual(errs, [], "page errors");
      }
      console.log("✓ " + key + " draws without overflow in " + (W.families ? "its own family" : "all three families") + " at 1920x1080, 1280x800" + (W.landscapeOnly ? "" : " and in portrait (1080x1920)"));
    }
  });
})().catch(e => { console.error(e); process.exit(1); });
