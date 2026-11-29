// Experiment R3 (Stage 2R): calendar, refined. New alternatives next to experiment 3; the busy household fixture is used throughout:
// five differently colored calendars (Family, Kids, Work, Home, Birthdays and holidays), several events a day, very long names,
// all-day events, and days with nothing on. Everything is drawn by the real Month, Week ahead and Agenda tiles except
// "Split", a purpose-built composition (a lab overlay that replaces Month's drawing; it uses the same events and calendar colors).
const PRE = `
const ink = col => { const m = /^#([0-9a-f]{6})$/i.exec((col || "").trim()); if (!m) return "#fff"; const n = parseInt(m[1], 16), l = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; return l > .55 ? "#10141a" : "#fff"; };
const tag = () => {
  const evs = STATE.events || [];
  document.querySelectorAll(".cell .e:not(.hol):not(.team),.day .ev:not(.hol):not(.team)").forEach(el => {
    const t = el.textContent, e = evs.find(x => x.summary && t.includes(x.summary));
    if (e){ el.style.setProperty("--ec", e.color || "var(--accent)"); el.style.setProperty("--ei", ink(e.color)); }
    if (window.__SPLITTIME && !el.querySelector(".tm")){ const m = /^(\\d{1,2}(?::\\d{2})?[ap]?)\\s+(.*)$/.exec(el.textContent); if (m && !el.classList.contains("allday")) el.innerHTML = '<span class="tm">' + m[1] + '</span>' + m[2].replace(/[<>&]/g, ""); }
  });
  document.documentElement.style.setProperty("--ink", ink(getComputedStyle(document.documentElement).getPropertyValue("--accent")));
};
[1500, 2300, 3100].forEach(t => setTimeout(tag, t));`;
const EC = "var(--ec,var(--accent))";
const PILL = `html .cell .e:not(.hol):not(.team),html .day .ev:not(.hol):not(.team),html .m-today .li{position:relative;isolation:isolate;background:transparent!important;border-left:4px solid ${EC}!important;border-radius:5px!important;padding-left:8px}
html .cell .e:not(.hol):not(.team)::before,html .day .ev:not(.hol):not(.team)::before,html .m-today .li::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:${EC};opacity:.2}`;
const MONTH_CLEAN = `html .m-month .cell{background:transparent!important;border:0!important;border-top:1px solid var(--surface-line)!important;border-radius:0!important;box-shadow:none}
html .m-month .grid{gap:0 14px!important} html .m-month .cell.past{opacity:.55} html .m-month .cell.out{opacity:.3}
html .m-month .cell.today{background:transparent!important} html .m-month .cell.today .n{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 6px;border-radius:17px;background:var(--accent);color:var(--ink,#fff);font-weight:700;align-self:flex-start;margin:-3px 0 0 -4px}
html .m-month .cell .cw{opacity:.7} html .m-month .cell .more{font-weight:600;color:var(--dim)}`;
const WEEK_WASH = `html .day{background:transparent!important;border:0!important;border-top:1px solid var(--surface-line)!important;border-radius:0!important}
html .day.today{position:relative;isolation:isolate;border:0!important;border-radius:14px!important}
html .day.today::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--accent);opacity:.14}`;
const EVENT_FIRST = `html .m-month .cell{background:transparent!important;border:0!important;border-top:1px solid var(--surface-line)!important;border-radius:0!important;box-shadow:none;padding:6px 8px}
html .m-month .grid{gap:0 12px!important} html .m-month .cell .n{font-size:17px;opacity:.8}
html .m-month .cell .e:not(.hol):not(.team){font-size:19px!important;line-height:1.22;white-space:normal!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;border-left:4px solid ${EC}!important;border-radius:0!important;background:transparent!important;padding:1px 0 1px 8px}
html .m-month .cell .e.allday:not(.hol):not(.team){font-weight:600}
html .m-month .cell .e .tm{display:inline-block;color:var(--dim);font-size:.82em;font-variant-numeric:tabular-nums;margin-right:.45em}
html .m-month .cell.past{opacity:.5} html .m-month .cell.out{opacity:.28}
html .m-month .cell.today .n{display:inline-flex;align-items:center;justify-content:center;min-width:32px;height:32px;padding:0 6px;border-radius:16px;background:var(--accent);color:var(--ink,#fff);font-weight:700;opacity:1;align-self:flex-start}
html .m-month .cell .cw{display:none}`;
const SPLIT_CSS = `
.sp{display:grid;grid-template-columns:minmax(300px,.8fr) minmax(0,1.3fr);gap:36px;height:100%;padding:6px 6px 4px;color:var(--fg)}
.sp.v{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr);gap:22px}
.sp-l{display:flex;flex-direction:column;min-height:0} .sp-l h1{margin:0 0 10px;font-weight:300;font-size:46px;line-height:1.05} .sp-l h1 small{font-size:22px;color:var(--dim);margin-left:10px}
.sp-g{flex:1;min-height:0;display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:1fr;gap:2px}
.sp-hd{font-size:15px;color:var(--dim);text-align:center;padding-bottom:4px;text-transform:uppercase;letter-spacing:.06em}
.sp-c{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:5px;padding-top:6px;border-top:1px solid var(--surface-line);min-height:0}
.sp-c b{font-weight:500;font-size:21px;line-height:1;display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;border-radius:17px}
.sp-c.today b{background:var(--accent);color:var(--ink,#fff);font-weight:700} .sp-c.out{opacity:.3}
.sp-c .dots{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;max-width:56px} .sp-c .dots i{width:8px;height:8px;border-radius:50%;display:block}
.sp-r{min-height:0;overflow:hidden;position:relative}
.sp-d{margin:0 0 16px} .sp-d h2{margin:0 0 7px;font-size:17px;letter-spacing:.07em;text-transform:uppercase;color:var(--dim);font-weight:600;display:flex;gap:10px;align-items:baseline}
.sp-d h2 em{font-style:normal;color:var(--accent)} .sp-d h2 small{font-size:15px;letter-spacing:0;text-transform:none;font-weight:400;color:var(--faint)}
.sp-ev{position:relative;isolation:isolate;display:grid;grid-template-columns:78px minmax(0,1fr);gap:0 10px;align-items:baseline;border-left:5px solid var(--ec,var(--accent));border-radius:6px;padding:7px 12px;margin-bottom:6px;font-size:23px;line-height:1.2}
.sp-ev::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--ec,var(--accent));opacity:.17}
.sp-ev .tm{color:var(--dim);font-size:19px;font-variant-numeric:tabular-nums} .sp-ev .nm{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.sp-ev small{grid-column:2;font-size:16px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-ev.ad{font-weight:600}
.sp-more{font-size:17px;color:var(--dim);padding:2px 0}`;
const SPLIT_JS = `
const t = TYPES.month, o = t.render;
t.render = function(el){ o.call(this, el); try { split.call(this, el); } catch (e) { console.log("split: " + e.message); } };
function split(el){
  const W = el.clientWidth, H = el.clientHeight; if (!W) return;
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), s = this.s, mon = THEMEV.weekStart === "Monday";
  const startDow = (new Date(y, m, 1).getDay() - (mon ? 1 : 0) + 7) % 7, days = new Date(y, m + 1, 0).getDate(), weeks = Math.ceil((startDow + days) / 7);
  const wk = [0, 1, 2, 3, 4, 5, 6].map(i => new Date(2023, 0, 1 + i).toLocaleDateString([], {weekday: "narrow"})); if (mon) wk.push(wk.shift());
  let cells = wk.map(d => '<div class="sp-hd">' + d + '</div>').join("");
  for (let i = 0; i < weeks * 7; i++){
    const d = new Date(y, m, 1 - startDow + i), out = d.getMonth() !== m, evs = out ? [] : eventsOn(d, s.cals);
    cells += '<div class="sp-c' + (out ? " out" : "") + (dayKey(d) === dayKey(now) ? " today" : "") + '"><b>' + d.getDate() + '</b><span class="dots">' + evs.slice(0, 4).map(e => '<i style="background:' + (e.color || "var(--accent)") + '"></i>').join("") + '</span></div>';
  }
  const vert = H > W * 1.05;
  el.innerHTML = '<div class="sp' + (vert ? " v" : "") + '"><div class="sp-l"><h1>' + now.toLocaleDateString([], {month: "long"}) + '<small>' + y + '</small></h1><div class="sp-g" style="grid-template-rows:auto repeat(' + weeks + ',1fr)">' + cells + '</div></div><div class="sp-r"></div></div>';
  const R = el.querySelector(".sp-r"), esc2 = x => String(x == null ? "" : x).replace(/[<>&"]/g, c => ({"<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;"}[c]));
  const groups = []; let total = 0;
  for (let n = 0; n < 21; n++){
    const d = new Date(startOfDay(now).getTime() + n * 86400e3 + 3600e3 * 2); d.setHours(0, 0, 0, 0);
    let evs = eventsOn(d, s.cals).slice().sort((a, b) => (b.allDay ? 1 : 0) - (a.allDay ? 1 : 0) || evDate(a) - evDate(b));
    if (n === 0) evs = evs.filter(e => e.allDay || evDate(e).getTime() > Date.now() - 1800e3);
    const hol = holidayOn(d); if (!evs.length && !hol && n > 0) continue;
    total += evs.length;
    const head = n === 0 ? "<em>Today</em>" : n === 1 ? "Tomorrow" : d.toLocaleDateString([], {weekday: "long"});
    groups.push({ evs: evs.length, html: '<div class="sp-d"><h2>' + head + ' <small>' + d.toLocaleDateString([], {month: "short", day: "numeric"}) + (hol ? " · " + esc2(hol) : "") + '</small></h2>' +
      (evs.length ? evs.map(e => '<div class="sp-ev' + (e.allDay ? " ad" : "") + '" style="--ec:' + (e.color || "var(--accent)") + '"><span class="tm">' + (e.allDay ? "All day" : shortTime(evDate(e))) + '</span><span class="nm">' + esc2(e.summary) + '</span>' + (e.location && !e.allDay ? '<small>' + esc2(e.location) + '</small>' : "") + '</div>').join("") : '<div class="sp-more">Nothing planned</div>') + '</div>' });
  }
  let shown = 0, shownEv = 0;
  for (const g of groups){ R.insertAdjacentHTML("beforeend", g.html); if (R.scrollHeight > R.clientHeight + 1){ R.lastElementChild.remove(); break; } shown++; shownEv += g.evs; }
  if (shown < groups.length && total > shownEv) R.insertAdjacentHTML("beforeend", '<div class="sp-more">+' + (total - shownEv) + ' more events</div>');
}`;
const v = (id, name, group, css, js, split) => ({ id, name, group, css, js: PRE + (split ? "" : "") + (js || "") });
const monthScenes = [
  { id: "month", name: "Month, full page (busy household)", group: "month", tile: "month", grid: [48, 32], fx: { events: "busy" }, themes: ["dark", "light", "newspaper"], metrics: true },
  { id: "month-small", name: "Month, smallest box", group: "month", tile: "month", grid: [24, 16], fx: { events: "busy" }, themes: ["dark"], metrics: true },
  { id: "month-port", name: "Month, portrait", group: "month", tile: "month", grid: [32, 44], viewport: [1080, 1920], fx: { events: "busy" }, themes: ["dark", "japandi"], metrics: true },
  { id: "week", name: "Week ahead (busy household)", group: "week", tile: "week", grid: [48, 12], fx: { events: "busy" }, themes: ["dark", "light", "japandi"], metrics: true },
  { id: "week-port", name: "Week ahead, portrait", group: "week", tile: "week", grid: [32, 20], viewport: [1080, 1920], fx: { events: "busy" }, themes: ["dark"] },
  { id: "agenda", name: "Agenda (busy household)", group: "agenda", tile: "agenda", grid: [12, 14], fx: { events: "busy" }, query: "&opt=" + encodeURIComponent(JSON.stringify({ count: 7 })), themes: ["dark", "light"] }
];
module.exports = {
  id: "r-calendar", order: 13, track: "2R", refines: "calendar", title: "R3 · Calendar, refined: a more purpose-designed household calendar",
  label: "mixed: calendar colors everywhere = universal improvement; the rest are proposed default changes or alternatives for Month and Week",
  affects: { existing: "yes: Month, Week and Agenda would use each calendar's color; the grid and Today styles change unless made optional", new: "yes", optin: "composition and cell chrome could be a Month 'Style' choice (Grid, Clean grid, Event-first, Split)" },
  summary: "A busier, more realistic fixture is now used: five calendars, up to eleven things on one day, very long titles, all-day events and empty days. Beyond borders and fills, the alternatives rethink how Month and Week organize the same information: a soft tint with a clean color bar (Agenda's idea, extended), a Month with restrained rules and a filled date badge for Today, a Week with an accent wash for Today, an Event-first Month that keeps the week structure, and a Split composition, a mini-month with colored dots next to a day-by-day agenda. Month and Week need not match.",
  groups: { month: "Month", week: "Week ahead", agenda: "Agenda" },
  alternatives: {
    base: "Current v0.8.1 with the busy fixture. Month and Week use one pale blue for every calendar.",
    pillbar: "A. Tint and bar. Each event gets a soft tint of its calendar's color with a clean 4 px bar on the left. Applied to Month, Week and Agenda.",
    monthClean: "B. Clean Month. Tint and bar, no day boxes (a hairline above each week's days), a filled accent badge on Today, past days softened, '+N more' made more visible.",
    weekWash: "C. Week with accent wash. Tint and bar, hairline columns, Today gets a soft accent wash. Month keeps its own Today badge.",
    eventFirst: "D. Event-first. A refinement of experiment 3's J: it keeps the weekday header and week rules and the Today badge, shows time and title as two clear parts, and lets titles wrap to two lines.",
    split: "E. Split (new composition). Left: a mini-month with a dot per event in its calendar's color and a Today badge. Right: the next days as an agenda, grouped by day, with time, title, place and a tinted color bar; empty days are skipped and overflow is counted."
  },
  tradeoffs: [
    "Month is a grid by nature, so its cells must stay readable even with six or seven events: A to D rely on the app's existing overflow rule ('+N more'), E trades the grid for readability (long titles wrap, places show) but shows only the next weeks' events in detail.",
    "Split is a different layout, not a style. It would be a new Month style, chosen per tile, keeping the current grid as the default.",
    "With many differently colored calendars the tints need to stay legible on every theme; the tint is a fixed 17 to 20% overlay, so contrast is set by the text color, not the calendar color.",
    "The overlay tint uses opacity, not color-mix(), so it works on older Silk. The Event-first time split is a lab script; production would emit the time separately.",
    "The metrics table counts text elements by size and events visible in each scene, for judging density."
  ],
  recommendation: "Make A the default event treatment everywhere (Month, Week, Agenda). Offer B as the default Month look for new installs and keep today's boxed grid for existing users who prefer it. Use C for Week. Keep D and E as selectable Month styles; E is the most distinctive and best suited to a calendar page.",
  echo: "Month with many tinted events and the Split composition on the real Echo: scroll-free overflow, legibility of the 15 to 17 px captions, and tinted overlays on Silk.",
  scenes: monthScenes.concat([{ id: "split-note", name: "(Split is Month only)", group: "month", tile: "month", grid: [48, 32], fx: { events: "busy" }, themes: ["dark"], skip: true }]).filter(s => !s.skip),
  variants: [
    v("pillbar", "A. Tint and bar", null, PILL),
    v("monthClean", "B. Clean Month", "month", PILL + MONTH_CLEAN),
    v("weekWash", "C. Week accent wash", "week", PILL + WEEK_WASH),
    { id: "eventFirst", name: "D. Event-first", group: "month", css: PILL + EVENT_FIRST, js: "window.__SPLITTIME = 1;\n" + PRE },
    { id: "split", name: "E. Split: mini-month and agenda", group: "month", css: SPLIT_CSS, js: PRE + SPLIT_JS }
  ]
};
