// Experiment 6: tile interiors and interactive controls: checklist styling, Home Assistant controls, and the surfaces of rows inside cards.
// Home Assistant: the Home and Sensor tiles draw their controls white-on-transparent, which disappears on light themes
// (a separate bug-fix PR makes them follow the theme). The first alternative ("themed") is that bug-fix look, so the
// alternatives are judged against a working control, not against a broken one.
const INK = `const ink = col => { const m = /^#([0-9a-f]{6})$/i.exec((col || "").trim()); if (!m) return "#fff"; const n = parseInt(m[1], 16), l = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; return l > .55 ? "#10141a" : "#fff"; };
const setInk = () => document.documentElement.style.setProperty("--ink", ink(getComputedStyle(document.documentElement).getPropertyValue("--accent")));
[800, 2000, 3200].forEach(t => setTimeout(setInk, t));`;
const HA_THEMED = `
.m-ha .hr{border-bottom-color:var(--surface-line)!important}
.m-ha .tg{background:var(--faint)!important} .m-ha .tg.on{background:var(--accent)!important} .m-ha .tg::after{background:#fff!important;box-shadow:0 1px 3px rgba(0,0,0,.35)}
.m-ha .run,.m-ha .chip,.m-ha .cbtn{background:var(--inset)!important;color:var(--text)!important;box-shadow:inset 0 0 0 1.5px var(--faint)}
.m-ha .chip.on,.m-ha .cbtn.on{background:var(--accent)!important;color:var(--ink,#fff)!important;box-shadow:none!important}
.m-ha .step{background:var(--inset)!important;box-shadow:inset 0 0 0 1.5px var(--faint)} .m-ha .step button{background:var(--surface-line)!important;color:var(--text)!important} .m-ha .step button:active{background:var(--accent)!important;color:var(--ink,#fff)!important}
.m-ha .msg.ask{color:var(--ink,#fff)!important}
.m-hs .row,.m-hs .tg{border-color:var(--surface-line)}`;
const HA = {
  themed: HA_THEMED,
  buttons: HA_THEMED + `
.m-ha .hl,.slot:not(.narrow) > .m-ha.wide .hl{grid-template-columns:1fr!important;gap:9px!important}
.m-ha .hr{position:relative;isolation:isolate;grid-template-columns:44px minmax(0,1fr) auto!important;background:var(--inset)!important;border:0!important;border-radius:18px!important;padding:12px 16px!important;min-height:64px}
.m-ha .hr:not(.off):not(.gone)::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--accent);opacity:.2}
.m-ha .hr:not(.off):not(.gone){box-shadow:inset 0 0 0 2px var(--accent)}
.m-ha .tg{display:none!important} .m-ha .st{font-weight:600;color:var(--text)}`,
  bigswitch: HA_THEMED + `
.m-ha .tg{width:92px!important;height:50px!important;border-radius:25px!important} .m-ha .tg::after{top:5px!important;left:5px!important;width:40px!important;height:40px!important} .m-ha .tg.on::after{transform:translateX(42px)!important}
.m-ha .tg::before{content:"Off";position:absolute;right:13px;top:50%;transform:translateY(-50%);font-size:17px;font-weight:600;color:#fff;opacity:.9} .m-ha .tg.on::before{content:"On";right:auto;left:14px;color:var(--ink,#fff)}
.m-ha .hr{padding:12px 0!important} .m-ha .step button{width:48px!important;height:48px!important;font-size:26px!important} .m-ha .chip,.m-ha .cbtn{padding:11px 20px!important;font-size:19px!important}`
};
const LIST = {
  circle: `.m-groc .gi i.cb{border-radius:50%!important;border-color:var(--faint)!important;width:30px!important;height:30px!important} .m-groc .gi.done i.cb{border-color:var(--accent)!important;background:var(--accent)!important;color:var(--ink,#fff)!important} .m-groc .gi{padding:7px 0} .m-groc .add input{background:var(--inset)!important;color:var(--text)!important;border-color:var(--surface-line)!important}`,
  rows: `.m-groc .gi{background:var(--inset);border-radius:14px;padding:10px 14px!important;margin-bottom:6px} .m-groc .gi i.cb{border-color:var(--faint)!important;border-radius:9px!important} .m-groc .gi.done{opacity:.7} .m-groc .gi.done i.cb{background:var(--accent)!important;border-color:var(--accent)!important;color:var(--ink,#fff)!important} .m-groc .gi > span{font-size:1.05em} .m-groc .add input{background:var(--inset)!important;color:var(--text)!important;border-color:var(--surface-line)!important}`,
  minimal: `.m-groc .gi i.cb{width:11px!important;height:11px!important;border:0!important;border-radius:50%;background:var(--accent)!important;font-size:0!important} .m-groc .gi.done i.cb{background:transparent!important;box-shadow:inset 0 0 0 2px var(--faint)} .m-groc .gi{padding:6px 0;gap:16px} .m-groc .gi.done > span{opacity:.4} .m-groc .add input{background:transparent!important;color:var(--text)!important;border:0!important;border-bottom:1px solid var(--faint)!important;border-radius:0!important}`
};
const ROWS = {
  inset: `.li,.m-stocks .sk,.m-world .wc{background:var(--inset);border-radius:14px;border-bottom:0!important;padding:10px 16px!important;margin-bottom:7px} .m-today .li{border-left:5px solid var(--ec,transparent)}`,
  outline: `.li,.m-stocks .sk,.m-world .wc{border:1.5px solid var(--surface-line)!important;border-radius:10px;padding:9px 14px!important;margin-bottom:7px}`,
  airy: `.li,.m-stocks .sk,.m-world .wc{border-bottom:0!important;padding:14px 0!important}`
};
const WITH = css => ({ css, js: INK });
const v = (id, name, group, css) => ({ id, name, group, css, js: INK });
const rowScenes = [["agenda", [12, 12]], ["stocks", [12, 10]], ["worldclock", [12, 8]]].map(([t, g]) => ({ id: "rows-" + t, name: t + ", usual size", group: "rows", tile: t, grid: g, themes: ["dark", "light", "newspaper"] }));
module.exports = {
  id: "interiors", order: 6, title: "Tile interiors and interactive controls",
  label: "mixed: themed controls and 48 px touch targets = universal improvements; checklist and row styles = opt-in or per-theme",
  affects: { existing: "controls: yes (fixes light themes); touch target size: yes (slightly larger); list and row styles: no unless chosen", new: "yes", optin: "list and row styles could become 'Surface' options in the theme, next to the existing Classic / Flat / Soft / Outline / Glass tile edges" },
  summary: "How the things inside a tile look and feel to touch. Three groups, each against the current look: Home Assistant controls (rendered against a test Home Assistant), the list's checkboxes, and the surfaces of rows inside cards (Agenda, Stocks, World clocks).",
  groups: { ha: "Home Assistant controls (the 'themed' version is the bug-fix look)", list: "List and checklist styling", rows: "Row surfaces inside cards" },
  alternatives: {
    base: "Current v0.8.1.",
    themed: "A. Themed controls: the same shapes with colors from the theme, so they work on light themes. This is the bug-fix reference, not a redesign.",
    buttons: "B. Whole-row buttons: each thing is a rounded button, filled when on; no separate switch. Large, obvious touch target.",
    bigswitch: "C. Large labeled switch: 92x50 switch with On / Off text and 48 px steppers and chips for fingers.",
    circle: "D. Circle checks: round checkbox, theme-colored border.",
    rowsList: "E. Rows: each item is an inset rounded row.",
    minimal: "F. Minimal: a dot instead of a box; done items hollow and faded.",
    inset: "G. Inset rows: every row sits on a softly shaded rounded surface.",
    outline: "H. Outlined rows: a fine outline around each row.",
    airy: "I. Airy: no dividers or surfaces, just more space."
  },
  tradeoffs: [
    "Whole-row buttons (B) show state at a glance from across a room and are easier to hit, but they use more height (a row is about 64 px, so a tile holds one or two fewer things). In a wide tile they could sit two to a row.",
    "48 px (C) is the usual touch-target recommendation; the current switch is 72x40 and the stepper buttons 37 px, below it. Echo touch accuracy at 48+ px should be confirmed on the device.",
    "The list's check border is white-on-transparent today, so unchecked boxes vanish on light themes; D to F use a theme color.",
    "Inset and outlined rows add chrome; combined with a tile edge from the theme they can feel boxed-in. Airy is the lightest but loses row separation in long lists.",
    "The lab only exercises Home (lights, switch, lock, cover) and Sensor with the test Home Assistant. Thermostat and media controls use the same styles but are not shown."
  ],
  recommendation: "Adopt A as the bug fix, then C's larger touch targets as a default change (they only grow by a few pixels). Offer B as an opt-in 'Buttons' style for Home. For lists, D (circle checks) is the safest default change; E to F can wait for the theme 'Surface' options.",
  echo: "Touch size and press feedback must be tried on a real Echo: confirm 48 px targets are reliable and the fill states are visible in sunlight-bright rooms.",
  scenes: [
    { id: "ha", name: "Home and Sensor tiles", group: "ha", ha: true, clip: { x: 0, y: 0, width: 1100, height: 660 }, themes: ["dark", "light", "japandi"] },
    { id: "list", name: "List, usual size", group: "list", tile: "list", grid: [12, 12], themes: ["dark", "light", "newspaper"] },
    { id: "list-wide", name: "List, wide", group: "list", tile: "list", grid: [30, 9], themes: ["dark", "light"] }
  ].concat(rowScenes),
  variants: [
    v("themed", "A. Themed controls", "ha", HA.themed), v("buttons", "B. Whole-row buttons", "ha", HA.buttons), v("bigswitch", "C. Large labeled switch", "ha", HA.bigswitch),
    v("circle", "D. Circle checks", "list", LIST.circle), v("rowsList", "E. Rows", "list", LIST.rows), v("minimal", "F. Minimal dots", "list", LIST.minimal),
    v("inset", "G. Inset rows", "rows", ROWS.inset), v("outline", "H. Outlined rows", "rows", ROWS.outline), v("airy", "I. Airy rows", "rows", ROWS.airy)
  ]
};
