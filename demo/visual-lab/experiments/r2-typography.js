// Stage 2R, R2: typography, refined. Quiet and Editorial headings are approved options and Caps stays the default.
// New: title visibility is separate from heading style (any style can be shown or hidden), a hierarchy pass (semantic roles:
// heading, primary value, secondary text, caption, with weights and proportions that make the primary thing obvious), and a
// density-aware minimum text size in place of the universal 17 px floor. The floor is measured: the lab only raises a card's
// small text when the card still fits afterwards, and reports how many text items are under 13, 15 and 17 px.
const base = require("./02-typography.js");
const V = id => base.variants.find(x => x.id === id);
const HIER = `
/* roles: heading = label, primary = the one thing to read first, secondary = supporting, caption = fine print */
.card .big b,.card .what,.card .tm,.card .temp,.card .hi{font-weight:500}
.card .sub,.card .s,.card .li .t,.card .gi>span,.card small{font-weight:400}
.card .sub,.card .li .t,.card small,.card .when{color:var(--text-dim)}
.card .sub{font-size:max(1em,17px)}
.card .li .s,.card .gi>span{color:var(--text)}`;
const HIDE = `.card h3{display:none!important} .card{padding-top:calc(var(--pad-y) + 4px)}`;
const FLOOR = n => `
const MIN = ${n}, ADAPT = ${n === 17 ? "true" : "false"};
const bump = () => {
  const k = Math.max(.5, innerWidth / 1920);
  document.querySelectorAll(".card").forEach(card => {
    const els = [...card.querySelectorAll("*")].filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < MIN * k - .4);
    if (!els.length) return;
    const orig = els.map(el => el.style.fontSize);
    const fits = () => card.scrollHeight <= card.clientHeight + 2 && card.scrollWidth <= card.clientWidth + 2;
    const set = px => els.forEach(el => { el.style.fontSize = px + "px"; });
    set(MIN * k);
    if (ADAPT && !fits()){ set(15 * k); if (!fits()) els.forEach((el, i) => { el.style.fontSize = orig[i]; }); }
    else if (!ADAPT && !fits()) { /* universal: leave it, overflow is the cost being measured */ }
  });
};
[1800, 2600, 3300].forEach(t => setTimeout(bump, t));`;
const v = (id, name, css, js) => ({ id, name, css, js });
const sc = (id, name, o) => Object.assign({ id, name, themes: ["dark"], metrics: true }, o);
module.exports = {
  id: "r-typography", order: 12, track: "2R", refines: "typography", title: "R2 · Typography, roles and density",
  label: "mixed: heading style and title visibility = per-theme or per-box options; text size floor = default change only if density allows",
  affects: { existing: "heading style: no (Caps stays); hierarchy pass: yes, small weight and color changes; floor: only where a card has room", new: "yes", optin: "heading style (Caps, Quiet, Editorial) and title visibility are separate settings" },
  summary: "Quiet and Editorial headings are approved options and Caps remains the default. This round separates two things that were mixed: the heading style and whether a title shows at all. It adds a hierarchy pass that gives text roles (heading, primary value, secondary text, caption) clear weights and proportions, and replaces the universal 17 px floor with an adaptive one: small text grows to 17 px only in cards that still fit afterwards, otherwise to 15 px, otherwise it stays. The pictures come with text-size metrics (how many text items are below 13, 15 and 17 px at 1920 wide) so the cost and benefit can be compared.",
  alternatives: {
    base: "Current v0.8.1: Caps headings, secondary text from 13 px.",
    quiet: "Quiet headings (approved): sentence case, 22 px, medium, dim.",
    editorial: "Editorial headings (approved): display font at 28 px with a hairline rule.",
    hidden: "Titles hidden (visibility is independent of style): same card, no heading, slightly more top padding.",
    quietHier: "Quiet headings plus the hierarchy pass: primary values medium weight, supporting text regular and dim, captions at least 17 px.",
    editorialHier: "Editorial headings plus the hierarchy pass.",
    floor15: "Universal minimum of 15 px: a moderate floor, applied everywhere, even where a card overflows.",
    floorAdaptive: "Adaptive floor: up to 17 px where the card still fits, 15 px if not, unchanged if neither fits."
  },
  tradeoffs: [
    "A universal 17 px floor makes dense cards overflow (Agenda and Week ahead at their smallest boxes). The adaptive floor keeps everything inside its card and only raises text where there is room; the metrics rows show how much of the small text is raised.",
    "Hierarchy changes are tiny in CSS (weights and dim colors) but they change how every tile reads; they are shown with the headings so the effect is judged as a whole.",
    "Heading style and title visibility become two settings (a theme-level style, a per-box show or hide). The existing Caps look stays the default.",
    "The adaptive floor here is a lab script that edits sizes after drawing. A real version would raise the tile CSS for the roles that never overflow and use the existing fit checks for the rest."
  ],
  recommendation: "Adopt the adaptive floor (not the universal one) and the hierarchy pass as default changes after a per-tile review; ship Quiet and Editorial as theme options; make title visibility a per-box option. Keep Caps the default for existing themes.",
  echo: "Check text size and overflow on the Echo Show 8 (1280 by 800) and Show 5 (960 by 480): Agenda, Week ahead and Next hours labels first.",
  scenes: [
    sc("everyday-land", "Everyday, landscape", { layout: "everyday", themes: ["dark", "light", "newspaper"] }),
    sc("everyday-port", "Everyday, portrait", { layout: "everyday", viewport: [1080, 1920], themes: ["dark", "newspaper"] }),
    sc("everyday-small", "Everyday on an Echo Show 8 (1280x800)", { layout: "everyday", viewport: [1280, 800], themes: ["dark", "newspaper"] }),
    sc("everyday-echo5", "Everyday on an Echo Show 5 (960x480)", { layout: "everyday", viewport: [960, 480], themes: ["dark"] }),
    sc("agenda-small", "Agenda, smallest box", { tile: "agenda", grid: [8, 6], fx: { events: "busy" }, themes: ["dark", "japandi"] }),
    sc("week-wide", "Week ahead", { tile: "week", grid: [48, 10], fx: { events: "busy" }, themes: ["dark", "light"] }),
    sc("list", "Grocery list, usual box", { tile: "list", grid: [12, 14], themes: ["dark", "light"] })
  ],
  variants: [
    v("quiet", "Quiet headings", V("quiet").css), v("editorial", "Editorial headings", V("editorial").css), v("hidden", "Titles hidden", HIDE),
    v("quietHier", "Quiet + hierarchy", V("quiet").css + HIER, FLOOR(17).replace("ADAPT = true", "ADAPT = true")), v("editorialHier", "Editorial + hierarchy", V("editorial").css + HIER, FLOOR(17)),
    v("floor15", "Floor 15 px", "", FLOOR(15)), v("floorAdaptive", "Adaptive floor", "", FLOOR(17))
  ]
};
