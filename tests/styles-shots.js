// Renders Forecast, Countdown, Next event, Agenda, Month, Week ahead, Clock, Meal ideas, Photo frame, Note and Day timeline in each tile style family at several box shapes and saves screenshots (run by hand, not part of CI).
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
// Agenda: an ordinary couple of days (with an all-day event and a repeating one), a very busy one that can't all fit, and long titles
const at = (h, m) => { const d = new Date(); d.setHours(0, 0, 0, 0); return new Date(d.getTime() + (h * 60 + (m || 0)) * 60e3).toISOString(); };
const AG = {
  "ag-day": () => [{ summary: "Picture day", start: new Date().toISOString().slice(0, 10), allDay: true, color: "#ffd166" }, { summary: "School drop-off", start: at(8, 15), color: "#7cb7ff" }, { summary: "Piano lesson", start: at(10, 30), color: "#c792ea" }, { summary: "Dentist", start: at(13), color: "#7cb7ff" },
    { summary: "Soccer practice", start: at(16, 30), color: "#3ba55d", location: "Riverside Park" }, { summary: "Dinner with the Parks", start: at(18, 30), color: "#ff8a5c" }, { summary: "Book club", start: at(20), color: "#c792ea" },
    { summary: "Trash day", start: at(31), allDay: false, color: "#3ba55d" }, { summary: "Team meeting", start: at(33, 30), color: "#7cb7ff" }, { summary: "Pick up cake", start: at(40), color: "#ff8a5c" }, { summary: "Swim class", start: at(42, 15), color: "#3ba55d" }],
  "ag-busy": () => Array.from({ length: 30 }, (_, i) => ({ summary: ["Standup", "Lunch with Sam", "Parent call", "Gym", "Groceries", "Homework help"][i % 6] + " " + (i + 1), start: at(7 + i * 0.9 + (i > 12 ? 20 : 0)), color: ["#7cb7ff", "#3ba55d", "#ffd166", "#ff8a5c"][i % 4] })),
  "ag-long": () => [{ summary: "Parent-teacher conference with Ms. Alvarez about the spring reading program", start: at(9), color: "#7cb7ff" }, { summary: "Dentist", start: at(12), color: "#3ba55d" }, { summary: "Lincoln Elementary spring concert and potluck supper in the gym", start: at(19), color: "#ff8a5c", rep: "every Tue" }, { summary: "Call the plumber about the upstairs bathroom", start: at(27), color: "#c792ea" }],
  "ag-one": () => [{ summary: "Parent-teacher conference with Ms. Alvarez", start: at(16, 30), color: "#7cb7ff" }],
  "ag-two": () => [{ summary: "Dentist", start: at(14), color: "#3ba55d" }, { summary: "Dinner with the Parks at the new Italian place downtown", start: at(18, 30), color: "#ff8a5c", rep: "every Fri" }],
  "ag-tmrw": () => [{ summary: "Trash day", start: at(31), color: "#3ba55d", rep: "every Thu" }, { summary: "Team meeting", start: at(33, 30), color: "#7cb7ff" }, { summary: "Pick up birthday cake from the bakery", start: at(40), color: "#ff8a5c" }, { summary: "Swim class", start: at(42, 15), color: "#c792ea" }],
};
// List: a short grocery list, a longer chore list with long items and sale tags, a busy list that cannot all fit, a daily checklist and an almost empty one
const lst = (daily, texts, done) => ({ id: "groc", list: daily ? "Morning routine" : "Grocery", source: "local", daily, readonly: false, note: "", items: texts.map((t, i) => ({ id: "i" + i, text: t, done: (done || []).includes(i) })) });
const LS = {
  "ls-groc": () => lst(false, ["Milk", "Eggs", "Bread", "Coffee", "Bananas", "Pasta", "Olive oil"], [1, 4]),
  "ls-long": () => lst(false, ["Whole wheat sandwich bread from the bakery on Main Street", "Light bulbs, 60 watt, soft white (pack of 4)", "Birthday card for Grandma", "Dish soap", "Printer paper and a new black ink cartridge for the office printer", "Batteries"], [2]),
  "ls-busy": () => lst(false, Array.from({ length: 34 }, (_, i) => ["Apples", "Rice", "Yogurt", "Soap", "Paper towels", "Carrots", "Cereal", "Tea"][i % 8] + " " + (i + 1)), [0, 3, 9]),
  "ls-daily": () => lst(true, ["Take vitamins", "Water the plants", "Walk the dog", "Pack lunches", "Empty the dishwasher", "Check the mail"], [0, 3]),
  "ls-one": () => lst(false, ["Milk"], []),
};
// Month and Week ahead: the demo calendars as they are, and a very busy stretch with long titles (today and the next days, plus a few more in the month)
const day = (n, h, m) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return new Date(d.getTime() + (h * 60 + (m || 0)) * 60e3).toISOString(); };
const CAL = {
  "cal-busy": () => [].concat(...[0, 1, 2, 3, 4, 5, 6, 9, 12, 15, 18, 21].map((n, k) => ["School drop-off", "Parent-teacher conference with Ms. Alvarez", "Piano lesson", "Soccer practice at Riverside Park", "Dinner with the Parks", "Book club"].slice(0, 2 + (k % 5)).map((t, i) => ({ summary: t, start: day(n, 8 + i * 2, 15), color: ["#7cb7ff", "#ff8a5c", "#c792ea", "#3ba55d", "#ffd166", "#ff6b81"][(i + k) % 6] })))).concat([{ summary: "Picture day", start: day(0, 0).slice(0, 10), allDay: true, color: "#ffd166" }]),
};
// Next hours: the demo's own event, a busy evening (close together, one long title, one with no calendar color) and a day with none
const inH = (h, m) => new Date(Date.now() + (h * 60 + (m || 0)) * 60e3).toISOString();
const NH = {
  "nh-busy": () => [{ summary: "Pick up the kids", start: inH(1, 10), color: "#ffd166" }, { summary: "Soccer practice", start: inH(2, 0), color: "#3ba55d" }, { summary: "Parent-teacher conference with Ms. Alvarez about the spring reading program", start: inH(3, 30), color: "#7cb7ff" },
    { summary: "Dinner with the Parks", start: inH(5, 0), color: "#ff8a5c" }, { summary: "Book club", start: inH(5, 40) }, { summary: "Call Mom", start: inH(9, 0), color: "#c792ea" }, { summary: "Trash out", start: inH(11, 30), color: "#3ba55d" }],
  "nh-aligned": () => [2, 4, 6, 8, 10, 13].map((h, i) => ({ summary: ["Dentist", "Piano lesson with Mr. Okafor at the community music school", "Swim", "Dinner with the Parks", "Parent-teacher conference with Ms. Alvarez about the spring reading program", "Trash"][i], start: inH(h, i % 2 ? 0 : 3), color: i % 2 ? "#3ba55d" : "#ffd166" })),
  "nh-none": () => [],
};
// Home and Sensor: states as the server would hand them over (the tile's data is replaced; nothing is sent to anything)
const ago = m => new Date(Date.now() - m * 60e3).toISOString();
const hs = (id, state, name, x) => Object.assign({ id, domain: id.split(".")[0], state, name, unit: "", dc: "", icon: "", changed: ago(25) }, x || {});
const HM_BASE = [hs("light.kitchen", "on", "Kitchen", { level: 78 }), hs("switch.fountain", "off", "Fountain"), hs("lock.front_door", "locked", "Front door"), hs("cover.garage", "closed", "Garage door", { dc: "garage" }),
  hs("climate.living_room", "heat", "Living room", { current: 68, target: 70, modes: ["off", "heat", "cool"], min: 50, max: 90, action: "heating" }), hs("scene.movie_night", "unknown", "Movie night"),
  hs("binary_sensor.back_door", "off", "Back door", { dc: "door" }), hs("media_player.speaker", "paused", "Living room speaker", { media: "Morning mix", vol: 30 })];
const HM = {
  "hm-usual": () => HM_BASE,
  "hm-alert": () => HM_BASE.map(o => o.id === "binary_sensor.back_door" ? Object.assign({}, o, { state: "on" }) : o.id === "lock.front_door" ? Object.assign({}, o, { state: "unlocked" }) : o),
  "hm-long": () => [hs("light.hall", "on", "Upstairs hallway ceiling light by the guest bedroom", { level: 40 }), hs("switch.p", "on", "Basement dehumidifier and sump pump circuit"), hs("alarm_control_panel.home", "armed_home", "House alarm", { feats: 15 }),
    hs("sensor.x", "412.5", "Living room power draw while the oven and the dryer are on", { unit: "W" }), hs("lock.back", "locked", "Back door lock")],
  "hm-many": () => Array.from({ length: 26 }, (_, i) => i === 22 ? hs("binary_sensor.window" + i, "on", "Bedroom window", { dc: "window" }) : hs("light.l" + i, i % 3 ? "on" : "off", ["Lamp", "Desk light", "Porch", "Sconce", "Closet"][i % 5] + " " + (i + 1), { level: 30 + i * 2 })),
};
const SS = {
  "ss-temp": () => [hs("sensor.outside_temperature", "41", "Outside", { unit: "°F", dc: "temperature" }), hs("climate.living_room", "heat", "Living room", { current: 68, target: 70, modes: ["off", "heat", "cool"], min: 50, max: 90, action: "heating" })],
  "ss-door": () => [hs("binary_sensor.garage_door", "on", "Garage door", { dc: "garage_door" })],
  "ss-long": () => [hs("binary_sensor.motion", "on", "Hallway motion sensor upstairs near the bedrooms", { dc: "occupancy" })],
  "ss-power": () => [hs("sensor.dryer_power", "2412", "Dryer power draw", { unit: "W", dc: "power" })],
  "ss-gone": () => [hs("sensor.shed_temp", "unavailable", "Shed temperature", { dc: "temperature" })],
};
// Note: a one-line message, a short announcement with a few lines, and a long reminder that needs wrapping
const NT = {
  "nt-one": () => ["Welcome home!"],
  "nt-multi": () => ["Wi-Fi: HomeNetwork", "Password: sunny-days-42", "Guests are welcome to stay"],
  "nt-long": () => ["Please take the trash and recycling bins to the curb before 7 AM on Thursday morning", "Recycling goes out on alternating weeks, so check the calendar on the fridge", "Thank you!", "Love, the family"],
};
// Day timeline: an ordinary day, a crowded afternoon with long titles that overlap, and a day with nothing on it (the clock is held at 14:00 by SHOTS_AT)
const TL = {
  "tl-day": () => [{ summary: "School drop-off", start: at(8, 15), end: at(8, 45), color: "#7cb7ff" }, { summary: "Piano lesson", start: at(10, 30), end: at(11, 30), color: "#c792ea" }, { summary: "Dentist", start: at(13), end: at(14), color: "#7cb7ff" },
    { summary: "Soccer practice", start: at(16, 30), end: at(18), color: "#3ba55d" }, { summary: "Dinner with the Parks", start: at(18, 30), end: at(20, 30), color: "#ff8a5c" }, { summary: "Book club", start: at(20, 30), end: at(21, 30), color: "#c792ea" }],
  "tl-busy": () => [{ summary: "Parent-teacher conference with Ms. Alvarez about the spring reading program", start: at(9), end: at(10, 30), color: "#7cb7ff" }, { summary: "Standup", start: at(9, 15), end: at(9, 45), color: "#3ba55d" }, { summary: "Lunch with Sam", start: at(12), end: at(13), color: "#ffd166" },
    { summary: "Call the plumber about the upstairs bathroom", start: at(12, 30), end: at(13, 15), color: "#c792ea" }, { summary: "Gym", start: at(13), end: at(14), color: "#ff8a5c" }, { summary: "Groceries", start: at(14, 30), end: at(15, 15), color: "#3ba55d" }, { summary: "Homework help", start: at(15), end: at(16), color: "#7cb7ff" },
    { summary: "Pick up cake", start: at(15, 30), end: at(15, 50), color: "#ff8a5c" }, { summary: "Soccer practice at Riverside Park", start: at(16, 30), end: at(18), color: "#3ba55d" }, { summary: "Dinner", start: at(18, 15), end: at(19, 30), color: "#ffd166" }, { summary: "Book club", start: at(19, 30), end: at(21), color: "#c792ea" }, { summary: "Call Mom", start: at(20), end: at(20, 30), color: "#ff6b81" }],
  "tl-none": () => [],
};
// Daily briefing: the demo day with a dinner typed in, a very full day (long names, rain on the way, a long list) and a quiet one (nothing on, everything ticked)
const BR = {
  "br-full": () => ({ dinner: "Lemon chicken with rice" }),
  "br-busy": () => ({ dinner: "Slow-cooked beef and vegetable stew with crusty bread", rain: "Rain likely from 4 PM", list: "Weekend chores for the whole family",
    events: [{ summary: "Parent-teacher conference with Ms. Alvarez about the spring reading program", start: at(11) }, { summary: "Soccer practice", start: at(13) }, { summary: "Dinner with the Parks", start: at(15) }, { summary: "Book club", start: at(17) }],
    notes: lst(false, ["Mow the lawn", "Wash the car", "Sort the recycling", "Water the plants", "Fix the gate", "Call Grandma"], [1]) }),
  "br-quiet": () => ({ events: [], notes: lst(false, ["Milk", "Eggs"], [0, 1]) }),
};
const SCEN = process.env.SCEN ? process.env.SCEN.split(",") : Object.keys(NE).concat(Object.keys(AG), Object.keys(CAL), Object.keys(NH), Object.keys(LS), Object.keys(NT), Object.keys(TL), Object.keys(BR), Object.keys(HM), Object.keys(SS));
const SM = {
  day: () => { const n = Date.now(); return { current: { is_day: 1 }, daily: { sunrise: [new Date(n - 5 * 3600e3).toISOString(), new Date(n + 19 * 3600e3).toISOString()], sunset: [new Date(n + 4.4 * 3600e3).toISOString(), new Date(n + 28.4 * 3600e3).toISOString()] } }; },
  night: () => { const n = Date.now(); return { current: { is_day: 0 }, daily: { sunrise: [new Date(n - 14 * 3600e3).toISOString(), new Date(n + 6.25 * 3600e3).toISOString()], sunset: [new Date(n - 3 * 3600e3).toISOString(), new Date(n + 21 * 3600e3).toISOString()] } }; },
};
const TYPES = process.env.TYPES ? process.env.TYPES.split(",") : ["forecast", "countdown", "nextevent", "agenda", "sunmoon", "weather", "nightclock", "clock", "list", "date", "nexthours", "month", "week", "dinner", "photos", "note", "timeline", "briefing", "ha", "hasensor"];
const SHAPES = { small: [8, 10], usual: null, large: [24, 20], wide: [24, 8], tall: [8, 24] };
const THEME = process.env.THEME || "";
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  await runSuite("styles-shots", async ({ openContext, watchErrors, onCleanup }) => {
    const USE = process.env.USE_THEME;      // a shipped theme's id (light, newspaper, japandi, nordic, mid-century...): the shots are then drawn in that real theme
    const data = makeDataDir("shots", process.env.MODE === "Light" ? { setup(dir, cfg) { const L = cfg.modules.look.settings; L.use = ""; L.rules = []; L.bg = "Gradient"; L.gradient = "Mist"; L.mode = "Light"; L.fx = "Off"; } } : {}); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "shots" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "shots" });
    if (process.env.SHOTS_AT) await page.clock.setFixedTime(new Date(new Date().setHours(...process.env.SHOTS_AT.split(":").map(Number), 0, 0)));      // pretend it is this time today (HH:MM), so Agenda scenes look the same on any run
    const report = [];
    const jobs = [];
    for (const type of TYPES) for (const [shape, sz0] of Object.entries(SHAPES)) {
      const fams = type === "nightclock" ? ["Soft gray", "Red StandBy"] : type === "agenda" ? ["Standard", "Editorial", "Instrument", "Periods"] : type === "month" || type === "week" ? ["Standard", "Standard+new", "Editorial+new", "Instrument+new"] : ["Standard", "Editorial", "Instrument"];
      for (const fam of fams) {
        const scs = type === "nextevent" ? SCEN.filter(x => NE[x]) : type === "agenda" ? SCEN.filter(x => AG[x]) : type === "list" ? SCEN.filter(x => LS[x]) : type === "ha" ? SCEN.filter(x => HM[x]) : type === "hasensor" ? SCEN.filter(x => SS[x]) : type === "nexthours" ? [""].concat(SCEN.filter(x => NH[x])) : type === "month" || type === "week" ? [""].concat(SCEN.filter(x => CAL[x])) : type === "sunmoon" ? Object.keys(SM) : type === "note" ? [""].concat(SCEN.filter(x => NT[x])) : type === "timeline" ? [""].concat(SCEN.filter(x => TL[x])) : type === "briefing" ? SCEN.filter(x => BR[x]) : [""];
        for (const sc of scs) jobs.push([type, shape, sz0, fam, sc]);
      }
    }
    for (const [type, shape, sz0, fam, sc] of jobs) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=" + type + (sz0 ? "&w=" + sz0[0] + "&h=" + sz0[1] : "") + (USE ? "&theme=builtin-" + USE : THEME ? "&theme=" + encodeURIComponent(THEME) : "") + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type]:not(.tc)")?.clientWidth), type, 10000);
      await page.waitForTimeout(300);
      const info = await page.evaluate(async ([fam, type, evs, wx]) => {
        if (type === "briefing" && evs) { const b = JSON.parse(evs); STATE.events = (b.events || STATE.events).map(e => Object.assign({ cal: "x" }, e)); if (b.notes) STATE.notes = b.notes; if (b.rain) STATE.rain = b.rain; else STATE.rain = ""; const m0 = Object.values(MODULES).find(x => x.type === "briefing"); m0.s.dinner = b.dinner || ""; if (b.list && STATE.notes) STATE.notes.list = b.list; }
        else if (type === "note" && evs) { const mm = Object.values(MODULES).find(x => x.type === "note"); mm.s.text = JSON.parse(evs); }
        else if (evs && type !== "list" && type !== "ha" && type !== "hasensor") STATE.events = JSON.parse(evs).map(e => Object.assign(e, { cal: "x" })).filter(e => !isNaN(evDate(e)));
        if (wx) STATE.wx = JSON.parse(wx);
        if (type === "list" && evs) STATE.notes = JSON.parse(evs);
        const m = Object.values(MODULES).find(x => x.type === type);
        if ((type === "ha" || type === "hasensor") && evs){ const L = JSON.parse(evs); SOURCES.homeassistant = [{ id: "ha1", name: "Home" }]; m.s.src = "ha1"; m.s.secure = true; m.s.confirm = "One tap";
          if (type === "ha") m.s.entities = L.map(o => o.id); else { m.s.entity = L[0].id; m.s.control = L[1] ? L[1].id : ""; }
          window.tileData = (mm, url) => { mm._fd = mm._fd || {}; mm._fd.data = { states: L }; return mm._fd.data; }; }
        if (type === "dinner" || type === "photos") {      // made-up meal ideas and a made-up album, pictures drawn on a canvas
          const pic = (w, h, c) => { const k = document.createElement("canvas"); k.width = w; k.height = h; const g = k.getContext("2d"), t = g.createLinearGradient(0, 0, w, h); t.addColorStop(0, c[0]); t.addColorStop(1, c[1]); g.fillStyle = t; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.arc(w * .5, h * .55, Math.min(w, h) * .28, 0, 7); g.fill(); return k.toDataURL("image/jpeg", .7); };
          const P = [pic(1200, 800, ["#e08a3c", "#2f5f8f"]), pic(800, 1200, ["#3f9d6a", "#f4e3a0"])];
          const bright = pic(1200, 800, ["#ffffff", "#f6f0d8"]);
          window.tileData = () => ({ ideas: [{ id: "1", title: "Spaghetti alla puttanesca with olives and capers", area: "Italian", cat: "Pasta", thumb: P[0], why: "Uses 3 things on your list", steps: ["Boil"], ingredients: [] }], list: {} });
          STATE.albums[""] = { album: "Summer at the lake", photos: [{ url: type === "photos" && location.search.includes("bright") ? bright : P[0], w: 1200, h: 800, caption: "Summer at the lake", date: "2026-07-04T12:00:00" }] };
        }
        if (type === "nightclock") { document.body.classList.add("night"); m.s.style = fam; }
        else { const nw = fam.endsWith("+new"); if (nw) fam = fam.slice(0, -4); const dp = fam === "Periods"; if (dp) fam = "Standard"; THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); if (m.s.style !== undefined || type === "agenda") m.s.style = dp ? "Day periods" : nw ? (type === "month" ? "Clean grid" : "Today wash") : type === "month" || type === "week" ? "Classic" : "Follow theme"; }      // "Periods" is Standard with Agenda set to Day periods (that style is picked, never followed)
        render(m.id); await new Promise(r => setTimeout(r, 150)); render(m.id); await new Promise(r => setTimeout(r, 150));      // drawn twice: the second is the next tick
        const c = document.querySelector("[data-type=" + type + "]:not(.tc)"), r = c.getBoundingClientRect();
        const rows = c.querySelectorAll(".fr").length, over = c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1;
        const vis = [...c.querySelectorAll(".fr")].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom <= r.bottom + 1 && b.right <= r.right + 1; }).length;
        return { style: styleOf(m), box: Math.round(r.width) + "x" + Math.round(r.height), rows, vis, over, cls: c.className };
      }, [fam, type, sc && (type === "note" || type === "timeline" || type === "nextevent" || type === "agenda" || type === "nexthours" || type === "list" || type === "briefing" || type === "ha" || type === "hasensor" || CAL[sc]) ? JSON.stringify((NT[sc] || TL[sc] || NE[sc] || AG[sc] || NH[sc] || CAL[sc] || LS[sc] || BR[sc] || HM[sc] || SS[sc])()) : "", type === "sunmoon" && sc ? JSON.stringify(SM[sc]()) : ""]);
      const el = await page.$("[data-type=" + type + "]:not(.tc)");
      await el.screenshot({ path: path.join(OUT, type + (sc ? "-" + sc : "") + "-" + shape + "-" + fam.toLowerCase().replace(/\s+/g, "-") + ".png") });
      report.push([type, sc, shape, fam, JSON.stringify(info)].join(" | "));
    }
    fs.writeFileSync(path.join(OUT, "report.txt"), report.join("\n") + "\nerrors: " + JSON.stringify(errors) + "\n");
    console.log(report.join("\n")); console.log("errors", errors);
  });
})();
