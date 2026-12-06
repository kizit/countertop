// At Home starter: pictures of the layout at 1920x1080 and 1280x800 at three times of day, with and without Home Assistant
// (run by hand, not part of CI). Usage: SHOTS_OUT=/some/dir node tests/athome-shots.js
const fs = require("node:fs");
const path = require("node:path");
const { until, makeDataDir, startServer, startFakeHA, runSuite } = require("./pw-helper");
const OUT = process.env.SHOTS_OUT || path.join(__dirname, "..", "test-results", "athome-shots");
fs.mkdirSync(OUT, { recursive: true });
const TIMES = { morning: "09:24", afternoon: "14:10", evening: "18:40" };
const SIZES = { pc: [1920, 1080], echo: [1280, 800] };
(async () => {
  await runSuite("athome-shots", async ({ openContext, watchErrors, onCleanup }) => {
    const ha = await startFakeHA({ extras: true }); onCleanup(() => ha.stop());
    for (const withHA of [false, true]) {
      const data = makeDataDir("athome", { setup(dir) {
        const sf = path.join(dir, "sources.json"), s = JSON.parse(fs.readFileSync(sf, "utf8"));
        s.lists = [{ id: "groc", name: "Grocery", kind: "This dashboard" }, { id: "chores", name: "Today's routine", kind: "This dashboard", daily: true }];
        if (withHA) s.homeassistant = [{ id: "ha1", name: "Home", url: ha.url, token: "countertop-test" }];
        fs.writeFileSync(sf, JSON.stringify(s));
        const today = new Date().toISOString().slice(0, 10), it = (t, d) => ({ id: t.replace(/\W/g, "").toLowerCase(), text: t, done: !!d });
        fs.writeFileSync(path.join(dir, "lists.json"), JSON.stringify({
          groc: { date: today, items: [it("Milk", 1), it("Eggs", 1), it("Sourdough bread"), it("Coffee beans"), it("Bananas"), it("Spinach"), it("Greek yogurt"), it("Chicken thighs"), it("Sparkling water"), it("Parmesan")] },
          chores: { date: today, items: [it("Pack lunches", 1), it("Feed the dog", 1), it("Water the plants"), it("Take out the recycling"), it("Fold the laundry"), it("Practice piano")] } }));
      } });
      onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
      const srv = await startServer(data); onCleanup(() => srv.stop());
      let first = true;
      for (const [size, [w, h]] of Object.entries(SIZES)) {
        const ctx = await openContext({ base: srv.base, viewport: { width: w, height: h }, useFixtures: true, realSaves: true, label: "ah" + size });
        const errs = [];
        await ctx.route(u => /\/demo-food\//.test(new URL(u).pathname), r => r.fulfill({ contentType: "image/jpeg", body: fs.readFileSync(path.join(__dirname, "..", "demo", "fixtures", "food", new URL(r.request().url()).pathname.split("/").pop())) }));
        if (first) {
          const ctl = await ctx.newPage(); watchErrors(ctl, errs, { prefix: "ctl" });
          await ctl.goto(srv.base + "/control");
          await until(() => ctl.evaluate(() => typeof installStarter === "function" && !!mods.tiles && typeof LIB !== "undefined"), "Controls");
          await ctl.evaluate(HA => { installStarter("athome", true, true); if (HA) tileList().filter(t => t.type === "ha").forEach(t => { t.settings.src = "ha1"; t.settings.entities = ["lock.front_door", "cover.garage", "light.kitchen", "light.porch", "climate.living_room"]; }); save(true); }, withHA); await ctl.waitForTimeout(2500); await ctl.close(); first = false;
        }
        for (const [state, at] of Object.entries(TIMES)) {
          const p = await ctx.newPage(); watchErrors(p, errs, { prefix: "dash" });
          const [hh, mm] = at.split(":").map(Number); await p.clock.setFixedTime(new Date(new Date().setHours(hh, mm, 0, 0)));
          await p.goto(srv.base + "/dash/content?still=1"); 
          await until(() => p.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length), "dash", 15000);
          await p.addStyleTag({ content: "#hint,#gear{display:none!important}" });
          await p.waitForTimeout(2500);
          await p.screenshot({ path: path.join(OUT, `${withHA ? "ha" : "noha"}-${size}-${state}.png`) });
          console.log(withHA ? "ha" : "noha", size, state); await p.close();
        }
        console.log("errors", errs);
      }
    }
  });
})();
