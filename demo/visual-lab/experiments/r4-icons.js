// Stage 2R, R4: icons, refined. Mono and accent line icons are approved. New: weather icons that are selectively
// colored (sun, moon, rain, snow...) while everything else stays mono or accent, and line icons drawn on the Next hours
// canvas (the lab chart converts Lucide's shapes to Path2D, so no runtime dependency). Emoji, Simple symbols and Words
// remain preferences. Icon roles (the rule a real version would follow):
//   functional    (buttons, checkboxes, lock/unlock, add/remove): always drawn as icons, never depend on the emoji preference
//   informational (weather, sun/moon, plane, pin, sports): follow the Icons preference (Emoji / Symbols / Line / Colored line / Words)
//   decorative    (sparkles, confetti): follow the preference and disappear in Words mode
const fs = require("node:fs"), path = require("node:path");
const base = require("./04-icons.js"), nh = require("./01-nexthours.js");
const dir = path.join(__dirname, "icons", "lucide");
const code = fs.readFileSync(path.join(__dirname, "nexthours", "chart.js"), "utf8");
const line = base.variants.find(v => v.id === "line"), accent = base.variants.find(v => v.id === "lineAccent");
const ICON_JS = line.js;
// [dark, light] colors; light values are darker so a 1.8 px stroke keeps 3:1 against a white card
const COL = { sun: ["#ffc857", "#b36b00"], "cloud-sun": ["#ffc857", "#b36b00"], moon: ["#c6b6ff", "#6b4fc2"], "cloud-rain": ["#6cb6ff", "#1f6fc2"], "cloud-lightning": ["#ffd84d", "#a86a00"],
  "cloud-snow": ["#bfe3ff", "#2d79b5"], droplet: ["#6cb6ff", "#1f6fc2"], sunrise: ["#ffab5c", "#b34f00"], sunset: ["#ff9b73", "#b8420f"], thermometer: ["#ff8a80", "#c0392b"] };
const colorCss = Object.entries(COL).map(([n, [d, l]]) => `.lic-${n}{color:${d}} html.light .lic-${n}{color:${l}}`).join("\n");
const COLORED_JS = ICON_JS.replace('s.className = "lic";', 's.className = "lic lic-" + n;');
const MAPSRC = `const MAPJ = ${JSON.stringify({})};`;
// the map from emoji to icon names lives in 04's JS text; read it back for the canvas
const mapJson = /const MAP = (\{.*?\}), ICONS/.exec(ICON_JS)[1], iconsJson = /ICONS = (\{.*?\});\nconst RX/s.exec(ICON_JS)[1];
const canvas = col => `window.__LAB_ICONMAP = ${mapJson}; window.__LAB_ICONS = ${iconsJson}; window.__LAB_ICONCOL = ${col ? JSON.stringify(COL) : "{}"};\nconst LV = "hybridLine";\n` + code;
const adapt = nh.variants.find(v => v.id === "adapt");
const wrapJs = (js, col) => canvas(col) + "\n" + js;
module.exports = {
  id: "r-icons", order: 14, track: "2R", refines: "icons", title: "R4 · Icons: colored weather, canvas, roles",
  label: "opt-in customization (Icons preference grows: Emoji, Symbols, Line, Colored line, Words)",
  affects: { existing: "no: Emoji stays the default", new: "line or colored line could be the default for new installs", optin: "yes, in Settings > Icons" },
  summary: "Mono and accent line icons are approved. This round adds weather icons that are selectively colored (sun amber, moon lavender, rain and droplet blue, snow pale blue, lightning yellow; clouds and everything else stay in the text or accent color), shows the line icons on the Next hours canvas where emoji are drawn today, and states which icons are functional, informational or decorative so buttons never depend on the preference.",
  alternatives: {
    base: "Current v0.8.1: color emoji.",
    mono: "Line icons in the text color (approved).",
    accent: "Line icons in the accent color (approved).",
    colored: "Colored line icons: weather and sun/moon icons carry color (darker on light themes for contrast); clouds, plane, pin stay in the text color.",
    coloredAccent: "Colored line icons for weather, accent color for other informational icons."
  },
  tradeoffs: [
    "Color adds meaning (rain is blue, sun is amber) but costs calm. In a dense layout like Everyday, colored icons compete with the accent; the mono and accent styles stay quieter.",
    "Light themes use darker versions of the same hues so a thin stroke keeps 3:1 against the card. Stage 3 should check every theme.",
    "The Next hours chart draws its icons with Path2D built from the same SVG shapes, so no runtime dependency and no font. It needs one check on Silk (Path2D is supported there, but confirm).",
    "Roles: functional icons (buttons, checkboxes, lock, add, remove) always show; informational icons follow the preference; decorative ones disappear in Words mode. This fixes the bug where buttons lost their icons under No emoji."
  ],
  recommendation: "Add Line and Colored line to the Icons preference, with Emoji staying the default for existing users. Draw functional icons from the same bundled set so they never depend on the preference.",
  echo: "Check Path2D line icons on the Next hours chart and the color of thin strokes on the real Echo display, and compare against the emoji the Echo shows today.",
  scenes: [
    { id: "nexthours", name: "Next hours (canvas icons)", tile: "nexthours", grid: [48, 14], themes: ["dark", "light"], metrics: false },
    { id: "weather", name: "Weather", tile: "weather", grid: [14, 6], themes: ["dark", "light", "japandi"] },
    { id: "forecast", name: "Forecast", tile: "forecast", grid: [12, 16], themes: ["dark", "light", "newspaper"] },
    { id: "week", name: "Week ahead", tile: "week", grid: [48, 10], themes: ["dark", "light"] },
    { id: "sunmoon", name: "Sun and Moon", tile: "sunmoon", grid: [12, 8], themes: ["dark", "light"] },
    { id: "everyday", name: "Everyday, landscape", layout: "everyday", themes: ["dark", "light"] }
  ],
  variants: [
    { id: "mono", name: "Line icons (mono)", css: line.css + adapt.css, js: wrapJs(ICON_JS, false) },
    { id: "accent", name: "Line icons (accent)", css: accent.css + adapt.css, js: wrapJs(ICON_JS, false) },
    { id: "colored", name: "Colored line icons", css: line.css + adapt.css + "\n" + colorCss, js: wrapJs(COLORED_JS, true) },
    { id: "coloredAccent", name: "Colored line + accent", css: line.css + adapt.css + "\n" + colorCss + "\n.lic-plane,.lic-map-pin{color:var(--accent)}", js: wrapJs(COLORED_JS, true) }
  ]
};
