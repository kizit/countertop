// Small boxes on an Echo Show (1280x800): nothing is hidden without a word, split in two or cut at the edge.
// At Home and Everyday, refined with long names, a long list and theme fonts that arrive late.
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/small-box-check.js
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { sleep, until, makeDataDir, startServer, runSuite } = require("./pw-helper");

const ITEMS = ["Unsalted butter for holiday baking", "Milk", "Eggs", "Sourdough bread", "Coffee beans", "Bananas", "Spinach", "Greek yogurt", "Chicken thighs", "Parmesan"];
const LONG = "Parent-teacher conference with Ms. Hernandez";

(async () => {
  await runSuite("small-box-check", async ({ openContext, watchErrors, onCleanup }) => {
    for (const key of ["athome", "everydayrefined"]) {
      const data = makeDataDir("small-" + key, { setup(dir) {
        fs.writeFileSync(path.join(dir, "lists.json"), JSON.stringify({ groc: { items: ITEMS.map((t, i) => ({ id: "i" + i, text: t, done: false })) } }));
      } });
      onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
      const srv = await startServer(data); onCleanup(() => srv.stop());
      const ctx = await openContext({ base: srv.base, viewport: { width: 1280, height: 800 }, useFixtures: true, realSaves: true, label: key });
      const errs = [];
      const ctl = await ctx.newPage(); watchErrors(ctl, errs, { prefix: "ctl" });
      await ctl.goto(srv.base + "/control");
      await until(() => ctl.evaluate(() => typeof installStarter === "function" && !!mods.tiles && typeof LIB !== "undefined"), "Controls");
      await ctl.evaluate(k => { installStarter(k, true, true); if (k === "athome") tileList().filter(t => t.type === "list").forEach(t => { t.settings.style = "Classic"; }); save(true); }, key);
      await until(async () => JSON.stringify(await (await fetch(srv.base + "/config")).json()).includes(key === "athome" ? "builtin-at-home" : "builtin-calm-navy"), "the layout to save");
      await ctl.close();

      const p = await ctx.newPage(); watchErrors(p, errs, { prefix: "dash" });
      await p.route(/\/fonts\//, async r => { await sleep(500); await r.continue().catch(() => {}); });
      await p.clock.setFixedTime(new Date(new Date().setHours(8, 10, 0, 0)));
      await p.goto(srv.base + "/dash/content?still=1");
      await until(() => p.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length), "the dashboard");
      await until(() => p.evaluate(() => document.fonts.status === "loaded" && document.querySelectorAll(".m-groc .gi").length > 0), "the fonts and the list");
      await p.evaluate(t => { STATE.events.forEach(e => { e.summary = t; }); Object.keys(MODULES).forEach(id => render(id)); }, LONG);
      await sleep(600);

      const list = await p.evaluate(() => {
        const el = [...document.querySelectorAll(".m-groc")].find(e => /Unsalted/.test(e.textContent)), R = el.getBoundingClientRect();
        const rows = [...el.querySelectorAll(".gi")], shown = rows.filter(r => r.getBoundingClientRect().height > 0);
        const more = [...el.querySelectorAll(".leftcount, .more")].find(m => m.getBoundingClientRect().height > 0);
        return { shown: shown.length, more: more ? +more.textContent.replace(/\D/g, "") : 0, split: shown.filter(r => r.getClientRects().length > 1).length,
          below: shown.concat(more || []).filter(n => n.getBoundingClientRect().bottom > R.bottom + 1).length };
      });
      assert.ok(list.shown >= 1, key + ": the list shows something");
      assert.equal(list.shown + list.more, ITEMS.length, key + ": every item is shown or counted (" + JSON.stringify(list) + ")");
      assert.equal(list.split, 0, key + ": no item is split over two columns");
      assert.equal(list.below, 0, key + ": nothing sticks out under the list");

      const out = await p.evaluate(() => [...document.querySelectorAll(".slot")].flatMap(s => {
        const B = s.getBoundingClientRect();
        return [...s.querySelectorAll(".m-weather *, .m-clock .t, .m-clock .t *")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.bottom > B.bottom + 2 || r.right > B.right + 2); }).map(e => e.className + ": " + e.textContent.slice(0, 20));
      }));
      assert.deepEqual(out, [], key + ": weather and clock stay inside their boxes when the fonts arrive late");
      if (key === "athome") {      // the slanted M of AM draws past the end of its text, so the text must end a little before the edge
        const gap = await p.evaluate(() => { const a = document.querySelector(".m-clock .ap"); return parseFloat(getComputedStyle(a).paddingRight) / parseFloat(getComputedStyle(a).fontSize); });
        assert.ok(gap >= .1, "room for the slanted AM");
      } else {
        const what = await p.evaluate(() => { const w = document.querySelector(".m-next .what"); return { cut: w.scrollHeight > w.clientHeight + 2, lines: Math.round(w.clientHeight / parseFloat(getComputedStyle(w).lineHeight)) }; });
        assert.ok(!what.cut, "a long next event is shown whole");
      }
      assert.deepEqual(errs, [], "page errors");
      await ctx.close();
      console.log("✓ " + key + ": list items shown or counted, nothing split or cut, late fonts fitted");
    }
  });
})().catch(e => { console.error(e); process.exit(1); });
