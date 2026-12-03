// Living Ambient starter: pictures of its three states (calm, the morning agenda, an event about to start) in each tile style family
// and in the dark and a light theme (run by hand, not part of CI). Usage: SHOTS_OUT=/some/dir node tests/ambient-shots.js
const fs = require("node:fs");
const path = require("node:path");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");
const OUT = process.env.SHOTS_OUT || path.join(__dirname, "..", "test-results", "ambient-shots");
fs.mkdirSync(OUT, { recursive: true });
const STATES = {
  calm: { at: "19:10", events: [] },
  morning: { at: "07:30", events: ["Dentist|10:30", "School drop-off|8:15", "Team meeting|13:00"] },
  event: { at: "17:20", events: ["Soccer practice|17:45"] },
};
(async () => {
  await runSuite("ambient-shots", async ({ openContext, watchErrors, onCleanup }) => {
    const srv = await startServer(makeDataDir("ambient-shots", {})); onCleanup(() => srv.stop());
    for (const [theme, label] of [["", "dark"], ["builtin-light", "light"]]) {
      const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, realSaves: true, label: "amb" + label });
      const ctl = await ctx.newPage(); const errs = []; watchErrors(ctl, errs, { prefix: "ctl" });
      await ctl.goto(srv.base + "/control");
      await until(() => ctl.evaluate(() => typeof installStarter === "function" && !!mods.tiles && typeof LIB !== "undefined"), "Controls");
      await ctl.evaluate(() => { installStarter("ambient", true, true); save(true); }); await ctl.waitForTimeout(2500);
      for (const [state, S] of Object.entries(STATES)) for (const fam of ["Standard", "Editorial", "Instrument"]) {
        const p = await ctx.newPage(); watchErrors(p, errs, { prefix: "dash" });
        const [h, m] = S.at.split(":").map(Number); await p.clock.setFixedTime(new Date(new Date().setHours(h, m, 0, 0)));
        await p.goto(srv.base + "/dash/content?still=1" + (theme ? "&theme=" + theme : ""));
        await until(() => p.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length), "dash", 15000);
        await p.evaluate(async ([f, S]) => {
          const t = ([x, hm]) => { const [a, b] = hm.split(":").map(Number), d = new Date(); d.setHours(a, b, 0, 0); return { summary: x, start: d.toISOString(), cal: "x", color: "#7cb7ff" }; };
          STATE.events = S.events.map(e => t(e.split("|"))); if (S.rain) STATE.rain = STATE.rain || "";
          THEMEV.tileStyle = f; document.documentElement.dataset.family = f.toLowerCase();
          Object.keys(MODULES).forEach(id => render(id)); await new Promise(r => setTimeout(r, 1500)); if (typeof stackTick === "function") stackTick(); Object.keys(MODULES).forEach(id => render(id));
          await new Promise(r => setTimeout(r, 600));
        }, [fam, S]);
        const why = await p.evaluate(() => [...document.querySelectorAll(".slot.stack")].map(d => d.dataset.why + ":" + (d._cur || "")).join(","));
        await p.screenshot({ path: path.join(OUT, `${label}-${state}-${fam.toLowerCase()}.png`) });
        console.log(label, state, fam, why); await p.close();
      }
      console.log("errors", errs);
    }
  });
})();
