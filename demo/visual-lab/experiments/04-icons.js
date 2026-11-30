// Experiment 4: iconography. Today: color emoji, or "Simple symbols", or "No emoji" (words), chosen in Settings.
// New here: real line icons (Lucide, ISC license, 15 icons copied into experiments/icons/lucide) drawn in the theme's
// own text or accent color. The lab swaps the emoji in the page's text for inline SVG after each draw; the existing
// Simple symbols and No emoji modes are the app's own (a config override, nothing else).
const fs = require("node:fs"), path = require("node:path");
const dir = path.join(__dirname, "icons", "lucide");
const inner = n => fs.readFileSync(path.join(dir, n + ".svg"), "utf8").replace(/^[\s\S]*?>\s*/, "").replace(/<\/svg>\s*$/, "").replace(/\s+/g, " ").trim();
const MAP = { "☀": "sun", "🌤": "cloud-sun", "⛅": "cloud-sun", "🌥": "cloud-sun", "☁": "cloud", "🌦": "cloud-rain", "🌧": "cloud-rain", "☔": "cloud-rain",
  "⛈": "cloud-lightning", "🌩": "cloud-lightning", "🌨": "cloud-snow", "❄": "cloud-snow", "🌫": "cloud-fog", "🌙": "moon", "🌛": "moon", "🌅": "sunrise", "🌄": "sunrise",
  "🌇": "sunset", "🌆": "sunset", "💧": "droplet", "🌡": "thermometer", "💨": "wind", "✈": "plane", "📍": "map-pin" };
const ICONS = {}; for (const n of new Set(Object.values(MAP))) ICONS[n] = inner(n);
const JS = `
const MAP = ${JSON.stringify(MAP)}, ICONS = ${JSON.stringify(ICONS)};
const RX = new RegExp("(" + Object.keys(MAP).join("|") + ")[\\\\uFE0E\\\\uFE0F]?", "gu");
const svg = n => { const s = document.createElement("span"); s.className = "lic"; s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONS[n] + '</svg>'; return s; };
let busy = false;
const swap = () => {
  if (busy) return; busy = true;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), hits = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.parentNode.closest("script,style,.lic,canvas")) continue; RX.lastIndex = 0; if (RX.test(n.nodeValue)) hits.push(n); }
  hits.forEach(n => {
    const f = document.createDocumentFragment(); let last = 0, m; RX.lastIndex = 0;
    while ((m = RX.exec(n.nodeValue))) { f.append(n.nodeValue.slice(last, m.index)); f.append(svg(MAP[m[1]])); last = m.index + m[0].length; }
    f.append(n.nodeValue.slice(last)); n.replaceWith(f);
  });
  busy = false;
};
new MutationObserver(() => requestAnimationFrame(swap)).observe(document.documentElement, {childList: true, subtree: true});
[500, 1500, 2500, 3300].forEach(t => setTimeout(swap, t));`;
const CSS = ".lic{display:inline-block;width:1em;height:1em;vertical-align:-.14em;line-height:1} .lic svg{width:100%;height:100%;display:block}";
module.exports = {
  id: "icons", order: 4, title: "Iconography alternatives",
  label: "opt-in customization (a new 'Line icons' choice next to Emoji, Simple symbols and No emoji)",
  affects: { existing: "no: Emoji stays the default", new: "could be the default for new installs if you prefer", optin: "yes, an extra choice in Settings > Icons" },
  summary: "Weather, sun, moon and rain glyphs are color emoji, which look different on every device (the Echo's emoji font is not the Mac's) and cannot follow a theme. The app already offers Simple symbols (text glyphs) and No emoji (words). Here are the same screens with those two, and with real line icons that take the theme's text or accent color.",
  alternatives: {
    base: "Current v0.8.1: color emoji (Settings > Icons > Emoji).",
    symbols: "A. Simple symbols (existing option): one-color text glyphs. Small and quick but uneven: some glyphs are hairline, some heavy.",
    words: "B. No emoji / words only (existing option): the glyphs disappear and the words remain.",
    line: "C. Line icons in the text color (new): even stroke, scales with the text, matches any theme including Newspaper.",
    lineAccent: "D. Line icons in the accent color (new): same icons tinted with the theme accent for more character."
  },
  tradeoffs: [
    "Line icons (Lucide, ISC license) are vector, so they stay sharp at any size and cost nothing to load beyond about 2 KB of SVG for the 16 icons used here. No new dependency or network request.",
    "The lab swaps emoji for SVG after each draw. A real version would have tiles ask for an icon by name (icon('rain')), so it also works on canvases (the Next hours chart still shows emoji in this lab) and in words-only mode.",
    "Only weather, sun, moon, rain and plane emoji are mapped; sports, holidays and recipes keep their emoji, because there is no equivalent line icon for a turkey or a team crest.",
    "Functional icons (buttons, checkboxes, the Home controls) are a separate matter: they must never depend on this setting (see the bug-fix PR for icons vanishing under No emoji)."
  ],
  recommendation: "Offer C and D as a new Icons choice, keep Emoji as the default for existing users, and let Newspaper, Minimal and Japandi default to line icons for new installs. Build functional icons on the same icon() helper so they never vanish.",
  echo: "Emoji rendering on the Echo's Silk browser is the reason to care: check how the existing color emoji and the SVG icons look there side by side. Inline SVG is cheap but confirm no slowdown on the Week ahead tile.",
  scenes: [
    { id: "week", name: "Week ahead (48x10)", tile: "week", grid: [48, 10], themes: ["dark", "light", "newspaper"] },
    { id: "weather", name: "Weather", tile: "weather", grid: [14, 6], themes: ["dark", "light", "japandi"] },
    { id: "forecast", name: "Forecast", tile: "forecast", grid: [12, 16], themes: ["dark", "newspaper"] },
    { id: "sunmoon", name: "Sun and Moon", tile: "sunmoon", grid: [12, 8], themes: ["dark", "light"] },
    { id: "everyday", name: "Everyday, landscape", layout: "everyday", themes: ["dark", "newspaper"] },
    { id: "everyday-port", name: "Everyday, portrait", layout: "everyday", viewport: [1080, 1920], themes: ["dark"] }
  ],
  variants: [
    { id: "symbols", name: "A. Simple symbols (existing)", general: { emoji: "Simple symbols" } },
    { id: "words", name: "B. Words only (existing)", general: { emoji: "No emoji" } },
    { id: "line", name: "C. Line icons", css: CSS, js: JS },
    { id: "lineAccent", name: "D. Accent line icons", css: CSS + " .lic{color:var(--accent)}", js: JS }
  ]
};
