// Stage 2R, R5: responsive composition, refined. Keith approved the direction of B (compose by shape), not a universal
// scale. Everything here builds on variant B from experiment 5 and adds fixes plus tests with realistic content extremes
// (long names, many items, four world clocks). Same hooks as before (data-room, --room); no settings.
const base = require("./05-responsive.js");
const B = base.variants.find(v => v.id === "compose");

const CSS = B.css + `
/* Countdown: a long name wraps (balanced, at most two lines) instead of pushing the number out; the unit sits on the number's baseline */
.m-count .what{text-wrap:balance;min-height:1.25em;max-height:2.45em;overflow:hidden;overflow-wrap:anywhere;flex:none}
.m-count .big{align-items:baseline;flex-wrap:wrap;row-gap:0}
.m-count.ad-tall>h3{margin-bottom:0}
.m-count.ad-wide .ad-list .li{padding:6px 0}
.m-count .ad-list .li .s{max-height:2.5em;overflow:hidden;overflow-wrap:anywhere}
/* Next event: the primary line keeps its size and wraps at word breaks (balanced, 3 lines at most); the Then list gets more air */
.m-next .what{text-wrap:balance;max-height:3.5em;overflow:hidden;overflow-wrap:break-word}
.m-next.ad-wide{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)} .m-next.ad-wide .what{font-size:calc(36px*var(--k))} .m-next.ad-wide .ad-row span{white-space:normal}
.m-next .when{margin-bottom:10px} .m-next .sub{margin-top:10px}
.m-next .ad-row{padding:8px 0 8px 12px;line-height:1.25} .m-next .ad-row span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m-next .ad-then{margin-top:24px}
/* Agenda: a day's heading and its events travel together, so a column never ends on a lonely heading */
.m-today .ad-grp{break-inside:avoid;margin-bottom:6px} .m-today .ad-grp .ad-day{margin-top:12px}
.m-today.ad-wide.ad-grouped>.ad-grp:first-of-type .ad-day{margin-top:2px}
.m-today .li .s{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* World clocks: the name may shrink and ellipsize, the time never wraps and is fitted to its cell */
.m-world .wc{min-width:0;gap:14px} .m-world .wc .n{min-width:0;flex:1 1 auto} .m-world .wc .tm{flex:none}
.m-world.ad-wide{grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
.m-world.ad-wide .wc{min-width:0;overflow:hidden} .m-world.ad-wide .wc .n{max-width:100%;width:100%}
.m-world.ad-tall .wc .n{max-width:100%} .m-world.ad-wide .wc .n,.m-world.ad-tall .wc .n{flex:none}
/* List: columns sized from the longest item, so long items get one wide column and short ones get several */
.m-groc.ad-fit .gl{display:grid;column-gap:36px}
.m-groc.ad-fit .gi>span{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-overflow:ellipsis;overflow-wrap:anywhere}
`;
const JS = B.js + `
// Agenda: group each day's heading with its events
wrap("agenda", function(el){
  if (el.querySelector(".ad-grp") || !el.querySelector(".ad-day")) return;
  const kids = [...el.children]; let g = null;
  kids.forEach(k => { if (k.classList.contains("ad-day")){ g = document.createElement("div"); g.className = "ad-grp"; k.before(g); g.append(k); } else if (g && k.classList.contains("li")) g.append(k); });
});
// World clocks: step the time size down until every time fits its cell
wrap("worldclock", function(el, W){
  if (el.classList.contains("ad-wide") && W < el.querySelectorAll(".wc").length * 250) el.classList.remove("ad-wide");   // too narrow for cards: keep rows
  el.querySelectorAll(".wc .tm").forEach(tm => { const cell = tm.closest(".wc"); let fs = parseFloat(getComputedStyle(tm).fontSize), n = 0;
    while (n++ < 12 && fs > 22 && (tm.scrollWidth > cell.clientWidth - (el.classList.contains("ad-wide") || el.classList.contains("ad-tall") ? 24 : 120))){ fs -= 3; tm.style.fontSize = fs + "px"; } });
});
// List: choose how many columns from the longest item
wrap("list", function(el, W){
  const gl = el.querySelector(".gl"); if (!gl) return;
  const lens = [...gl.querySelectorAll(".gi>span")].map(s => s.textContent.length).sort((a, b) => a - b), L = Math.max(lens[Math.floor(lens.length * .7)] || 8, 8), px = Math.max(240, Math.min(W / 2 - 30, L * 15 + 90));
  el.classList.add("ad-fit"); gl.style.setProperty("grid-template-columns", "repeat(auto-fit,minmax(" + px + "px,1fr))", "important");
});
`;

const long = { id: "long", fx: { events: "long" } };
const sc = (id, name, tile, grid, extra) => Object.assign({ id, name, group: tile, tile, grid, themes: ["dark"], metrics: true }, extra || {});
const CD = { opt: { dates: ["Grandma and Grandpa's fortieth wedding anniversary party, 2027-01-30", "Last day of school, 2027-05-28", "Beach trip, 2027-06-12", "Dad's birthday, 2027-02-03"] } };
const q = o => "&opt=" + encodeURIComponent(JSON.stringify(o));
const WC = { places: ["Grandma and Grandpa (Edinburgh), Europe/London", "Tokyo office, Asia/Tokyo", "Sam, America/Los_Angeles", "Maria in Buenos Aires, America/Argentina/Buenos_Aires"] };

module.exports = {
  id: "r-responsive", order: 15, track: "2R", refines: "responsive", title: "Responsive composition, refined (with content extremes)",
  label: "universal improvement, automatic, no new settings",
  affects: { existing: "only boxes of unusual size or shape change; usual-size boxes look as today", new: "yes", optin: "none" },
  summary: "Direction B (compose by shape, not universal scaling) with the specific fixes you asked for: Countdown wraps long names and handles tall and wide boxes, Next event keeps its primary line intact with more air around the Then list, Agenda keeps each day heading with its events across columns, World clocks stop overlapping, the List allocates columns from the longest item, and everything is tried with realistic extremes (long names, four world clocks, a long list). Stocks keeps its wide cards.",
  alternatives: {
    base: "Current v0.8.1.",
    compose: "B (from the first round): compose by shape, shown again for comparison.",
    compose2: "B2: B plus the refinements above."
  },
  tradeoffs: [
    "Long text is wrapped or clamped to two or three lines with an ellipsis rather than shrunk. Clamping hides text, so the tile never hides the first line of a title.",
    "World clocks fit the time by stepping the size down after drawing (a lab script). A real version would size by cell width in CSS with a small measured fallback.",
    "List columns come from the longest item's length. It is a heuristic; a list mixing one very long item with many short ones gets fewer, wider columns.",
    "HA Sensor adaptive layout is in the Interiors refinement (R6), since it needs the test Home Assistant."
  ],
  recommendation: "Adopt B2 tile by tile, starting with Next event, Agenda and Countdown. Keep it automatic.",
  echo: "Check text fit at the real Echo Show 8 and 5 sizes, and that boxes at their usual size are identical to today.",
  scenes: [
    sc("countdown-wide", "Countdown, wide, long name", "countdown", [30, 7], Object.assign({ query: q(CD.opt) })),
    sc("countdown-tall", "Countdown, tall, long name", "countdown", [10, 18], { viewport: [1080, 1920], query: q(CD.opt) }),
    sc("countdown-usual", "Countdown, usual box", "countdown", [12, 8], { themes: ["dark", "light"] }),
    sc("next-long", "Next event, long title", "nextevent", [12, 8], { fx: long.fx, themes: ["dark", "light"] }),
    sc("next-wide", "Next event, wide, long title", "nextevent", [30, 7], { fx: long.fx }),
    sc("next-tall", "Next event, tall (busy)", "nextevent", [10, 18], { viewport: [1080, 1920], fx: { events: "busy" } }),
    sc("agenda-wide", "Agenda, wide, busy week", "agenda", [34, 10], { fx: { events: "busy" }, query: q({ count: 8 }), themes: ["dark", "light"] }),
    sc("agenda-tall", "Agenda, tall, busy week", "agenda", [12, 26], { viewport: [1080, 1920], fx: { events: "busy" }, query: q({ count: 8 }) }),
    sc("world-wide", "World clocks, wide, four places", "worldclock", [34, 7], { query: q(WC), themes: ["dark", "light"] }),
    sc("world-usual", "World clocks, usual box, four places", "worldclock", [12, 8], { query: q(WC) }),
    sc("world-tall", "World clocks, tall, four places", "worldclock", [10, 18], { viewport: [1080, 1920], query: q(WC) }),
    sc("stocks-wide", "Stocks, wide cards", "stocks", [34, 7]),
    sc("list-long", "List, long items (wide)", "list", [36, 9], { fx: { notes: "long" } }),
    sc("list-usual", "List, usual box, long items", "list", [12, 12], { fx: { notes: "long" } }),
    sc("list-short", "List, wide, short items", "list", [36, 9], { fx: { notes: "demo" } })
  ],
  variants: [
    { id: "compose", name: "B. Compose by shape (round 1)", css: B.css, js: B.js },
    { id: "compose2", name: "B2. Compose, refined", css: CSS, js: JS }
  ]
};
