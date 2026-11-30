// Experiment 2: heading styles, a minimum text size, and information hierarchy.
// Headings today are `.card h3`: small, uppercase, letter-spaced, dim. The variants change only that rule (and, for
// "floor", lift any text under 17px to 17px after the tiles draw). No tile is edited.
const HEAD = {
  quiet: '.card h3{text-transform:none;letter-spacing:0;font-size:22px;font-weight:500;color:var(--text-dim)} .card h3 small{font-size:17px}',
  editorial: '.card h3{font-family:var(--font-display);text-transform:none;letter-spacing:0;font-size:28px;font-weight:400;color:var(--text);padding-bottom:6px;margin-bottom:12px;border-bottom:1px solid var(--surface-line)} .card h3 small{font-size:17px}'
};
// Raises every piece of text smaller than 17px (at the 1920 px design width, scaled with the screen) to 17px.
const FLOOR = `
const MIN = 17;
const bump = () => {
  const k = Math.max(.5, innerWidth / 1920), floor = MIN * k;
  document.querySelectorAll("body *").forEach(el => {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs && fs < floor - .4) el.style.fontSize = floor + "px";
  });
};
[1800, 2600, 3300].forEach(t => setTimeout(bump, t));`;
module.exports = {
  id: "typography", order: 2, title: "Typography, heading styles and hierarchy",
  label: "mixed: floor = proposed default change; heading styles = opt-in theme option",
  affects: { existing: "floor: yes, a few captions grow (about 15 to 17 px at 1080p); heading styles: no, Caps stays the default unless a theme chooses otherwise", new: "yes", optin: "heading style is a new theme option (Caps / Quiet / Editorial); themes such as Newspaper could default to Editorial" },
  summary: "Tile headings are currently always small uppercase letters, and a lot of secondary text is 13 to 15 px, which is hard to read from across a room. Three heading treatments and one 'minimum size' rule are tried on the Everyday layout and a few tiles, same data and themes.",
  alternatives: {
    base: "Current v0.8.1: Caps headings (16 px, uppercase, spaced). Secondary text as small as 13 px.",
    quiet: "A. Quiet headings: sentence case, 22 px, medium weight, dim color. Friendlier, closer to how the big tiles (Next hours, Week ahead) already look.",
    editorial: "B. Editorial headings: the theme's display font at 28 px with a hairline rule. Best with serif or characterful themes (Newspaper, Mid-century); heavier on dense dashboards.",
    floor: "C. Minimum text size only: headings unchanged, nothing below 17 px (at 1080p). Measures the readability gain alone."
  },
  tradeoffs: [
    "Bigger headings and a size floor use more space. Tiles that pack many rows (Agenda, Week ahead at the smallest size) get tighter or drop a row.",
    "Editorial depends on the display font. On System / Default fonts it falls back to the body face, so it looks like Quiet with a rule.",
    "The floor here is a lab script that edits sizes after drawing; a real version would change the tile CSS (about 20 rules) and be tested with the existing fit checks.",
    "Heading style would be a theme setting, which is a schema addition. Not proposed for production until you approve."
  ],
  recommendation: "Adopt the size floor (C) as a default change, with the few tiles that overflow fixed individually. Offer heading style as an opt-in theme option; keep Caps the default for existing themes, and let Newspaper and Mid-century default to Editorial.",
  echo: "Text size changes affect layout fitting on the 1280x800 Echo Show 8 and the 960x480 Echo Show 5. Needs a look on a real device, especially Agenda and Week ahead.",
  scenes: [
    { id: "everyday-land", name: "Everyday, landscape", layout: "everyday", themes: ["dark", "light", "newspaper"] },
    { id: "everyday-port", name: "Everyday, portrait", layout: "everyday", viewport: [1080, 1920], themes: ["dark", "newspaper"] },
    { id: "everyday-small", name: "Everyday on an Echo Show 8 (1280x800)", layout: "everyday", viewport: [1280, 800], themes: ["dark", "newspaper"] },
    { id: "agenda-small", name: "Agenda, smallest box", tile: "agenda", grid: [8, 6], themes: ["dark", "japandi"] },
    { id: "list", name: "Grocery list, usual box", tile: "list", grid: [12, 14], themes: ["dark", "light"] },
  ],
  variants: [
    { id: "quiet", name: "A. Quiet headings", css: HEAD.quiet },
    { id: "editorial", name: "B. Editorial headings", css: HEAD.editorial },
    { id: "floor", name: "C. Minimum text size", js: FLOOR }
  ]
};
