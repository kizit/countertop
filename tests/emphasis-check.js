// In-tile alert emphasis in the dashboard, in Chromium: Radar, Sensor, Team and daily checklists (routines).
//   - a tile adds its emphasis (the "em" class) while its own trigger holds and drops it on the next draw once the trigger clears
//   - the emphasized text keeps its contrast in the dark default and in the Light, Newspaper, Japandi, Nordic and Mid-century themes
//     (4.5:1 for text, 3:1 for text of 24px or larger and for the ring, bar or border that carries the signal), measured from the real pixels
//   - the key text stays at 15px or more and the tile does not overflow, in a usual and in a small and a wide box
//   - with reduced motion asked for, nothing in the tile moves
// SHOTS_OUT=/some/dir also saves a picture of every tile in every theme, calm and emphasized (for visual review).
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/emphasis-check.js
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

const THEMES = ["dark", "light", "newspaper", "japandi", "nordic", "mid-century"];
const SHAPES = { usual: "", small: "&w=8&h=10", wide: "&w=24&h=8" };
const OUT = process.env.SHOTS_OUT;

// runs in the page: the tile's text measured in a picture of the page (a data URL), like tests/ha-light-check.js
async function measure([shot, picks]) {
  const img = new Image(); img.src = shot; await img.decode();
  const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const dpr = img.width / innerWidth;
  const px = (x, y) => Array.from(g.getImageData(Math.max(0, Math.round(x * dpr)), Math.max(0, Math.round(y * dpr)), 1, 1).data).slice(0, 3);
  const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const lum = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const over = (c, under) => { const m = c.match(/[\d.]+/g).map(Number), a = m.length > 3 ? m[3] : 1; return [0, 1, 2].map(i => m[i] * a + under[i] * (1 - a)); };
  const out = [];
  for (const [root, sel, kind] of picks) {
    const host = document.querySelector(root); if (!host) continue;
    const el = sel === "" ? host : host.querySelector(sel); if (!el) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const my = r.top + r.height / 2, cs = getComputedStyle(el);
    if (kind === "text") {
      const bg = px(r.left - 3, my), big = parseFloat(cs.fontSize) >= 24;
      out.push({ sel, kind, size: parseFloat(cs.fontSize), ratio: ratio(over(cs.color, bg), bg), big });
    } else if (kind === "ring") {       // the ring along the tile's edge against the tile just inside it
      out.push({ sel: "ring", kind, ratio: ratio(px(r.left + 1.5, my), px(r.left + 12, my)) });
    } else if (kind === "border") {     // an element's own left border against what is just inside it
      out.push({ sel: sel + " border", kind, ratio: ratio(px(r.left + 2, my), px(r.left + 14, my)) });
    } else if (kind === "pill") {       // a pill's outline against what is just outside it
      const cx = r.left + r.width / 2, outside = px(cx, r.top - 5); out.push({ sel: sel + " outline", kind, ratio: Math.max(...[-1, 0, 1, 2, 3].map(d => ratio(px(cx, r.top + d), outside))) });
    }
  }
  return out;
}

// what each tile is asked to draw, and what is measured when it is emphasized
const TILES = {
  radar: { root: "[data-type=radar]:not(.tc)", picks: [[".v-radar .tl b", "text"], [".v-radar .tl span", "text"], [".v-radar .tl", "border"]] },
  hasensor: { root: "[data-type=hasensor]:not(.tc)", picks: [[".v", "text"], [".n", "text"], ["", "ring"]] },
  team: { root: "[data-type=team]:not(.tc)", picks: [[".when", "text"], [".vs", "text"], [".badge", "text"], ["", "ring"]] },
  list: { root: "[data-type=list]:not(.tc)", picks: [["h3 small", "text"], ["h3 small", "pill"]] },
};

async function main() {
  await runSuite("emphasis-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("emphasis"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "emphasis" });
    const page = await ctx.newPage(); await page.emulateMedia({ reducedMotion: "reduce" }); const errors = []; watchErrors(page, errors, { prefix: "emphasis" });
    if (OUT) fs.mkdirSync(OUT, { recursive: true });
    const failures = [];
    const note = (cond, msg) => { if (!cond) failures.push(msg); };

    for (const theme of (process.env.THEMES_ONLY ? process.env.THEMES_ONLY.split(",") : THEMES)) for (const [shape, size] of Object.entries(SHAPES)) for (const type of (process.env.TILES_ONLY ? process.env.TILES_ONLY.split(",") : Object.keys(TILES))) {
      const tag = type + " " + theme + " " + shape;
      await page.goto(srv.base + "/dash/content?preview=1&solo=" + type + size + (theme === "dark" ? "" : "&theme=builtin-" + theme) + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type]:not(.tc)")?.clientWidth), tag, 10000);
      await page.waitForTimeout(250);
      // set the situation up in the page and draw the tile: calm first, then the trigger, then calm again
      const draw = async (state) => {
        await page.evaluate(async ([type, state]) => {
          const m = Object.values(MODULES).find(x => x.type === type), ISO = ms => new Date(Date.now() + ms).toISOString();
          if (type === "radar") {
            m.s.onlyRain = false; m.s.lookahead = "Off";
            STATE.wx = { current: { weather_code: state === "now" ? 61 : 0, is_day: 1 }, hourly: { time: Array.from({ length: 6 }, (_, i) => new Date(Math.floor(Date.now() / 3600e3) * 3600e3 + i * 3600e3).toISOString().slice(0, 16)), temperature_2m: [], precipitation_probability: [10, state === "soon" ? 80 : 5, 10, 5, 5, 5], weather_code: [0, state === "soon" ? 61 : 0, 0, 0, 0, 0] } };
            if (state === "soon") STATE.wx.hourly.time = STATE.wx.hourly.time.map((t, i) => new Date(Date.now() + (i + 0.5) * 3600e3).toISOString().slice(0, 16));
          } else if (type === "hasensor") {
            SOURCES.homeassistant = [{ id: "ha1", name: "Home" }]; m.s.src = "ha1"; m.s.entity = "binary_sensor.garage_door";
            window.tileData = () => ({ states: [{ id: "binary_sensor.garage_door", domain: "binary_sensor", dc: "garage_door", state: state === "alert" ? "on" : "off", name: "Garage door", changed: ISO(-12 * 60e3) }] });
          } else if (type === "team") {
            SOURCES.teams = [{ id: "t1", name: "Rockets" }]; m.s.team = "t1"; m.s.takeover = false;
            const g = state === "live" ? { live: true, us: 2, them: 1, clock: "63'", date: ISO(-3600e3) } : state === "soon" ? { date: ISO(90 * 60e3) } : { date: ISO(3 * 86400e3) };
            STATE.teams.t1 = { team: "Rockets", colors: ["#d62839", "#f6c443"], next: Object.assign({ opp: "Comets", home: true }, g), last: { us: 3, them: 2, winner: true, opp: "Meteors", home: false, date: ISO(-5 * 86400e3) } };
          } else if (type === "list") {
            const items = ["Take vitamins", "Water the plants", "Walk the dog", "Pack lunches"].map((t, i) => ({ id: "i" + i, text: t, done: state === "done" ? true : i < 2 }));
            STATE.notes = { id: "r", list: "Morning routine", source: "local", daily: true, readonly: false, note: "", items };
            window.tileData = () => STATE.notes; m.s.list = "";
          }
          render(m.id); await new Promise(r => setTimeout(r, 200)); render(m.id); await new Promise(r => setTimeout(r, 200));
        }, [type, state]);
        const info = await page.evaluate(([root]) => {
          const c = document.querySelector(root), v = c.querySelector(".v-radar"), host = v || c;
          const r = c.getBoundingClientRect();
          return { em: host.classList.contains("em"), over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1, anim: [...c.querySelectorAll("*")].filter(e => getComputedStyle(e).animationName !== "none").length, text: c.textContent, lc: (c.querySelector(".lx") || {style:{getPropertyValue:()=>""}}).style.getPropertyValue("--lc") + "/" + (c.querySelector(".lx") ? getComputedStyle(c.querySelector(".lr")).columnCount : ""), cut: [...c.querySelectorAll(".gi:not([hidden]) > span:not(.rm)")].filter(t => t.scrollWidth > t.clientWidth + 1).map(t => t.textContent + " " + t.scrollWidth + ">" + t.clientWidth) };
        }, [TILES[type].root]);
        return info;
      };
      const calm = { radar: "calm", hasensor: "calm", team: "calm", list: "open" }[type];
      const hot = { radar: ["soon", "now"], hasensor: ["alert"], team: ["soon", "live"], list: ["done"] }[type];
      const shoot = async (name) => { if (OUT) { const el = await page.$(TILES[type].root); await el.screenshot({ path: path.join(OUT, [type, theme, shape, name].join("-") + ".png") }); } };

      let r = await draw(calm); note(!r.em, tag + ": calm has no emphasis"); const calmOver = r.over; await shoot("calm");
      for (const st of hot) {
        r = await draw(st); note(r.em, tag + " " + st + ": emphasized"); note(calmOver || !r.over, tag + " " + st + ": the emphasis does not make the tile overflow"); note(r.anim === 0, tag + " " + st + ": nothing moves with reduced motion");
        if (type === "list") note(r.cut.length === 0, tag + " " + st + ": item cut short (cols " + r.lc + "): " + r.cut.join("; "));
        if (type === "list") note(r.cut.length === 0, tag + " " + st + ": item cut short (cols " + r.lc + "): " + r.cut.join("; "));
        if (type === "team") { note(/Comets/.test(r.text), tag + " " + st + ": keeps the opponent"); note(!/…/.test(r.text), tag + " " + st + ": no ellipsis in the text"); }
        await page.evaluate(() => window.scrollTo(0, 0));
        const shot = "data:image/png;base64," + (await page.screenshot()).toString("base64");
        const res = await page.evaluate(measure, [shot, TILES[type].picks.map(([s, k]) => [TILES[type].root, s, k])]);
        for (const x of res) {
          if (x.kind === "text") { note(x.size >= 15, tag + " " + st + ": " + x.sel + " is " + x.size + "px"); note(x.ratio >= (x.big ? 3 : 4.5), tag + " " + st + ": " + x.sel + " contrast " + x.ratio.toFixed(2)); }
          else note(x.ratio >= 3, tag + " " + st + ": " + x.sel + " contrast " + x.ratio.toFixed(2));
        }
        await shoot(st);
      }
      r = await draw(calm); note(!r.em, tag + ": emphasis is gone once the trigger clears");
    }
    assert.deepEqual(failures, [], failures.slice(0, 25).join("\n"));
    assert.deepEqual(errors, [], "no script errors");
    console.log("emphasis-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
