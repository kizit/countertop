// Experiment R1 (Stage 2R): Next hours, refined. Alternative A is approved as the theme-adaptive foundation.
// New here: a hybrid of A and C (A's warm gradient, identity and density, with C's readability for the labels that matter),
// evening shading that arrives gradually instead of a gray block, and Quiet kept as an optional style. Same chart code as experiment 1.
const base = require("./01-nexthours.js");
const fs = require("node:fs"), path = require("node:path");
const code = fs.readFileSync(path.join(__dirname, "nexthours", "chart.js"), "utf8");
const css = base.variants.find(v => v.id === "adapt").css;      // the foundation's card and token fix, shared by every variant here
const v = (id, name) => ({ id, name, css, js: 'const LV = "' + id + '";\n' + code });
const adapt = base.variants.find(v => v.id === "adapt"), quiet = base.variants.find(v => v.id === "quiet");
module.exports = {
  id: "r-nexthours", order: 11, track: "2R", refines: "nexthours", title: "R1 · Next hours chart, refined",
  label: "universal improvement (foundation approved); style choices optional",
  affects: { existing: "yes, same as experiment 1: the chart follows the theme. The hybrid also improves label legibility for everyone", new: "yes", optin: "Quiet remains an optional chart style (a per-tile choice, if you want it)" },
  summary: "A is approved as the foundation. This round tests (1) a hybrid of A and C that keeps A's warm gradient, identity and density but makes the labels that matter easier to read from across a room (the high and low always labeled and larger, a halo behind temperatures, clearer event and rain labels), and (2) evening shading that eases in after sunset and out before sunrise, in a warm dusk tone, instead of a flat gray block. Events, weather, sunrise and sunset, and rain are all kept. New fixtures: a busy day with many events, and a late-afternoon moment so the evening transition is in view.",
  alternatives: {
    base: "Current v0.8.1.",
    adapt: "A. Foundation (approved in round 1): the same chart in theme colors, with the original hour-by-hour night blocks.",
    dusk: "A + dusk. The foundation with only the shading changed: night eases in over 90 minutes after sunset and out before sunrise; on light themes a dusky violet with a faint warm glow at the horizon.",
    hybrid: "A + C hybrid. The foundation, dusk shading, and C's legibility where it counts: the high and low are always labeled and larger, temperature text has a halo, rain percentages show from 25%, event labels have a fine outline.",
    quiet: "Quiet (kept as an option): thin accent line, no fill or emoji, hour grid.",
    quietDusk: "Quiet + dusk: the Quiet style with the same eased evening shading."
  },
  tradeoffs: [
    "The halo, larger labels and always-on high/low labels add a little ink: on the smallest box they are dropped with the other labels, as today.",
    "Dusk shading is computed per pixel column when the chart draws (a few hundred small rectangles, about the cost of the existing hour blocks). It runs only on redraw, not per frame. Confirm on the Echo that it still draws within a frame budget.",
    "On a see-through theme the halo takes the card color, which can be nearly transparent; there it reads as no halo, as the photo behind is the background.",
    "A busy day shows up to six events; later ones are dropped, as today. A denser event treatment is a possible later step."
  ],
  recommendation: "Make the hybrid the default chart: it keeps what you like about A and fixes the label legibility. Keep Quiet + dusk as an optional per-tile style.",
  echo: "Per-column evening shading and larger canvas text on the real Echo. Check that the chart still redraws smoothly once a minute.",
  scenes: [
    { id: "medium", name: "Usual size (26x18)", tile: "nexthours", grid: [26, 18], themes: ["dark", "light", "newspaper", "japandi"] },
    { id: "late", name: "Late afternoon (4:30 PM) so evening is in view", tile: "nexthours", grid: [26, 18], now: "2026-11-19T16:30:00-07:00", themes: ["dark", "light", "japandi"] },
    { id: "busy", name: "A busy day: many events", tile: "nexthours", grid: [26, 18], fx: { events: "busy" }, themes: ["dark", "light"] },
    { id: "small", name: "Smallest box (12x8)", tile: "nexthours", grid: [12, 8], themes: ["dark", "light"] },
    { id: "portrait", name: "Portrait column (20x26)", tile: "nexthours", grid: [20, 26], viewport: [1080, 1920], themes: ["dark", "light"] },
    { id: "wide", name: "Wide strip (40x12)", tile: "nexthours", grid: [40, 12], themes: ["dark", "light"] }
  ],
  variants: [adapt, v("dusk", "A + dusk"), v("hybrid", "A + C hybrid"), quiet, v("quietDusk", "Quiet + dusk")]
};
