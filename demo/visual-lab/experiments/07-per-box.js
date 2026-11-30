// Experiment 7: per-box composition: what changes if each box could choose its own card style, title, accent and padding.
// Real Everyday layout, real tiles and themes; the "per-box" settings are simulated with CSS aimed at individual boxes
// (they do not exist in the app yet). The editing experience is a separate interactive prototype on the review page.
const T = t => '.card[data-type="' + t + '"]';
const FRAMELESS = t => `${T(t)}{background:transparent!important;border-color:transparent!important;box-shadow:none!important;backdrop-filter:none!important}`;
const MIXED = [FRAMELESS("agenda"), FRAMELESS("tip"), FRAMELESS("week"), `.m-week .day{background:transparent!important;border:0!important;border-top:2px solid var(--surface-line)!important;border-radius:0!important}`].join("\n");
const TITLES = `${T("list")} h3,${T("agenda")} h3,${T("tip")} h3{display:none!important}
  ${T("dinner")} h3{text-align:center!important;color:var(--accent)!important} ${T("list")}{padding-top:calc(var(--pad-y) + 6px)}`;
const ACCENTS = `${T("tip")}{background:var(--accent)!important;color:var(--ink,#fff)!important;border-color:transparent!important} ${T("tip")} h3,${T("tip")} .t{color:inherit!important;opacity:.85}
  ${T("list")}{border:2px solid var(--accent)!important} ${T("list")} h3{color:var(--accent)!important}
  ${T("agenda")}{border-left:6px solid var(--accent)!important}`;
const PAD = `${T("list")},${T("agenda")},${T("tip")},${T("dinner")}{padding:calc(var(--pad-y)*1.7) calc(var(--pad-x)*1.7)!important} ${T("clock")}{text-align:center}`;
const INK = `const ink = col => { const m = /^#([0-9a-f]{6})$/i.exec((col || "").trim()); if (!m) return "#fff"; const n = parseInt(m[1], 16), l = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; return l > .55 ? "#10141a" : "#fff"; };
[800, 2000, 3200].forEach(t => setTimeout(() => document.documentElement.style.setProperty("--ink", ink(getComputedStyle(document.documentElement).getPropertyValue("--accent"))), t));`;
const v = (id, name, css) => ({ id, name, css, js: INK });
module.exports = {
  id: "perbox", order: 7, title: "Per-box composition and editing",
  label: "opt-in customization (new per-box settings; nothing changes unless a box is edited)",
  affects: { existing: "no: every box inherits the theme until it is edited", new: "no, unless a starter layout uses overrides", optin: "yes: a per-box 'Appearance' section" },
  summary: "Today the theme decides how every box looks. These examples show what a layout could do if single boxes could override a few things: card style (framed, frameless), title (hidden, centered, accent), accent color and padding. Real Everyday layout and tiles; the overrides are simulated with CSS aimed at single boxes. The editing prototype (below the pictures) is a separate interactive mock-up of the controls.",
  alternatives: {
    base: "Current v0.8.1: every box uses the theme's card, title, padding and accent.",
    mixed: "A. Mixed framed and frameless: Agenda, Tip and Week ahead lose their cards (Week ahead gets hairline rules) while the chart, Grocery and Breakfast keep theirs. Hierarchy comes from contrast between framed and open areas.",
    titles: "B. Per-box titles: titles hidden on Grocery, Agenda and Tip; Breakfast's title centered in the accent color.",
    accents: "C. Per-box accent: Tip filled with the accent; Grocery outlined and titled in the accent; Agenda with an accent edge. Draws the eye; easy to overdo.",
    padding: "D. Roomier padding on text boxes (1.7x) with the clock centered. Shows that padding alone changes the calm of a layout."
  },
  tradeoffs: [
    "Per-box overrides are a schema addition on each box (a small 'style' object). Not proposed until you approve; this is the maximum set we would consider, and each could be dropped independently.",
    "Overrides must resolve through the existing theme tokens (--surface, --accent, --pad-*) rather than a parallel system, so changing the theme keeps the overrides' intent (a frameless box stays frameless, an accent box follows the new accent).",
    "Styling in rotating stacks: each tile in a stack should keep its own override; the stack's frame comes from the first visible tile. See the prototype's 'Stack' toggle.",
    "More freedom means more ways to make a dashboard worse. Progressive disclosure (Card and Title up front, everything else under 'More') keeps the common case to two taps."
  ],
  recommendation: "Build only A (Card: framed / frameless) and B (Title: show / hide / align) first; they cover most real needs and are the least risky. Hold C and D for later, as Advanced options.",
  echo: "Frameless boxes remove the card's background, so text legibility over see-through or photo backgrounds must be checked on the Echo itself.",
  scenes: [
    { id: "everyday-land", name: "Everyday, landscape", layout: "everyday", themes: ["dark", "light", "newspaper"] },
    { id: "everyday-port", name: "Everyday, portrait", layout: "everyday", viewport: [1080, 1920], themes: ["dark"] },
    { id: "everyday-small", name: "Everyday on an Echo Show 8 (1280x800)", layout: "everyday", viewport: [1280, 800], themes: ["dark"] }
  ],
  variants: [v("mixed", "A. Mixed framed and frameless", MIXED), v("titles", "B. Per-box titles", TITLES), v("accents", "C. Per-box accent", ACCENTS), v("padding", "D. Roomier padding", PAD)]
};
