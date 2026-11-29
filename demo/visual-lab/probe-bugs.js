// Visual Lab: evidence for the objective bug list. Renders the affected tiles with the demo data at a fixed time and
// writes pictures plus a small JSON of measured facts (blank buttons, missing calendar colors, text contrast).
//   node demo/visual-lab/probe-bugs.js [outDir]
const fs = require("node:fs");
const path = require("node:path");
const { root, until, makeDataDir, startServer, runSuite, fixtures } = require("../../tests/pw-helper");
const OUT = path.resolve(process.argv[2] || path.join(root, "visual-lab-out", "bugs"));
const NOW = "2026-11-19T09:24:00-07:00", TZ = "America/Denver";

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const facts = {};
  for (const emoji of ["Emoji", "No emoji", "Simple symbols"]) {
    await runSuite("visual-lab-bugs", async ({ browser, onCleanup }) => {
      const data = makeDataDir("lab-bugs", { setup: (dir, cfg) => { cfg.modules.general.settings.emoji = emoji; } });
      onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
      const srv = await startServer(data); onCleanup(() => srv.stop());
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, timezoneId: TZ, locale: "en-US" });
      await ctx.addInitScript("if (!location.pathname.startsWith('/tile-frame')) {\nwindow.__DEMO_TIME = " + JSON.stringify(new Date(NOW).toISOString()) + ";\n" + fixtures + "\n}");
      await ctx.route("**/*", r => { const u = r.request().url(); return u.startsWith(srv.base) || u.startsWith("data:") || u.startsWith("blob:") ? r.continue() : r.abort(); });
      await ctx.clock.setFixedTime(new Date(NOW));
      const page = await ctx.newPage();
      const shot = async (name, q, sel) => {
        await page.goto(srv.base + "/dash/content?preview=1&still=1&" + q, { waitUntil: "load" });
        await page.addStyleTag({ content: "#hint,#gear,#dots{display:none!important}" });
        await page.waitForTimeout(1200);
        const box = await page.evaluate(s => { const c = document.querySelector(s || "[data-type]:not(.tc)"); const r = ((c && c.parentNode) || document.body).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
        await page.screenshot({ path: path.join(OUT, name + ".png"), clip: { x: Math.max(0, box.x - 10), y: Math.max(0, box.y - 10), width: Math.min(1920, box.w + 20), height: Math.min(1080, box.h + 20) } });
      };
      const tag = emoji.toLowerCase().replace(/ /g, "-");
      // functional icons when decorative emoji are off
      for (const [type, w, h] of [["ha", 14, 14], ["hasensor", 14, 12], ["planes", 16, 12], ["iss", 14, 12], ["sunmoon", 12, 8], ["weather", 12, 8]]) {
        await shot("icons-" + tag + "-" + type, "solo=" + type + "&w=" + w + "&h=" + h + "&theme=builtin-dark");
        if (tag !== "emoji") facts["blank-buttons " + tag + " " + type] = await page.evaluate(() =>
          [...document.querySelectorAll("[data-type] .cbtn,[data-type] button,[data-type] .chip,[data-type] .step button,[data-type] .iss,[data-type] .ic")]
            .filter(b => !b.textContent.trim() && !b.querySelector("svg,img")).map(b => b.className || b.tagName).slice(0, 8));
        if (type === "sunmoon") facts["sunmoon text " + tag] = await page.evaluate(() => document.querySelector(".rs") && document.querySelector(".rs").innerText.replace(/\n/g, " | "));
      }
    });
  }
  // light themes
  await runSuite("visual-lab-bugs", async ({ browser, onCleanup }) => {
    const data = makeDataDir("lab-bugs"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, timezoneId: TZ, locale: "en-US" });
    await ctx.addInitScript("if (!location.pathname.startsWith('/tile-frame')) {\nwindow.__DEMO_TIME = " + JSON.stringify(new Date(NOW).toISOString()) + ";\n" + fixtures + "\n}");
    await ctx.route("**/*", r => { const u = r.request().url(); return u.startsWith(srv.base) || u.startsWith("data:") || u.startsWith("blob:") ? r.continue() : r.abort(); });
    await ctx.clock.setFixedTime(new Date(NOW));
    const page = await ctx.newPage();
    for (const th of ["light", "japandi", "newspaper"]) {
      for (const [type, w, h] of [["list", 12, 12], ["ha", 14, 14], ["hasensor", 14, 12], ["image", 14, 10], ["sunmoon", 12, 8], ["stocks", 12, 10], ["tempo", 14, 10], ["weather", 24, 10], ["nexthours", 40, 12], ["week", 48, 12], ["month", 24, 20]]) {
        await page.goto(srv.base + "/dash/content?preview=1&still=1&solo=" + type + "&w=" + w + "&h=" + h + "&theme=builtin-" + th, { waitUntil: "load" });
        await page.addStyleTag({ content: "#hint,#gear,#dots{display:none!important}" });
        await page.waitForTimeout(1200);
        const box = await page.evaluate(() => { const c = document.querySelector("[data-type]:not(.tc)"); const r = ((c && c.parentNode) || document.body).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
        await page.screenshot({ path: path.join(OUT, "light-" + th + "-" + type + ".png"), clip: { x: Math.max(0, box.x - 10), y: Math.max(0, box.y - 10), width: Math.min(1920, box.w + 20), height: Math.min(1080, box.h + 20) } });
        if (th === "light" && type === "nexthours") facts["nexthours stage background (light theme)"] = await page.evaluate(() => getComputedStyle(document.querySelector("[data-type=nexthours]")).backgroundColor);
        if (th === "japandi" && type === "weather") facts["weather .pill.dry background (Japandi)"] = await page.evaluate(() => { const p = document.querySelector(".pill.dry"); return p ? getComputedStyle(p).backgroundColor + " border " + getComputedStyle(p).borderTopColor : "no dry pill in this data"; });
        if (th === "light" && type === "week") facts["week event color uses calendar color"] = await page.evaluate(() => [...document.querySelectorAll(".day .ev")].slice(0, 6).map(e => getComputedStyle(e).borderLeftColor));
      }
    }
  });
  fs.writeFileSync(path.join(OUT, "facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts, null, 1));
}
main().catch(e => { console.error(e); process.exitCode = 1; });
