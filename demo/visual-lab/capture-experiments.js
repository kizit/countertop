// Visual Lab stage 2: renders each experiment's alternatives with the real Countertop code.
//
//   node demo/visual-lab/capture-experiments.js [outDir]       (default: visual-lab-out/experiments)
//   LAB_EXP=nexthours,typography   run only some experiments (ids from demo/visual-lab/experiments/*.js)
//
// An experiment is a module in demo/visual-lab/experiments/ with scenes (what to draw) and variants (alternatives).
// A variant is only a little CSS and/or JavaScript that is added to /tiles.js in the page (a test-only route), so the
// pictures come from the real renderer, the real tiles, the real theme engine and the same made-up demo data as the
// baseline. Nothing in tools/ is changed, so the baseline stays the baseline. Same fixed time, time zone and no network
// as capture-baseline.js; throwaway data folder.
const fs = require("node:fs");
const path = require("node:path");
const { root, until, makeDataDir, startServer, startFakeHA, runSuite, fixtures } = require("../../tests/pw-helper");
const lab = require("./lab-core");

const OUT = path.resolve(process.argv[2] || path.join(root, "visual-lab-out", "experiments"));
const ONLY = (process.env.LAB_EXP || "").split(",").filter(Boolean);
const EXPS = fs.readdirSync(path.join(__dirname, "experiments")).filter(f => /^(\d|r\d).*\.js$/.test(f)).sort()
  .map(f => require("./experiments/" + f)).filter(e => !ONLY.length || ONLY.includes(e.id));

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const mf = path.join(OUT, "manifest.json");
  const manifest = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, "utf8")) : { experiments: {} };
  Object.assign(manifest, lab.baselineInfo(), { fixedTime: lab.NOW, timeZone: lab.TZ });
  await runSuite("visual-lab-experiments", async ({ browser, onCleanup }) => {
    const data = makeDataDir("visual-lab-x");
    onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data);
    onCleanup(() => srv.stop());
    let srvHa = null;
    for (const exp of EXPS) {
      const rec = { id: exp.id, shots: [] };
      const variants = [{ id: "base", name: "Current (baseline)" }].concat(exp.variants);
      fs.mkdirSync(path.join(OUT, exp.id), { recursive: true });
      for (const scene of exp.scenes) {
        const [W, H] = scene.viewport || [1920, 1080];
        let S = srv;
        if (scene.ha) { srvHa = srvHa || await lab.startHaServer(makeDataDir, startServer, startFakeHA, onCleanup); S = srvHa; }
        if (scene.layout) await lab.installLayout(browser, srv, scene.layout, scene.prep);
        for (const v of variants) {
          const ctx = await lab.newCtx(browser, S, W, H, v, scene);
          for (const tid of scene.themes || ["dark"]) {
            const p = await ctx.newPage();
            const file = exp.id + "/" + scene.id + "." + tid + "." + v.id + ".png";
            try {
              const metrics = await lab.shoot(p, S, scene, tid, path.join(OUT, file), v);
              rec.shots.push(Object.assign({ scene: scene.id, theme: tid, variant: v.id, file }, metrics ? { metrics } : {}));
              process.stdout.write(".");
            } catch (e) { console.error("\n" + file + ": " + e.message); }
            await p.close();
          }
          await ctx.close();
        }
      }
      manifest.experiments[exp.id] = rec;
      console.log("\n" + exp.id + ": " + rec.shots.length + " pictures");
    }
  });
  fs.writeFileSync(mf, JSON.stringify(manifest, null, 1));
  console.log("wrote " + OUT);
}
main().catch(e => { console.error(e); process.exitCode = 1; });
