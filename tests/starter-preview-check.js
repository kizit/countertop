// The layout gallery: every layout it lists has its picture, and the live preview of At Home with Home Assistant set up (no devices picked yet)
// shows the routine list apart from the grocery list, falls back from the Home box to the next tile, and makes no list just for looking.
// Run with: node tests/starter-preview-check.js
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { until, makeDataDir, startServer, startFakeHA, runSuite } = require("./pw-helper");

(async () => {
  await runSuite("starter-preview-check", async ({ openContext, watchErrors, onCleanup }) => {
    const ha = await startFakeHA({ extras: true }); onCleanup(() => ha.stop());
    const data = makeDataDir("starter-preview", { setup(dir) {
      const sf = path.join(dir, "sources.json"), s = JSON.parse(fs.readFileSync(sf, "utf8"));
      s.homeassistant = [{ id: "ha1", name: "Home", url: ha.url, token: "countertop-test" }];
      fs.writeFileSync(sf, JSON.stringify(s));
    } });
    onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: false, label: "preview" });
    const errs = [];
    const ctl = await ctx.newPage(); watchErrors(ctl, errs, { prefix: "ctl" });
    await ctl.goto(srv.base + "/control");
    await until(() => ctl.evaluate(() => typeof libOpen === "function" && typeof LIB !== "undefined" && !!mods.tiles), "Controls");

    // every premade dashboard layout has a picture the server serves
    const ids = await ctl.evaluate(() => Object.entries(STARTERS).filter(([, s]) => !s.grid && !s.full).map(([k]) => k));
    for (const id of ids) {
      const r = await fetch(srv.base + "/starters/" + id + ".jpg"); await r.arrayBuffer();
      assert.ok(r.ok && (r.headers.get("content-type") || "").includes("image/jpeg"), id + ": starter picture is served");
    }
    console.log("✓ " + ids.length + " dashboard layouts all have their picture");

    const listsBefore = JSON.stringify((await (await fetch(srv.base + "/sources")).json()).lists);
    await ctl.evaluate(() => { libOpen("layouts"); libGo("layouts", "athome"); });
    const frame = await until(async () => { const f = ctl.frames().find(x => /trial=/.test(x.url())); return f && (await f.evaluate(() => document.querySelectorAll("[data-mod]").length > 6)) ? f : null; }, "preview frame", 20000);
    await ctl.waitForTimeout(2500);
    const txt = await frame.evaluate(() => [...document.querySelectorAll("[data-mod]")].map(e => e.textContent.replace(/\s+/g, " ").trim()));
    assert.ok(!txt.some(t => /Pick what to show/.test(t)), "the Home box moves on while no devices are picked");
    const routine = txt.find(t => /Today's routine/i.test(t)) || "";
    assert.ok(routine, "the routine box is there");
    assert.ok(!/from Reminders|Milk|Eggs|Grocery/i.test(routine.replace(/Today's routine/i, "")), "the routine box doesn't show another list's items: " + routine);
    assert.equal(JSON.stringify((await (await fetch(srv.base + "/sources")).json()).lists), listsBefore, "previewing makes no list");
    console.log("✓ At Home preview: routine kept apart, Home box falls back, no list created");
    assert.deepEqual(errs, [], "no errors");
  });
})();
