// Renders Forecast, Countdown, Next event and Clock in each tile style family at several box shapes and saves screenshots (run by hand, not part of CI).
// Usage: SHOTS_OUT=/some/dir node tests/styles-shots.js   (TYPES=clock,... picks tiles; MODE=Light draws on a light background)
const fs = require("node:fs");
const path = require("node:path");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");
const OUT = process.env.SHOTS_OUT || path.join(__dirname, "..", "test-results", "styles-shots");
// Next event is drawn in several situations: a start hours away, one that is close (the emphasized state), a long title and place, (an empty tile is hidden by the dashboard itself)
const NE = {
  later: () => [{ summary: "Dentist", start: new Date(Date.now() + 4 * 3600e3).toISOString(), color: "#7cb7ff" }],
  soon: () => [{ summary: "Soccer practice", start: new Date(Date.now() + 12 * 60e3).toISOString(), location: "Riverside Park", color: "#ffd166" }],
  long: () => [{ summary: "Parent-teacher conference with Ms. Alvarez about the spring reading program", start: new Date(Date.now() + 26 * 3600e3).toISOString(), location: "Lincoln Elementary School, Room 214" }],
};
const SCEN = process.env.SCEN ? process.env.SCEN.split(",") : Object.keys(NE);
const SM = {
  day: () => { const n = Date.now(); return { current: { is_day: 1 }, daily: { sunrise: [new Date(n - 5 * 3600e3).toISOString(), new Date(n + 19 * 3600e3).toISOString()], sunset: [new Date(n + 4.4 * 3600e3).toISOString(), new Date(n + 28.4 * 3600e3).toISOString()] } }; },
  night: () => { const n = Date.now(); return { current: { is_day: 0 }, daily: { sunrise: [new Date(n - 14 * 3600e3).toISOString(), new Date(n + 6.25 * 3600e3).toISOString()], sunset: [new Date(n - 3 * 3600e3).toISOString(), new Date(n + 21 * 3600e3).toISOString()] } }; },
};
const TYPES = process.env.TYPES ? process.env.TYPES.split(",") : ["forecast", "countdown", "nextevent", "sunmoon", "weather", "nightclock", "clock"];
const SHAPES = { small: [8, 10], usual: null, large: [24, 20], wide: [24, 8], tall: [8, 24] };
const THEME = process.env.THEME || "";
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  await runSuite("styles-shots", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("shots", process.env.MODE === "Light" ? { setup(dir, cfg) { const L = cfg.modules.look.settings; L.use = ""; L.rules = []; L.bg = "Gradient"; L.gradient = "Mist"; L.mode = "Light"; L.fx = "Off"; } } : {}); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "shots" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "shots" });
    const report = [];
    const jobs = [];
    for (const type of TYPES) for (const [shape, sz0] of Object.entries(SHAPES)) {
      const fams = type === "nightclock" ? ["Soft gray", "Red StandBy"] : ["Standard", "Editorial", "Instrument"];
      for (const fam of fams) {
        const scs = type === "nextevent" ? SCEN : type === "sunmoon" ? Object.keys(SM) : [""];
        for (const sc of scs) jobs.push([type, shape, sz0, fam, sc]);
      }
    }
    for (const [type, shape, sz0, fam, sc] of jobs) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=" + type + (sz0 ? "&w=" + sz0[0] + "&h=" + sz0[1] : "") + (THEME ? "&theme=" + encodeURIComponent(THEME) : "") + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type]:not(.tc)")?.clientWidth), type, 10000);
      await page.waitForTimeout(300);
      const info = await page.evaluate(async ([fam, type, evs, wx]) => {
        if (evs) STATE.events = JSON.parse(evs).map(e => Object.assign(e, { cal: "x" })).filter(e => !isNaN(evDate(e)));
        if (wx) STATE.wx = JSON.parse(wx);
        const m = Object.values(MODULES).find(x => x.type === type);
        if (type === "nightclock") { document.body.classList.add("night"); m.s.style = fam; }
        else { THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); }
        render(m.id); await new Promise(r => setTimeout(r, 150)); render(m.id); await new Promise(r => setTimeout(r, 150));      // drawn twice: the second is the next tick
        const c = document.querySelector("[data-type=" + type + "]:not(.tc)"), r = c.getBoundingClientRect();
        const rows = c.querySelectorAll(".fr").length, over = c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1;
        const vis = [...c.querySelectorAll(".fr")].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom <= r.bottom + 1 && b.right <= r.right + 1; }).length;
        return { style: styleOf(m), box: Math.round(r.width) + "x" + Math.round(r.height), rows, vis, over, cls: c.className };
      }, [fam, type, type === "nextevent" && sc ? JSON.stringify(NE[sc]()) : "", type === "sunmoon" && sc ? JSON.stringify(SM[sc]()) : ""]);
      const el = await page.$("[data-type=" + type + "]:not(.tc)");
      await el.screenshot({ path: path.join(OUT, type + (sc ? "-" + sc : "") + "-" + shape + "-" + fam.toLowerCase().replace(/\s+/g, "-") + ".png") });
      report.push([type, sc, shape, fam, JSON.stringify(info)].join(" | "));
    }
    fs.writeFileSync(path.join(OUT, "report.txt"), report.join("\n") + "\nerrors: " + JSON.stringify(errors) + "\n");
    console.log(report.join("\n")); console.log("errors", errors);
  });
})();
