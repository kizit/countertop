// Stage 2R, R7: per-box composition, extended. Capabilities approved in principle (not every example): framed or frameless,
// title override (show, hide, align, rename), accent, padding, surface and edge, vertical alignment, opacity and tint.
// All are simulated with CSS aimed at single boxes on the real Everyday layout; nothing reads or writes a schema.
// Each override resolves through the theme's own tokens (--accent, --inset, --surface-line, --pad-*), so switching theme keeps the intent.
// Tints use an opacity overlay (no color-mix), which also works on the Echo's browser.
const base = require("./07-per-box.js");
const T = t => '.card[data-type="' + t + '"]';
const INK = base.variants[0].js;
const FRAMELESS = t => `${T(t)}{background:transparent!important;border-color:transparent!important;box-shadow:none!important;backdrop-filter:none!important}`;
const TINT = (t, o) => `${T(t)}{position:relative;isolation:isolate} ${T(t)}::before{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--accent);opacity:${o};z-index:-1;pointer-events:none}`;
const VALIGN = (t, a) => `${T(t)}{display:flex;flex-direction:column;justify-content:${a}}`;
const SURFACE = {
  outlined: t => `${T(t)}{background:transparent!important;box-shadow:none!important;backdrop-filter:none!important;border:2px solid var(--surface-line)!important}`,
  soft: t => `${T(t)}{background:var(--inset)!important;border-color:transparent!important;box-shadow:none!important}`,
  raised: t => `${T(t)}{box-shadow:0 10px 28px rgba(0,0,0,.28)!important}`
};
const css = {
  surface: [SURFACE.outlined("list"), SURFACE.soft("agenda"), SURFACE.raised("clock"), SURFACE.soft("tip"), SURFACE.outlined("dinner")].join("\n"),
  valign: [VALIGN("clock", "center"), VALIGN("tip", "flex-end"), VALIGN("dinner", "center"), `${T("clock")}{text-align:center}`].join("\n"),
  tint: [TINT("list", .12), TINT("dinner", .2), TINT("tip", .3), `${T("tip")} h3,${T("tip")} .t{color:var(--text)!important}`].join("\n"),
  titles: `${T("list")} h3,${T("agenda")} h3,${T("tip")} h3{display:none!important} ${T("dinner")} h3{text-align:center!important;color:var(--accent)!important;text-transform:none;letter-spacing:0;font-size:24px}
${T("list")}{padding-top:calc(var(--pad-y) + 6px)}`
};
// "composed": the layout a person might build with all of it: open areas for reading, filled areas for emphasis
css.composed = [FRAMELESS("agenda"), FRAMELESS("week"), `.m-week .day{background:transparent!important;border:0!important;border-top:2px solid var(--surface-line)!important;border-radius:0!important}`,
  css.titles, TINT("list", .1), TINT("tip", .3), `${T("tip")} h3,${T("tip")} .t{color:var(--text)!important}`, VALIGN("clock", "center"), `${T("clock")}{text-align:center}`,
  SURFACE.outlined("dinner"), `${T("dinner")} h3{display:block!important}`].join("\n");
const v = (id, name, c) => ({ id, name, css: c, js: INK });
module.exports = {
  id: "r-perbox", order: 17, track: "2R", refines: "perbox", title: "R7 · Per-box composition, extended",
  label: "opt-in customization (a per-box 'Appearance' section; nothing changes unless a box is edited)",
  affects: { existing: "no: every box inherits the theme until it is edited", new: "no, unless a starter layout uses overrides", optin: "yes" },
  summary: "The approved per-box capabilities are all shown on the real Everyday layout: surface and edge (outlined, soft, raised), vertical alignment (top, center, bottom), tint (an accent wash at a chosen strength), title overrides (hidden, centered, accent), and a 'composed' layout that combines open areas for reading with filled areas for emphasis. Each is shown on three themes, in portrait and landscape, and on the Echo Show 8 size, to prove the overrides survive a theme change and a different shape. The interactive editor mock below the pictures shows the controls themselves (progressive disclosure, stacks, touch and desktop).",
  alternatives: {
    base: "Current v0.8.1.",
    surface: "Surface and edge: Grocery and Breakfast outlined, Agenda and Tip on a soft inset, the clock raised with a shadow.",
    valign: "Vertical alignment: the clock and Breakfast centered in their boxes, the Tip bottom-aligned.",
    tint: "Tint: Grocery, Breakfast and Tip washed with the theme accent at 10 to 30 percent, text kept at full contrast.",
    titles: "Title override: titles hidden on Grocery, Agenda and Tip; Breakfast's centered in the accent color.",
    composed: "Composed: open Agenda and Week ahead, hidden titles on a tinted Grocery, a tinted Tip, a centered clock and an outlined Breakfast. All from the same few per-box options."
  },
  tradeoffs: [
    "Every option resolves through theme tokens, so the same overrides keep their meaning on Light, Newspaper and Japandi; the lab pictures show this.",
    "Frameless and tinted boxes depend on text contrast against the page background: the Tip tint is capped at 30 percent so text stays above 4.5:1 on the shown themes (check each theme in Stage 3).",
    "Progressive disclosure: Card and Title up front, the rest under 'More'. A rotating stack keeps each member's override; the stack's frame follows the first visible member (see the editor mock's Stack toggle).",
    "In the real editor these controls belong in the box's panel on the Echo, and in Layout Studio on a computer. The mock shows both; the lab cannot show the real editor yet because the options do not exist in the app."
  ],
  recommendation: "Build Card (framed, frameless) and Title (show, hide, align) first, then Surface and Tint as Advanced. Vertical alignment is cheap and useful for single-value tiles (clock, countdown). Keep padding as an Advanced option.",
  echo: "Frameless and tinted boxes over a photo or see-through background need a look on the Echo; confirm that tints composite as expected on Silk.",
  scenes: [
    { id: "everyday-land", name: "Everyday, landscape", layout: "everyday", themes: ["dark", "light", "newspaper"] },
    { id: "everyday-port", name: "Everyday, portrait", layout: "everyday", viewport: [1080, 1920], themes: ["dark", "light"] },
    { id: "everyday-small", name: "Everyday on an Echo Show 8 (1280x800)", layout: "everyday", viewport: [1280, 800], themes: ["dark", "japandi"] }
  ],
  variants: [v("surface", "Surface and edge", css.surface), v("valign", "Vertical alignment", css.valign), v("tint", "Tint", css.tint), v("titles", "Title override", css.titles), v("composed", "Composed", css.composed)]
};
