// Visual Lab: a few more measured facts for the bug list (dry pill on light themes, layout export, titles-off on Plane tile).
const fs = require("node:fs"), path = require("node:path");
const { root, until, makeDataDir, startServer, runSuite, fixtures } = require("../../tests/pw-helper");
const OUT = path.resolve(process.argv[2] || path.join(root, "visual-lab-out", "bugs"));
(async () => { fs.mkdirSync(OUT, { recursive: true }); const facts = {};
await runSuite("visual-lab-more", async ({ browser, onCleanup }) => {
  const data = makeDataDir("lab-more"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
  const srv = await startServer(data); onCleanup(() => srv.stop());
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, timezoneId: "America/Denver", locale: "en-US" });
  await ctx.addInitScript("if (!location.pathname.startsWith('/tile-frame')) {\n" + fixtures + "\n}");
  await ctx.route("**/*", r => { const u = r.request().url(); return u.startsWith(srv.base) || u.startsWith("data:") || u.startsWith("blob:") ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  // 1. the "Dry for the next 12 hours" pill on a light theme
  await page.goto(srv.base + "/dash/content?preview=1&still=1&solo=weather&w=14&h=8&theme=builtin-japandi", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  facts["Dry pill on Japandi (computed)"] = await page.evaluate(() => { const p = document.querySelector(".pill.dry") || document.querySelector(".pill"); if (!p) return "no pill drawn"; const c = getComputedStyle(p); return p.className + ": background " + c.backgroundColor + ", border " + c.borderTopColor; });
  // 2. layout export: what a box keeps (text size, portrait arrangement)
  await page.goto(srv.base + "/control", { waitUntil: "load" });
  await until(() => page.evaluate(() => typeof libPack === "function" && typeof mods === "object" && mods.pages), "controls", 15000);
  facts["Layout export (libPack) keeps per-box keys"] = await page.evaluate(() => {
    const pg = JSON.parse(JSON.stringify(mods.pages.settings.items.find(p => p.id === "main")));
    const s = pg.slots[0]; s.ts = 1.25; s.p = {x:1, y:2, w:20, h:10}; s.loff = true;
    const { pkg } = libPack(pg, null, "Probe", "");
    return { slotBeforeExport: Object.keys(s).sort().join(","), boxAfterExport: Object.keys(pkg.pages[0].boxes[0]).sort().join(","), textSizeSurvives: pkg.pages[0].boxes[0].ts !== undefined };
  });
  // 3. "Titles" off: does it hide the Planes tile's heading?
  const cfg = await (await fetch(srv.base + "/config")).json();
  await page.close();
  facts["config general.titles setting present"] = JSON.stringify(Object.keys(cfg.modules.general.settings));
});
fs.writeFileSync(path.join(OUT, "facts-more.json"), JSON.stringify(facts, null, 1)); console.log(JSON.stringify(facts, null, 1)); })().catch(e => { console.error(e); process.exitCode = 1; });
