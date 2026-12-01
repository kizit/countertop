// Sun & moon's styles in the dashboard, in Chromium (tools/tiles/sunmoon.js):
//   - Follow theme gives Classic (today's look) under Standard and Editorial, Solar arc under Instrument; an explicit style wins
//   - Classic is drawn exactly as before (no style classes, the usual markup)
//   - Solar arc draws the shared open arc with a sun marker by day ("daylight left") and a moon marker at night ("until sunrise")
//   - Polar day/night (no sunrise/sunset) and missing/loading weather states draw sensible output
//   - No overflow across small, usual, large, wide/shallow and tall/narrow boxes, in dark and light themes
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/sunmoon-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("sunmoon-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("sunmoon"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "sunmoon" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "sunmoon" });

    const shapes = [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]];
    const out = {};
    for (const [shape, size] of shapes) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=sunmoon" + size + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=sunmoon]:not(.tc)")?.clientWidth), shape, 10000);
      out[shape] = await page.evaluate(async () => {
        const m = Object.values(MODULES).find(x => x.type === "sunmoon"), r = {};
        const setDay = (hAgoRise, hLeftSet) => {
          const now = Date.now(), rise = new Date(now - hAgoRise * 3600e3), set = new Date(now + hLeftSet * 3600e3);
          const rise2 = new Date(rise.getTime() + 86400e3 - 60e3), set2 = new Date(set.getTime() + 86400e3 + 60e3);
          STATE.wx = { current: { is_day: hAgoRise > 0 && hLeftSet > 0 ? 1 : 0 }, daily: { sunrise: [rise.toISOString(), rise2.toISOString()], sunset: [set.toISOString(), set2.toISOString()] } };
        };
        const draw = async (fam) => {
          THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); render(m.id); await new Promise(res => setTimeout(res, 180));
          const c = document.querySelector("[data-type=sunmoon]:not(.tc)");
          return {
            style: styleOf(m), cls: c.className, text: c.textContent, html: c.innerHTML,
            dwArc: !!c.querySelector("svg.dw.arc"), sunMk: !!c.querySelector("circle.sa-mk"), moonMk: !!c.querySelector("path.sa-mk"),
            over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1,
          };
        };
        r.saved = m.s.style;
        setDay(5, 4);
        r.classic = await draw("Standard");
        r.editorial = await draw("Editorial");
        r.day = await draw("Instrument");
        // Night: sunrise was 14h ago, sunset was 3h ago
        setDay(14, -3);
        r.night = await draw("Instrument");
        // Polar day and polar night (missing sunrise/sunset)
        STATE.wx = { current: { is_day: 1 }, daily: { sunrise: [], sunset: [] } };
        r.polarDay = await draw("Instrument");
        STATE.wx = { current: { is_day: 0 }, daily: { sunrise: [null], sunset: [null] } };
        r.polarNight = await draw("Instrument");
        // Missing weather -> empty/loading message
        STATE.wx = null; STATE.noLoc = false;
        r.loading = await draw("Instrument");
        STATE.noLoc = true;
        r.noLoc = await draw("Instrument");
        STATE.noLoc = false;
        // Explicit style beats theme family
        setDay(5, 4);
        m.s.style = "Solar arc"; r.explicitArc = await draw("Standard");
        m.s.style = "Classic"; r.explicitClassic = await draw("Instrument");
        m.s.style = r.saved;
        return r;
      });
    }

    for (const [shape, r] of Object.entries(out)) {
      assert.equal(r.saved, "Follow theme", shape + ": saved style stays Follow theme");
      assert.equal(r.classic.style, "Classic");
      assert.doesNotMatch(r.classic.cls, /ss-arc|ss-night/, shape + ": Classic has no Solar arc classes");
      assert.match(r.classic.html, /<div class="arc"[^>]*><svg viewBox="0 0 300 96"/, shape + ": Classic keeps the usual arc markup");
      assert.match(r.classic.html, /<div class="rs"[^>]*data-keep/, shape + ": Classic keeps the usual rise/set markup");
      assert.equal(r.editorial.style, "Classic", shape + ": Editorial falls back to Classic");

      assert.equal(r.day.style, "Solar arc");
      assert.match(r.day.cls, /ss-arc/);
      assert.doesNotMatch(r.day.cls, /ss-night/);
      assert.ok(r.day.dwArc, shape + ": Solar arc uses shared draw.arc");
      assert.ok(r.day.sunMk && !r.day.moonMk, shape + ": day draws sun circle marker");
      assert.match(r.day.text, /daylight left/, shape + ": day shows daylight left");
      assert.match(r.day.text, /Sunrise/, shape + ": day keeps Sunrise");
      assert.match(r.day.text, /Sunset/, shape + ": day keeps Sunset");
      assert.equal(r.day.over, false, shape + ": day does not overflow");

      assert.equal(r.night.style, "Solar arc");
      assert.match(r.night.cls, /ss-night/);
      assert.ok(r.night.dwArc && r.night.moonMk && !r.night.sunMk, shape + ": night draws crescent moon marker");
      assert.match(r.night.text, /until sunrise/, shape + ": night shows until sunrise");
      assert.equal(r.night.over, false, shape + ": night does not overflow");

      assert.match(r.polarDay.text, /Polar day/, shape + ": polar day renders sensibly");
      assert.equal(r.polarDay.over, false, shape + ": polar day does not overflow");
      assert.match(r.polarNight.text, /Polar night/, shape + ": polar night renders sensibly");
      assert.equal(r.polarNight.over, false, shape + ": polar night does not overflow");

      assert.match(r.loading.text, /Loading/, shape + ": missing wx shows Loading");
      assert.match(r.noLoc.text, /Set your location/, shape + ": noLoc shows Setup message");

      assert.equal(r.explicitArc.style, "Solar arc", shape + ": explicit Solar arc beats Standard");
      assert.equal(r.explicitClassic.style, "Classic", shape + ": explicit Classic beats Instrument");
    }

    // Light theme contrast check for Solar arc text
    await page.goto(srv.base + "/dash/content?preview=1&solo=sunmoon&theme=builtin-light&still=1", { waitUntil: "load" });
    await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=sunmoon]:not(.tc)")?.clientWidth), "light", 10000);
    const light = await page.evaluate(async () => {
      const m = Object.values(MODULES).find(x => x.type === "sunmoon");
      THEMEV.tileStyle = "Instrument"; document.documentElement.dataset.family = "instrument";
      render(m.id); await new Promise(res => setTimeout(res, 180));
      const c = document.querySelector("[data-type=sunmoon]:not(.tc)");
      const parse = s => (s.match(/[\d.]+/g) || [0, 0, 0, 1]).map(Number);
      const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
      const over = (fg, bg) => { const a = fg[3] == null ? 1 : fg[3]; return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a)]; };
      const pageBg = parse(getComputedStyle(document.body).backgroundColor);
      const bg = over(parse(getComputedStyle(c).backgroundColor), pageBg);
      const val = over(parse(getComputedStyle(c.querySelector(".sa-val")).color), bg);
      const lbl = over(parse(getComputedStyle(c.querySelector(".sa-lbl")).color), bg);
      return { isLight: document.documentElement.classList.contains("light"), over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1, valR: ratio(val, bg), lblR: ratio(lbl, bg) };
    });
    assert.equal(light.isLight, true, "Light theme actually applied");
    assert.equal(light.over, false, "light theme Solar arc does not overflow");
    assert.ok(light.valR >= 4.5, "light theme Solar arc value contrast >= 4.5 (got " + light.valR.toFixed(2) + ")");
    assert.ok(light.lblR >= 4.5, "light theme Solar arc label contrast >= 4.5 (got " + light.lblR.toFixed(2) + ")");

    assert.deepEqual(errors, [], "no script errors");
    console.log("sunmoon-styles-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
