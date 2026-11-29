// Experiment 3: calendar event pills (source colors) and the Today highlight, in Month, Week ahead and Agenda.
// Month and Week ahead ignore the calendar's color today (Agenda uses it). A small lab script tags each pill with its
// event's color (--ec) so the alternatives can use it; a real version would emit --ec from the tiles (bug-fix PR 4).
const PRE = `
const ink = col => { const m = /^#([0-9a-f]{6})$/i.exec((col || "").trim()); if (!m) return "#fff"; const n = parseInt(m[1], 16), l = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; return l > .55 ? "#10141a" : "#fff"; };
const tag = () => {
  const evs = (STATE.events || []);
  document.querySelectorAll(".cell .e:not(.hol):not(.team),.day .ev:not(.hol):not(.team)").forEach(el => {
    const t = el.textContent, e = evs.find(x => x.summary && t.includes(x.summary));
    if (e){      // the demo calendars have only two colors; the lab spreads them over five so multi-calendar households can be judged
      const P = ["#4a90e2", "#f4a259", "#3fb68b", "#b06ad4", "#e5586b"]; let h = 0; for (const ch of e.summary) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const col = P[h % P.length]; el.style.setProperty("--ec", col); el.style.setProperty("--ei", ink(col));
    }
  });
  const acc = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  document.documentElement.style.setProperty("--ink", ink(acc));
};
[1500, 2300, 3200].forEach(t => setTimeout(tag, t));`;
const EC = "var(--ec,var(--accent))";
const PILL = {
  edge: `html .cell .e:not(.hol):not(.team),html .day .ev:not(.hol):not(.team){background:var(--inset)!important;border-left:5px solid ${EC}!important;border-radius:4px!important}`,
  tint: `html .cell .e:not(.hol):not(.team),html .day .ev:not(.hol):not(.team){position:relative;isolation:isolate;background:transparent!important;border-left:0!important}
    html .cell .e:not(.hol):not(.team)::before,html .day .ev:not(.hol):not(.team)::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:${EC};opacity:.26}`,
  dot: `html .cell .e:not(.hol):not(.team),html .day .ev:not(.hol):not(.team){background:transparent!important;border-left:0!important;padding-left:0!important}
    html .cell .e:not(.hol):not(.team)::before,html .day .ev:not(.hol):not(.team)::before{content:"";display:inline-block;width:.55em;height:.55em;border-radius:50%;background:${EC};margin-right:.5em;vertical-align:.04em}`,
  solid: `html .cell .e:not(.hol):not(.team),html .day .ev:not(.hol):not(.team){background:${EC}!important;color:var(--ei,#fff)!important;border-left:0!important;font-weight:600}`
};
const DAY = {
  wash: `html .cell.today,html .day.today{position:relative;isolation:isolate;background:var(--card)!important;border:2px solid var(--accent)!important}
    html .cell.today::before,html .day.today::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--accent);opacity:.16}`,
  badge: `html .cell.today,html .day.today{background:var(--card)!important;border-color:var(--line)!important}
    html .cell.today .n{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 6px;border-radius:17px;background:var(--accent);color:var(--ink,#fff);font-weight:700;align-self:flex-start;margin:-3px 0 0 -4px}
    html .day.today .dn b{background:var(--accent);color:var(--ink,#fff);border-radius:14px;padding:0 12px;font-weight:700}`,
  bar: `html .cell.today,html .day.today{background:var(--card)!important;border-color:var(--line)!important;box-shadow:inset 0 6px 0 var(--accent)}
    html .cell.today .n,html .day.today .dn b{color:var(--text);font-weight:700}`
};
const CHROME = {
  lines: `html .cell,html .day{background:transparent!important;border:0!important;border-top:1px solid var(--surface-line)!important;border-radius:0!important;box-shadow:none}
    html .grid{gap:0 18px!important} html .cell.today,html .day.today{border-top:3px solid var(--accent)!important} html .cell.out{opacity:.3}`,
  none: `html .cell,html .day{background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none}
    html .grid{gap:6px 14px!important} html .cell.today .n{color:var(--accent);font-weight:700;text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:6px}
    html .day.today .dn b{color:var(--accent);font-weight:700}`,
  events: `html .cell,html .day{background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none}
    html .grid{gap:4px 14px!important} html .cell .n{font-size:15px;opacity:.7} html .cell .e{font-size:19px!important;line-height:1.3;background:transparent!important;border-left:4px solid var(--ec,var(--accent))!important;border-radius:0!important;padding-left:8px}
    html .cell.today .n{opacity:1;color:var(--accent);font-weight:700} html .cell .cw{display:none} html .day .ev{background:transparent!important;border-left:4px solid var(--ec,var(--accent))!important;border-radius:0!important}`
};
const v = (id, name, group, css, js) => ({ id, name, group, css, js: PRE + (js || "") });
module.exports = {
  id: "calendar", order: 3, title: "Calendar event pills and day cells",
  label: "mixed: using the calendar's color = universal improvement (bug fix); pill shape and Today style = proposed default change",
  affects: { existing: "yes: Month and Week ahead would start showing each calendar's color (Agenda already does). Pill and Today styles change how every calendar looks unless made optional", new: "yes", optin: "a 'Calendar style' theme option could keep today's look as the default" },
  summary: "Month and Week ahead draw every event the same pale blue, even though your calendars have colors, and the Today cell is a fixed warm brown that ignores the theme accent. Four event-pill treatments, three Today treatments and three ways to remove day-cell chrome (lighter rules, no boxes, event-first), each changed on its own against the current look.",
  groups: { pill: "Event pills (Today highlight unchanged)", day: "Today highlight (event pills unchanged)", chrome: "Day-cell chrome: lighter or no boxes (pills and Today as today)" },
  alternatives: {
    base: "Current v0.8.1: one pale-blue pill for every calendar; Today is a brown cell with an accent border.",
    edge: "A. Color edge: neutral pill with a 5 px bar in the calendar's color. Matches what Agenda does today.",
    tint: "B. Tinted: the pill is washed with the calendar's color (26%). Softest; text stays the theme's text color.",
    dot: "C. Dot: no box, a colored dot before the text. Lightest, best for editorial and minimal themes; loses the 'chip' shape that helps scanning.",
    solid: "D. Solid: filled with the calendar's color and contrasting text. Strongest at a distance; busy when many events share a day.",
    wash: "E. Accent wash: Today gets a theme-accent tint and a 2 px accent border instead of fixed brown.",
    badge: "F. Date badge: the date number sits in a filled accent circle; the cell stays neutral.",
    bar: "G. Top bar: a thick accent bar across the top of Today's cell; neutral cell.",
    lines: "H. Hairline rules: cells lose their boxes and fills; a thin rule above each day, a thick accent rule for Today.",
    none: "I. Borderless: no boxes or rules at all; spacing alone organizes the grid, Today is the accent-colored underlined date.",
    events: "J. Event-first: borderless, small dim date numbers, larger events with a calendar-color edge, no per-day weather. The grid fades back and the events lead."
  },
  tradeoffs: [
    "Calendar colors come from the calendar provider and can be pale, dark or clashing with a theme. Solid (D) uses a computed black or white for the text; Tint (B) and Edge (A) are the most forgiving.",
    "Tint and wash use an overlay layer with opacity, not color-mix(), so they work on the older Silk browser on the Echo.",
    "Today's fixed brown looks wrong on light and see-through themes; any of E to G fixes that, F and G keep the cell calm on very busy days.",
    "If every event is the same color (single calendar) A to D all fall back to the theme accent."
  ],
  recommendation: "Show the calendar color everywhere as a bug fix, using A (Color edge) as the default because it matches Agenda and works in every theme; offer B to D as a 'Calendar style' option. For Today, use E (Accent wash): it is the only one that also scales to Week ahead's wide Today column.",
  echo: "Echo check: nothing here animates and no filters or blends are used. Confirm the tinted pills render on the real Silk browser (overlay with opacity).",
  scenes: [
    { id: "month", name: "Month, full page (48x32)", tile: "month", grid: [48, 32], themes: ["dark", "light", "newspaper"] },
    { id: "month-small", name: "Month, smallest box (24x16)", tile: "month", grid: [24, 16], themes: ["dark"] },
    { id: "month-port", name: "Month, portrait", tile: "month", grid: [32, 44], viewport: [1080, 1920], themes: ["dark", "japandi"] },
    { id: "week", name: "Week ahead (48x10)", tile: "week", grid: [48, 10], themes: ["dark", "light", "japandi"] },
    { id: "week-port", name: "Week ahead, portrait", tile: "week", grid: [32, 18], viewport: [1080, 1920], themes: ["dark"] },
    { id: "agenda", name: "Agenda (already uses the color)", tile: "agenda", grid: [12, 14], themes: ["dark", "light"] }
  ],
  variants: [
    v("edge", "A. Color edge", "pill", PILL.edge), v("tint", "B. Tinted", "pill", PILL.tint),
    v("dot", "C. Dot", "pill", PILL.dot), v("solid", "D. Solid", "pill", PILL.solid),
    v("wash", "E. Accent wash", "day", DAY.wash), v("badge", "F. Date badge", "day", DAY.badge), v("bar", "G. Top bar", "day", DAY.bar),
    v("lines", "H. Hairline rules", "chrome", CHROME.lines), v("none", "I. Borderless", "chrome", CHROME.none), v("events", "J. Event-first", "chrome", CHROME.events)
  ]
};
