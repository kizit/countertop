// Weather now (Report, Gauge) and Night clock (Red StandBy) styles in Chromium:
//   - Weather Follow theme gives Classic under Standard, Report under Editorial, Gauge under Instrument
//   - Existing explicit styles (Compact, etc.) and saved Tile Designer designs keep winning
//   - Part toggles (icon, cond, hilo, air, sun, rain) are respected in Report and Gauge; data-part attributes remain
//   - Night clock Follow theme stays Soft gray in every family; Red StandBy is explicit-only, hides moon/temp/rain,
//     keeps next event, and meets 4.5:1 contrast on the black night-page background
//   - No overflow across small, usual, large, wide and tall boxes, in dark and light themes
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/weather-night-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("weather-night-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("wxnight"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "wxnight" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "wxnight" });

    const shapes = [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]];

    // 1. Weather across all 5 shapes
    for (const [shape, size] of shapes) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=weather" + size + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=weather]:not(.tc)")?.clientWidth), "weather " + shape, 10000);
      const r = await page.evaluate(async () => {
        const m = Object.values(MODULES).find(x => x.type === "weather"), out = {};
        const draw = async (fam) => {
          THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); render(m.id); await new Promise(res => setTimeout(res, 150));
          const c = document.querySelector("[data-type=weather]:not(.tc)"), w = c.firstElementChild;
          return {
            style: styleOf(m), cls: w ? w.className : "", html: c.innerHTML, text: c.textContent,
            dwArc: !!c.querySelector("svg.dw.arc"),
            parts: [...c.querySelectorAll("[data-part]")].map(e => e.dataset.part),
            over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1,
          };
        };
        out.saved = m.s.style;
        out.classic = await draw("Standard");
        out.report = await draw("Editorial");
        out.gauge = await draw("Instrument");
        // Explicit saved style beats theme family
        m.s.style = "Compact"; out.explicitCompact = await draw("Instrument");
        m.s.style = "Report"; out.explicitReport = await draw("Standard");
        m.s.style = out.saved;
        // Part toggles respected in Report and Gauge
        m.s.icon = false; m.s.air = false; m.s.sun = false; m.s.rain = false;
        out.reportOff = await draw("Editorial");
        out.gaugeOff = await draw("Instrument");
        m.s.icon = true; m.s.air = true; m.s.sun = true; m.s.rain = true;
        // Missing weather -> existing loading/setup message
        const oldWx = STATE.wx; STATE.wx = null;
        out.empty = await draw("Instrument");
        STATE.wx = oldWx;
        return out;
      });
      assert.equal(r.saved, "Follow theme", shape + ": weather default is Follow theme");
      assert.equal(r.classic.style, "Classic");
      assert.match(r.classic.cls, /ws-classic/, shape + ": Standard resolves to ws-classic");
      assert.match(r.classic.html, /<div class="row">/, shape + ": Classic keeps usual markup");

      assert.equal(r.report.style, "Report");
      assert.match(r.report.cls, /ws-report/, shape + ": Editorial resolves to ws-report");
      assert.ok(r.report.parts.includes("temp") && r.report.parts.includes("cond") && r.report.parts.includes("hilo"), shape + ": Report keeps data-part attributes");
      assert.equal(r.report.over, false, shape + ": Report does not overflow");

      assert.equal(r.gauge.style, "Gauge");
      assert.match(r.gauge.cls, /ws-gauge/, shape + ": Instrument resolves to ws-gauge");
      assert.ok(r.gauge.dwArc, shape + ": Gauge draws shared draw.arc");
      assert.ok(r.gauge.parts.includes("temp") && r.gauge.parts.includes("hilo"), shape + ": Gauge keeps data-part attributes");
      assert.equal(r.gauge.over, false, shape + ": Gauge does not overflow");

      assert.equal(r.explicitCompact.style, "Compact", shape + ": explicit Compact beats Instrument");
      assert.equal(r.explicitReport.style, "Report", shape + ": explicit Report beats Standard");

      for (const k of ["icon", "air", "sun", "rain"]) {
        assert.ok(!r.reportOff.parts.includes(k), shape + ": Report hides " + k + " when toggled off");
        assert.ok(!r.gaugeOff.parts.includes(k), shape + ": Gauge hides " + k + " when toggled off");
      }
      assert.match(r.empty.text, /Loading weather|Set your location/, shape + ": empty weather message kept");
    }

    // 2. Weather on Light theme (Report and Gauge contrast + no overflow)
    await page.goto(srv.base + "/dash/content?preview=1&solo=weather&theme=builtin-light&still=1", { waitUntil: "load" });
    await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=weather]:not(.tc)")?.clientWidth), "weather light", 10000);
    const wxLight = await page.evaluate(async () => {
      const m = Object.values(MODULES).find(x => x.type === "weather"), out = {};
      const parse = s => (s.match(/[\d.]+/g) || [0, 0, 0, 1]).map(Number);
      const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
      const over = (fg, bg) => { const a = fg[3] == null ? 1 : fg[3]; return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a)]; };
      const bg = parse(getComputedStyle(document.body).backgroundColor);
      for (const fam of ["Editorial", "Instrument"]) {
        THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); render(m.id); await new Promise(res => setTimeout(res, 150));
        const c = document.querySelector("[data-type=weather]:not(.tc)");
        const tt = over(parse(getComputedStyle(c.querySelector(".tt")).color), bg);
        out[fam] = { over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1, ttR: ratio(tt, bg) };
      }
      return { isLight: document.documentElement.classList.contains("light"), out };
    });
    assert.equal(wxLight.isLight, true, "Light theme applied for weather");
    for (const fam of ["Editorial", "Instrument"]) {
      assert.equal(wxLight.out[fam].over, false, "light weather " + fam + " does not overflow");
      assert.ok(wxLight.out[fam].ttR >= 4.5, "light weather " + fam + " temp contrast >= 4.5 (got " + wxLight.out[fam].ttR.toFixed(2) + ")");
    }

    // 3. Night clock across all 5 shapes + contrast on black night background
    for (const [shape, size] of shapes) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=nightclock" + size + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=nightclock]:not(.tc)")?.clientWidth), "nightclock " + shape, 10000);
      const r = await page.evaluate(async () => {
        const m = Object.values(MODULES).find(x => x.type === "nightclock"), out = {};
        document.body.classList.add("night");
        STATE.events = [{ summary: "Dentist", start: new Date(Date.now() + 3 * 3600e3).toISOString(), cal: "x" }];
        const parse = s => (s.match(/[\d.]+/g) || [0, 0, 0, 1]).map(Number);
        const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
        const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
        const draw = async (fam) => {
          THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); render(m.id); await new Promise(res => setTimeout(res, 150));
          const c = document.querySelector("[data-type=nightclock]:not(.tc)"), box = c.firstElementChild;
          const t = box.querySelector(".t"), a = box.querySelector(".a"), b = box.querySelector(".b");
          const bg = parse(getComputedStyle(document.body).backgroundColor);
          return {
            style: styleOf(m), cls: box.className,
            tText: t.textContent, aText: a.textContent, aDisp: getComputedStyle(a).display, bText: b.textContent,
            tRatio: ratio(parse(getComputedStyle(t).color), bg), bRatio: ratio(parse(getComputedStyle(b).color), bg),
            tColor: getComputedStyle(t).color,
            over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1,
          };
        };
        out.saved = m.s.style;
        out.std = await draw("Standard");
        out.ed = await draw("Editorial");
        out.inst = await draw("Instrument");
        m.s.style = "Red StandBy"; out.red = await draw("Standard");
        m.s.style = out.saved;
        out.partsCount = m.parts().length;
        return out;
      });
      assert.equal(r.saved, "Follow theme", shape + ": nightclock default is Follow theme");
      assert.equal(r.std.style, "Soft gray");
      assert.equal(r.ed.style, "Soft gray", shape + ": Editorial stays Soft gray (Red StandBy is explicit-only)");
      assert.equal(r.inst.style, "Soft gray", shape + ": Instrument stays Soft gray (Red StandBy is explicit-only)");
      assert.doesNotMatch(r.std.cls, /ns-red/, shape + ": Soft gray has no ns-red class");
      assert.ok(r.std.aText.length > 0, shape + ": Soft gray keeps moon/temp line");

      assert.equal(r.red.style, "Red StandBy");
      assert.match(r.red.cls, /ns-red/, shape + ": Red StandBy sets ns-red");
      assert.equal(r.red.aDisp, "none", shape + ": Red StandBy hides moon/temp/rain line");
      assert.match(r.red.bText, /Dentist/, shape + ": Red StandBy keeps next event line");
      assert.ok(r.red.tRatio >= 4.5, shape + ": Red StandBy time contrast >= 4.5 on black (got " + r.red.tRatio.toFixed(2) + ")");
      assert.ok(r.red.bRatio >= 4.5, shape + ": Red StandBy next event contrast >= 4.5 on black (got " + r.red.bRatio.toFixed(2) + ")");
      assert.equal(r.red.over, false, shape + ": Red StandBy does not overflow");
      assert.equal(r.partsCount, 3, shape + ": parts() still returns 3 parts for Tile Designer");
    }

    assert.deepEqual(errors, [], "no script errors");
    console.log("weather-night-styles-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
