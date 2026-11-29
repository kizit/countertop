// Stage 2R, R6: interiors and controls, refined. Approved: theme-aware controls and better touch targets. Added: whole-row Home
// controls that stay safe (locks, garage doors and alarms keep the app's two-tap confirmation and look different from
// ordinary rows), large labeled switches, real checklist examples (checked and unchecked, adding, deleting, completion,
// grocery and routine lists), and row surfaces without nested chrome. Built on experiment 6's variants.
const base = require("./06-interiors.js");
const V = id => base.variants.find(x => x.id === id);
const INK = V("themed").js;
const SAFE = `
/* secure things (locks, garage doors, alarms) read differently from ordinary rows: dashed outline, a "tap twice" caption, never filled by a single tap */
.m-ha .hr.secure{box-shadow:inset 0 0 0 2px var(--faint)!important;background:var(--inset)!important}
.m-ha .hr.secure::before{display:none!important}
.m-ha .hr.secure .nm::after{content:"Tap twice";display:block;font-size:15px;color:var(--text-dim);font-weight:400;margin-top:2px}`;
const SECURE_JS = `
const t = TYPES.ha, o = t.render;
t.render = function(el){ o.apply(this, arguments); el.querySelectorAll(".hr").forEach(r => { if (r.querySelector('[data-act="lock"],[data-act="alarm"],[data-act="open"],[data-act="unlock"]') || /^(cover\\.garage|lock\\.|alarm_control_panel\\.)/.test(r.getAttribute("data-ha") || "")) r.classList.add("secure"); }); };`;
const ROWBTN = V("buttons").css + SAFE + `
.m-ha .hr{cursor:pointer} .m-ha .hr .cbtn{min-height:46px;padding:10px 20px!important;font-size:19px!important}`;
const ROWSWITCH = V("themed").css + `
.m-ha .hl,.slot:not(.narrow) > .m-ha.wide .hl{grid-template-columns:1fr!important;gap:9px!important}
.m-ha .hr{background:var(--inset)!important;border:0!important;border-radius:18px!important;padding:12px 16px!important;min-height:64px;grid-template-columns:44px minmax(0,1fr) auto!important}
.m-ha .tg{width:92px!important;height:50px!important;border-radius:25px!important} .m-ha .tg::after{top:5px!important;left:5px!important;width:40px!important;height:40px!important} .m-ha .tg.on::after{transform:translateX(42px)!important}
.m-ha .tg::before{content:"Off";position:absolute;right:13px;top:50%;transform:translateY(-50%);font-size:17px;font-weight:600;color:#fff;opacity:.9} .m-ha .tg.on::before{content:"On";right:auto;left:14px;color:var(--ink,#fff)}
.m-ha .step button{width:48px!important;height:48px!important;font-size:26px!important} .m-ha .chip,.m-ha .cbtn{padding:11px 20px!important;font-size:19px!important;min-height:46px}` + SAFE;
// completion: when every item is done the list says so, once, and the bar offers "Start over"
const COMPLETE_JS = `
const t = TYPES.list, o = t.render;
t.render = function(el){ o.apply(this, arguments);
  const bar = el.querySelector(".bar"), gi = [...el.querySelectorAll(".gi")]; if (!bar || !gi.length || el.querySelector(".lab-done")) return;
  if (gi.every(g => g.classList.contains("done"))){ const b = document.createElement("div"); b.className = "lab-done"; b.textContent = "All done"; bar.before(b); el.classList.add("is-done"); }
};`;
const COMPLETE_CSS = `.m-groc .lab-done{display:flex;align-items:center;gap:10px;margin:10px 0 4px;padding:12px 16px;border-radius:14px;background:var(--accent);color:var(--ink,#fff);font-size:22px;font-weight:600;letter-spacing:.2px}
.m-groc .lab-done::before{content:"✓";font-size:26px} .m-groc.is-done .gi{opacity:.6}`;
const L = css => ({ css, js: INK });
const LIST_CIRCLE = V("circle").css;
const NO_NEST = `.m-groc.editable .gl{gap:0} .m-groc .gi{background:transparent!important;box-shadow:none!important}`;
const listScene = (id, name, notes, extra) => Object.assign({ id, name, group: "list", tile: "list", grid: [12, 14], fx: { notes }, query: "&opt=" + encodeURIComponent(JSON.stringify({ list: "demo" })), themes: ["dark", "light"] }, extra || {});
const listScenes = [
  listScene("list-grocery", "Grocery list (some checked)", "demo", { themes: ["dark", "light", "newspaper"] }),
  listScene("list-routine", "Daily routine list", "routine"),
  listScene("list-typing", "Adding an item (typing)", "demo", { actions: async p => { await p.fill(".m-groc .add input", "Oat milk"); } }),
  listScene("list-done", "Completed list", "alldone"),
  listScene("list-empty", "Empty list", "empty"),
  listScene("list-long", "Long item names", "long"),
  listScene("list-wide", "Wide box, grocery", "demo", { grid: [30, 9] })
];
const haScenes = [
  { id: "ha", name: "Home and Sensor tiles", group: "ha", ha: true, clip: { x: 0, y: 0, width: 1100, height: 700 }, themes: ["dark", "light", "japandi"] }
];
module.exports = {
  id: "r-interiors", order: 16, track: "2R", refines: "interiors", title: "R6 · Interiors and controls, refined",
  label: "mixed: themed controls and larger touch targets = universal improvement; row and checklist styles = opt-in or per-theme",
  affects: { existing: "controls: yes (fixes light themes, a few pixels larger); list and row styles: only if chosen", new: "yes", optin: "whole-row buttons for Home; checklist and row surface styles" },
  summary: "Themed controls and better touch targets are approved. This round makes whole-row Home controls safe (locks, garage doors and alarms keep the two-tap confirmation, are outlined differently from ordinary rows and say 'Tap twice to change'), shows large labeled switches next to the row surface so interactive things are clearly different from static text, and replaces the read-only list fixture with real editable checklists: grocery with some items ticked, a daily routine, adding an item, a completed list, an empty list and long names. Row surfaces avoid chrome inside chrome.",
  groups: { ha: "Home controls (whole row and labeled switch; locks stay two-tap)", list: "Editable checklists", rows: "Row surfaces" },
  alternatives: {
    base: "Current v0.8.1.",
    themed: "Approved foundation: controls colored from the theme (the bug-fix look).",
    rowbtn: "Whole-row buttons: each item is a rounded button, filled when on. Locks, garage doors and alarms get a dashed outline and 'Tap twice to change', and keep the app's confirmation.",
    rowswitch: "Row surface plus a large labeled switch (On / Off text, 92 by 50). The switch stays the clear control; the row is a calm inset surface.",
    circle: "Circle checks in the theme color (D from round 1).",
    complete: "Circle checks plus a completion state: 'All done' when everything is ticked.",
    rowsList: "Rows: each item on an inset rounded surface (E).",
    minimal: "Minimal dots (F).",
    outline: "Outlined rows.",
    airy: "Airy: no chrome, more space."
  },
  tradeoffs: [
    "Whole-row buttons are the biggest touch target but a lock or garage door must never open from a stray tap. These keep the existing server-checked two-tap flow and look different, so a person can tell them from a light.",
    "The lock's second-tap confirmation cannot be shown in the lab (previews are not tappable); it is the app's existing flow, unchanged. In the lab, list previews are not tappable (the app disables touch in previews), so adding, ticking and deleting are shown as states: typing in the add box, ticked and unticked rows, the delete marker, a completed list. The review page also has a small interactive checklist to feel the behavior.",
    "Completion ('All done') is a lab addition; in a real version it would also fit the daily-list reset ('ticks reset at 00:00').",
    "Inset rows inside a tile edge add chrome inside chrome; the rows variants here remove the per-row surface on card themes that already have one (Classic, Soft)."
  ],
  recommendation: "Adopt themed controls and 48 px targets as default changes. Offer whole-row buttons (with the secure treatment) as an opt-in Home style. For lists, adopt circle checks and the completion state; leave surface styles to the theme options.",
  echo: "Touch accuracy at 48 px targets and the two-tap lock flow must be tried on the Echo. The lab cannot test touch.",
  scenes: haScenes.concat(listScenes),
  variants: [
    { id: "themed", name: "Themed controls (approved)", css: V("themed").css, js: INK },
    { id: "rowbtn", name: "Whole-row buttons, safe locks", css: ROWBTN, js: INK + SECURE_JS },
    { id: "rowswitch", name: "Row surface + labeled switch", css: ROWSWITCH, js: INK + SECURE_JS },
    { id: "circle", name: "Circle checks", css: LIST_CIRCLE, js: INK },
    { id: "complete", name: "Circle checks + completion", css: LIST_CIRCLE + COMPLETE_CSS, js: INK + COMPLETE_JS },
    { id: "rowsList", name: "Rows", css: V("rowsList").css + COMPLETE_CSS, js: INK + COMPLETE_JS },
    { id: "minimal", name: "Minimal dots", css: V("minimal").css, js: INK },
    { id: "airy", name: "Airy", css: LIST_CIRCLE + ".m-groc .gi{padding:11px 0!important}", js: INK }
  ]
};
