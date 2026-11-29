// Experiment 5: responsive tile composition (not just fitting).
// Countertop's fitting already keeps content inside a box. These tiles show what happens when the arrangement itself
// changes with the box. Built on the hooks the app already has: data-room ("wide", "tall", "big") and --room. Two ways:
//   scale:   the same arrangement, text and graphics sized to the room (the obvious fix)
//   compose: scale + a different arrangement per shape + more detail when there is room (e.g. "Then" under Next event)
const BASE = `
const wrap = (type, fn) => { const t = TYPES[type]; if (!t) return; const o = t.render; t.render = function(el){ o.call(this, el); try { fn.call(this, el, el.clientWidth, el.clientHeight); } catch (e) { console.log("lab " + type + ": " + e.message); } }; };
const shape = (el, W, H) => { el.classList.toggle("ad-wide", W >= H * 1.7); el.classList.toggle("ad-tall", H >= W * 1.15); };`;
const KS = [".m-count", ".m-next", ".m-today", ".m-world", ".m-stocks", ".m-groc"].map(c => c + "{--k:min(2.3,calc(1 + (var(--room,1) - 1) * .42))}").join("\n");
const SCALE = KS + `
.m-count .big b{font-size:calc(96px*var(--k))} .m-count .big span{font-size:calc(26px*var(--k))} .m-count .what{font-size:calc(32px*var(--k))} .m-count .li .t{font-size:calc(21px*var(--k));min-width:calc(110px*var(--k))} .m-count .li .s{font-size:calc(26px*var(--k))}
.m-next .when{font-size:calc(24px*var(--k))} .m-next .what{font-size:calc(46px*var(--k))} .m-next .sub{font-size:calc(22px*var(--k))}
.m-today .li .t{font-size:calc(21px*var(--k));min-width:calc(150px*var(--k))} .m-today .li .s{font-size:calc(28px*var(--k))}
.m-world .wc .n{font-size:calc(26px*var(--k))} .m-world .wc .n small{font-size:calc(17px*var(--k))} .m-world .wc .tm{font-size:calc(44px*var(--k))}
.m-stocks .sk{grid-template-columns:minmax(0,1fr) calc(90px*var(--k)) auto} .m-stocks .sk .n,.m-stocks .sk .v{font-size:calc(24px*var(--k))} .m-stocks .sk .v small{font-size:calc(17px*var(--k))} .m-stocks svg{width:calc(90px*var(--k));height:calc(32px*var(--k))}
.m-groc .gi{font-size:calc(24px*var(--k))}`;
const COMPOSE = SCALE + `
/* Countdown: wide = number left, upcoming dates right; tall = number centered and big, dates pinned below */
.m-count.ad-wide{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);column-gap:36px;align-content:center}
.m-count.ad-wide>h3{grid-column:1/-1} .m-count.ad-wide .what{grid-column:1} .m-count.ad-wide .big{grid-column:1} .m-count.ad-wide .ad-list{grid-column:2;grid-row:2/4;align-self:center;border-left:1px solid var(--surface-line);padding-left:30px}
.m-count.ad-tall{display:flex;flex-direction:column;text-align:center;align-items:center} .m-count.ad-tall .big{flex-direction:column;align-items:center;gap:0;margin:auto 0} .m-count.ad-tall .what{order:-1;margin-top:8px} .m-count.ad-tall .ad-list{width:100%;text-align:left;margin-top:auto}
/* Next event: more upcoming below when tall, beside when wide */
.m-next .ad-then{margin-top:18px;border-top:1px solid var(--surface-line);padding-top:12px} .m-next .ad-then h4{margin:0 0 6px;font-size:calc(15px*var(--k));letter-spacing:.8px;text-transform:uppercase;color:var(--faint);font-weight:600}
.m-next .ad-row{display:flex;gap:14px;align-items:baseline;padding:5px 0;font-size:calc(21px*var(--k));border-left:4px solid var(--ec,transparent);padding-left:10px} .m-next .ad-row b{font-weight:500;color:var(--dim);min-width:calc(92px*var(--k))}
.m-next.ad-wide{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);column-gap:36px;align-content:center} .m-next.ad-wide>h3{grid-column:1/-1} .m-next.ad-wide>.when,.m-next.ad-wide>.what,.m-next.ad-wide>.sub{grid-column:1} .m-next.ad-wide .ad-then{grid-column:2;grid-row:2/5;margin:0;border-top:0;border-left:1px solid var(--surface-line);padding:0 0 0 30px;align-self:center}
.m-next.ad-tall .what{margin-top:auto} .m-next.ad-tall .ad-then{margin-top:auto}
/* Agenda: grouped by day with a header, more rows when there is room; wide = two columns of days */
.m-today .ad-day{margin:14px 0 2px;font-size:calc(15px*var(--k));letter-spacing:.9px;text-transform:uppercase;color:var(--accent);font-weight:600} .m-today .ad-day:first-of-type{margin-top:4px}
.m-today.ad-grouped .li .t{min-width:calc(110px*var(--k))}
.m-today.ad-wide.ad-grouped{column-count:2;column-gap:44px} .m-today.ad-wide>h3{column-span:all} .m-today.ad-wide .ad-day,.m-today.ad-wide .li{break-inside:avoid}
/* World clocks: wide = side by side, tall = stacked with large time */
.m-world.ad-wide{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 28px;align-content:center} .m-world.ad-wide>h3{grid-column:1/-1} .m-world.ad-wide .wc{flex-direction:column;align-items:flex-start;border-bottom:0;border-left:1px solid var(--surface-line);padding:4px 0 4px 20px} .m-world.ad-wide .wc .tm{font-size:calc(52px*var(--k))}
.m-world.ad-tall .wc{flex-direction:column;align-items:flex-start;padding:16px 0;flex:1;justify-content:center} .m-world.ad-tall .wc .tm{font-size:calc(58px*var(--k))}
/* Stocks: wide = a row of ticker cards, tall = fewer, bigger rows with large charts */
.m-stocks.ad-wide{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:0 28px;align-content:center} .m-stocks.ad-wide>h3{grid-column:1/-1} .m-stocks.ad-wide .sk{grid-template-columns:1fr;gap:6px;border-bottom:0;border-left:1px solid var(--surface-line);padding:4px 0 4px 20px} .m-stocks.ad-wide .sk svg{width:100%;height:calc(54px*var(--k))} .m-stocks.ad-wide .sk .v{text-align:left;font-size:calc(34px*var(--k))}
.m-stocks.ad-tall .sk{grid-template-columns:1fr auto;padding:16px 0} .m-stocks.ad-tall .sk svg{grid-column:1/-1;grid-row:2;width:100%;height:calc(56px*var(--k))}
/* List: columns when wide */
.m-groc.ad-wide .gl{grid-template-columns:repeat(auto-fit,minmax(300px,1fr))!important;column-gap:34px}`;
const JS = `
${BASE}
wrap("countdown", function(el, W, H){ shape(el, W, H);
  if (el.querySelector(".ad-list")) return; const lis = [...el.querySelectorAll(":scope > .li")]; if (!lis.length) return;
  const d = document.createElement("div"); d.className = "ad-list"; lis[0].before(d); lis.forEach(l => d.append(l));
});
wrap("nextevent", function(el, W, H){ shape(el, W, H);
  const room = H >= 330 || W >= H * 1.7 && H >= 200; if (!room || el.querySelector(".ad-then")) return;
  const now = Date.now(), all = calEvents(this.s.cals).filter(e => (this.s.allday || !e.allDay) && evDate(e).getTime() > now - 5 * 60e3).slice(1, 1 + Math.max(2, Math.min(5, Math.floor((H - 230) / 56))));
  if (!all.length) return;
  const wrapEl = document.createElement("div"); wrapEl.className = "ad-then";
  wrapEl.innerHTML = "<h4>Then</h4>" + all.map(e => { const d = evDate(e), td = d.toDateString() === new Date().toDateString();
    return '<div class="ad-row"' + (e.color ? ' style="--ec:' + e.color + '"' : "") + "><b>" + (td ? "" : d.toLocaleDateString([], {weekday: "short"}) + " ") + (e.allDay ? "All day" : shortTime(d)) + "</b><span>" + (e.summary || "").replace(/[<>&]/g, "") + "</span></div>"; }).join("");
  el.append(wrapEl);
});
wrap("agenda", function(el, W, H){ shape(el, W, H);
  if (H < 380 && W < H * 1.7) return; if (el.classList.contains("ad-grouped")) return;
  const s = this.s, list = this.events({cals: s.cals, once: s.repeats !== false}).slice(0, Math.max(s.count || 5, Math.min(12, Math.floor((H - 90) / 78))));
  const today = new Date().toDateString(), tmr = new Date(Date.now() + 86400e3).toDateString(); let last = "", h = "<h3>" + this.esc(this.name) + "</h3>";
  list.forEach(e => { const d = e.date, ds = d.toDateString();
    if (ds !== last){ last = ds; h += '<div class="ad-day">' + (ds === today ? "Today" : ds === tmr ? "Tomorrow" : d.toLocaleDateString([], {weekday: "long", month: "short", day: "numeric"})) + "</div>"; }
    h += '<div class="li"' + (e.color ? ' style="--ec:' + this.esc(e.color) + '"' : "") + '><div class="t">' + (e.allDay ? "All day" : d.toLocaleTimeString([], {hour: "numeric", minute: "2-digit"})) + '</div><div class="s">' + this.esc(e.summary) + "</div></div>"; });
  el.innerHTML = h; el.classList.add("ad-grouped");
});
for (const t of ["worldclock", "stocks", "list"]) wrap(t, function(el, W, H){ shape(el, W, H); });
`;
const sizes = (t, [mw, mh, sw, sh], wide, tall) => [
  { id: t + "-small", name: "small", grid: [sw, sh] }, { id: t + "-medium", name: "usual", grid: [mw, mh] }, { id: t + "-large", name: "large (2x)", grid: [Math.min(48, mw * 2), Math.min(32, mh * 2)] },
  { id: t + "-wide", name: "wide", grid: wide }, { id: t + "-tall", name: "tall", grid: tall }];
const TILES = [["countdown", [12, 8, 8, 5], [30, 7], [10, 18]], ["nextevent", [12, 8, 8, 5], [30, 7], [10, 18]], ["agenda", [12, 12, 8, 6], [34, 10], [12, 26]],
  ["worldclock", [12, 8, 8, 4], [30, 6], [10, 18]], ["stocks", [12, 10, 8, 5], [34, 7], [10, 20]], ["list", [12, 12, 8, 6], [36, 9], [12, 26]]];
const scenes = [];
for (const [t, d, w, tl] of TILES) for (const z of sizes(t, d, w, tl)) scenes.push({ id: z.id, name: t + ", " + z.name, group: t, tile: t, grid: z.grid, themes: z.name === "usual" || z.name === "wide" ? ["dark", "newspaper"] : ["dark"], viewport: z.name === "tall" ? [1080, 1920] : undefined });
module.exports = {
  id: "responsive", order: 5, title: "Responsive tile composition",
  label: "universal improvement (automatic, no new settings), shown on six representative tiles",
  affects: { existing: "yes, but only boxes bigger or differently shaped than a tile's usual size change; usual-size boxes look the same", new: "yes", optin: "no new settings. Existing text size and tile options keep working" },
  summary: "Countertop fits content into a box, but a large box just gets the same small text with blank space, and a tall or wide box gets the same arrangement stretched. These prototypes let six tiles recompose by shape and size using the data-room hook the app already has. 'Scale' is the minimal fix (sizes follow the room). 'Compose' also changes the arrangement and adds detail where there is space.",
  alternatives: {
    base: "Current v0.8.1: same arrangement and mostly the same text size at every box size.",
    scale: "A. Scale to the room: fonts and graphics grow with the box (up to 2.3x). Same arrangement. Fixes 'tiny text in a big box' but not shape.",
    compose: "B. Compose: scale, plus per-shape arrangement. Countdown: number beside a dated list when wide, centered when tall. Next event: adds a 'Then' list. Agenda: grouped by day with headers. World clocks and Stocks: columns of cards when wide, big rows with larger charts when tall. List: columns when wide."
  },
  tradeoffs: [
    "Compose needs per-tile layout code (about 10 to 25 lines of CSS per tile plus a few lines of JS for Next event and Agenda). It should be rolled out tile by tile, with the usual-size look as a regression test, not as a single sweep.",
    "More detail in big boxes (Then list, more agenda days) uses data already loaded; no new network use.",
    "Wide and tall boxes are common in portrait dashboards, so these are also the portrait-native examples (tall boxes are shown in a 1080x1920 portrait screen).",
    "Home Assistant Sensor and the editable List controls were not recomposed in this round: Sensor needs the test Home Assistant (it comes with the Tile interiors experiment), List only gets scale and columns.",
    "Scaling relies on --room, which is measured after the first draw, so a tile may redraw once on load. Check for a visible jump on the Echo."
  ],
  recommendation: "Do Scale (A) for every card tile as a universal improvement, then adopt Compose (B) tile by tile starting with Next event, Agenda and Countdown, where the extra information is genuinely useful. Keep it automatic: no new settings.",
  echo: "Layout work happens on the same data and runs only on resize or redraw. Check on the real Echo that boxes at the usual size are pixel-identical to today, and that no tile redraws visibly twice.",
  scenes,
  variants: [
    { id: "scale", name: "A. Scale to the room", css: SCALE, js: BASE + `for (const t of ["countdown","nextevent","agenda","worldclock","stocks","list"]) wrap(t, function(el, W, H){ shape(el, W, H); });` },
    { id: "compose", name: "B. Compose by shape", css: COMPOSE, js: JS }
  ]
};
