// Experiment 1: a Next hours chart that follows the theme.
const fs = require("node:fs"), path = require("node:path");
const code = fs.readFileSync(path.join(__dirname, "nexthours", "chart.js"), "utf8");
const v = (id, name, desc) => ({ id, name, desc, css: CSS[id], js: 'const LV = "' + id + '";\n' + code });
// the built-in tile paints a dark card in every theme (.m-stage); these let the card, its text and its summary follow the theme
const THEMED = 'html.light [data-type="nexthours"].m-stage,html.tcol [data-type="nexthours"].m-stage,[data-type="nexthours"].m-stage{background:var(--card);--fg:inherit;--fg2:inherit;--fg3:inherit;--dim:inherit;--faint:inherit;--text:inherit;--text-dim:inherit;color:var(--fg)}';
const CSS = {
  adapt: THEMED + '.v-nexthours .ovl{text-shadow:none} .v-nexthours .tl span{color:var(--text-dim)}',
  quiet: THEMED + '.v-nexthours .ovl{text-shadow:none} .v-nexthours .tl span{color:var(--text-dim)} .v-nexthours .tl b{font-weight:500;letter-spacing:.02em}',
  bold: THEMED + '.v-nexthours .ovl{text-shadow:none} .v-nexthours .tl span{color:var(--text-dim);font-size:24px} .v-nexthours .tl b{font-size:36px}'
};
module.exports = {
  id: "nexthours", order: 1, title: "Theme-adaptive Next Hours chart",
  label: "universal improvement",
  affects: { existing: "yes: light, Nordic, Japandi, Newspaper and other light or see-through themes get a card that matches them; dark themes barely change", new: "yes", optin: "no switch needed" },
  summary: "Today the chart (and the other chart-style tiles: Radar, Planes, Space station, Camera) always draws a near-black card with hard-coded pale colors, whatever theme you pick. On a light theme it looks like a hole in the dashboard. These alternatives draw the same chart with the theme's own text, accent and card colors.",
  alternatives: {
    base: "Current v0.8.1: fixed dark card and fixed colors in every theme.",
    adapt: "A. Same chart, themed. Card, text, rain blue and event labels follow the theme; line stays warm amber (darker on light themes). Smallest change, keeps today's identity.",
    quiet: "B. Quiet. Thin line in the theme accent, no area fill, no emoji, rain as slim bars, faint grid. Reads as part of an editorial layout.",
    bold: "C. Across-the-room. About 30% larger type and a thicker accent line, rain % labeled from 20%, solid accent event chips. Costs room: fewer labels fit on small boxes."
  },
  tradeoffs: [
    "The card follows the theme only for the Next hours tile in this lab; Radar, Planes, Space station and Camera keep their dark stage until a second step (their map and video content must stay dark).",
    "Colors are read once per draw from the theme tokens, so there is no extra cost on Echo Show Silk (same canvas calls as today).",
    "A (adapt) needs one darker blue for rain on light themes; the lab uses #2563b8 locally. The permanent version would use a theme token (see the bug-fix PR for light-theme status colors).",
    "C trades density for legibility; on the smallest box it drops event labels earlier."
  ],
  recommendation: "Ship A for everyone as a bug-level fix (the dark card on a light theme is the problem). Offer B and C only as a per-tile 'Chart style' choice if you want them; they are not needed to fix the mismatch.",
  echo: "Same canvas drawing as today. No new work per frame. A quick check on the Echo that the card color transition is not visible (the .view fade is 1.2 s) is enough.",
  scenes: [
    { id: "medium", name: "Usual size (26x18)", tile: "nexthours", grid: [26, 18], themes: ["dark", "light", "newspaper", "japandi"] },
    { id: "small", name: "Smallest box (12x8)", tile: "nexthours", grid: [12, 8], themes: ["dark", "light", "japandi"] },
    { id: "portrait", name: "Portrait column (20x26)", tile: "nexthours", grid: [20, 26], themes: ["dark", "light"] },
    { id: "wide", name: "Wide strip (40x12)", tile: "nexthours", grid: [40, 12], themes: ["dark", "light"] }
  ],
  variants: [
    v("adapt", "A. Same chart, themed"), v("quiet", "B. Quiet line"), v("bold", "C. Across-the-room")
  ]
};
