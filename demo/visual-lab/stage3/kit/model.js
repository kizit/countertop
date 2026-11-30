/* Stage 3 model: the pure rules that the proposed architecture needs, written as small functions so they can be unit tested
   (see ../test-model.js) and then reused by the prototype renderer. Nothing here is Countertop code; it is the proposal made executable.

   Precedence for a tile's presentation (later wins):  tile default  <  Follow theme  <  explicit style  <  saved design.
   Box appearance never changes tile contents; it changes the box (surface, edge, title, padding, alignment, accent, tint). */
(function (root) {
  const FAMILIES = ["standard", "editorial", "instrument"];

  // What a tile file would declare. `def` is what the tile draws today. `fam` says which style answers each family.
  // A family with no entry means "keep the default". Style ids are stable identifiers; labels are free to change.
  const TILES = {
    clock:    { def: "classic",  styles: { classic: "Classic", edition: "Edition", dots: "Dot matrix" }, fam: { editorial: "edition", instrument: "dots" } },
    date:     { def: "stack",    styles: { stack: "Stacked", edition: "Edition", ring: "Year ring" }, fam: { editorial: "edition", instrument: "ring" }, isNew: true },
    weather:  { def: "classic",  styles: { classic: "Classic", report: "Report", gauge: "Gauge" }, fam: { editorial: "report", instrument: "gauge" } },
    forecast: { def: "cards",    styles: { cards: "Cards", table: "Table", range: "Range bars" }, fam: { editorial: "table", instrument: "range" } },
    hours:    { def: "chart",    styles: { chart: "Chart", quiet: "Quiet" }, fam: { editorial: "quiet" } },
    horizon:  { def: "bars",     styles: { bars: "Blocks", horizon: "Day horizon" }, fam: { instrument: "horizon" } },
    agenda:   { def: "list",     styles: { list: "List", periods: "Day periods", timetable: "Timetable", timeline: "Timeline" }, fam: { editorial: "timetable", instrument: "timeline" } },
    nextevent:{ def: "card",     styles: { card: "Card", banner: "Banner", ring: "Ring" }, fam: { editorial: "banner", instrument: "ring" } },
    countdown:{ def: "number",   styles: { number: "Number", ring: "Ring" }, fam: { instrument: "ring" } },
    month:    { def: "grid",     styles: { grid: "Grid", badge: "Clean grid" }, fam: { editorial: "badge", instrument: "badge" } },
    week:     { def: "columns",  styles: { columns: "Columns", wash: "Today wash" }, fam: { editorial: "wash", instrument: "wash" } },
    dinner:   { def: "card",     styles: { card: "Card", feature: "Feature" }, fam: { editorial: "feature" } },
    list:     { def: "check",    styles: { check: "Circle checks", rules: "Ruled", compact: "Compact" }, fam: { editorial: "rules", instrument: "compact" } },
    sunmoon:  { def: "text",     styles: { text: "Text", arc: "Solar arc" }, fam: { instrument: "arc" } },
    ha:       { def: "chips",    styles: { chips: "Buttons", rows: "Whole rows" }, fam: { editorial: "rows", instrument: "rows" } },
    sensor:   { def: "value",    styles: { value: "Value", hero: "Hero reading" }, fam: { instrument: "hero" } },
    photos:   { def: "full",     styles: { full: "Full bleed", matted: "Matted" }, fam: { editorial: "matted" } },
    note:     { def: "message",  styles: { message: "Message", heading: "Heading", divider: "Divider" }, fam: { editorial: "heading" } },
    briefing: { def: "summary",  styles: { summary: "Summary", sentence: "Sentence" }, fam: { editorial: "sentence" }, isNew: true },
    tip:      { def: "text",     styles: { text: "Text" }, fam: {} }
  };

  // settingValue: what is saved on the tile. undefined = never set by the user (old data), "follow" = Follow theme, anything else = a style id.
  // Returns the style to draw and why, so the editor can say "Follow theme: Range bars" without saving that result.
  function resolveStyle(type, settingValue, themeFamily, hasDesign) {
    const t = TILES[type]; if (!t) return { id: null, via: "unknown" };
    if (hasDesign) return { id: t.def, via: "design" };                                             // saved Tile Designer design keeps its precedence
    if (settingValue && settingValue !== "follow") {
      if (t.styles[settingValue]) return { id: settingValue, via: "explicit" };
      return { id: t.def, via: "fallback" };                                                         // an id this version doesn't know (newer layout in an older app)
    }
    const fam = FAMILIES.includes(themeFamily) ? themeFamily : "standard";
    const mapped = (t.fam || {})[fam];
    if (mapped && t.styles[mapped]) return { id: mapped, via: "follow" };
    return { id: t.def, via: "default" };
  }
  // What the editor shows next to Style. It is display text only; never written back to the tile.
  function describeStyle(type, settingValue, themeFamily, hasDesign) {
    const r = resolveStyle(type, settingValue, themeFamily, hasDesign), t = TILES[type]; if (!t) return "";
    const label = t.styles[r.id] || r.id;
    if (r.via === "design") return "Your saved design";
    if (r.via === "follow" || r.via === "default") return "Follow theme: " + label;
    return label;
  }
  // Saving a tile from the editor: the stored value is exactly what the user picked. Resolution is never persisted.
  function saveStyle(prev, pickedInEditor) { return pickedInEditor === undefined ? prev : pickedInEditor; }

  // ---- box appearance -------------------------------------------------------------------------------------------------
  // Every field is optional; absent or "follow" means "use the theme". Output is a set of CSS custom properties and attributes
  // consumed by the box frame, so overrides resolve through the same tokens the theme uses.
  const AP_DEFAULT = { surface: "follow", edge: "follow", title: "follow", pad: "follow", valign: "follow", accent: "follow", tint: null, opacity: null };
  function resolveBox(theme, ap) {
    ap = Object.assign({}, AP_DEFAULT, ap || {});
    const o = { vars: {}, attrs: {}, notes: [] };
    const surface = ap.surface === "follow" ? theme.surface : ap.surface;
    o.attrs["data-surface"] = surface;
    const edge = ap.edge === "follow" ? theme.edge : ap.edge;       // fill and edge are independent on purpose
    o.attrs["data-edge"] = edge;
    o.attrs["data-title"] = ap.title === "follow" ? (theme.titles ? "show" : "hide") : ap.title;
    o.attrs["data-pad"] = ap.pad === "follow" ? theme.pad : ap.pad;
    o.attrs["data-valign"] = ap.valign === "follow" ? "tile" : ap.valign;
    if (ap.accent && ap.accent !== "follow") o.vars["--accent"] = ap.accent;
    if (ap.tint) o.vars["--tint"] = ap.tint;
    if (ap.opacity != null) o.vars["--surf-op"] = String(ap.opacity);
    return o;
  }
  // A rotating stack takes its appearance from the box, never from the visible member.
  function stackAppearance(box) { return box.ap || {}; }
  // Export/import: unknown fields are dropped by older versions (allowlist), so absence must equal "follow theme".
  function exportBox(box, version) { const b = { x: box.x, y: box.y, w: box.w, h: box.h, tile: box.tile, style: box.style }; if (version === "new" && box.ap) b.ap = box.ap; return b; }
  function importBox(b) { return Object.assign({}, b, { ap: Object.assign({}, AP_DEFAULT, b.ap || {}) }); }

  // ---- icons ----------------------------------------------------------------------------------------------------------
  // Roles: functional (a control you must see), informational (weather, moon, event kind), decorative.
  // Treatments: emoji, symbols, mono (line), accent (line, accent color), color (selective), words.
  const TREATMENTS = ["emoji", "symbols", "mono", "accent", "color", "words"];
  function iconTreatment(user, theme, role) {
    let t = (!user || user === "follow") ? (theme || "emoji") : user;                // users' explicit choice wins; legacy users have an explicit one
    if (role === "functional" && t === "words") return "symbols";                    // controls never disappear
    if (role === "decorative" && (t === "words")) return "none";
    return t;
  }

  // ---- adaptive composition -------------------------------------------------------------------------------------------
  // Shape classes from the box's pixel size, a stand-in for data-room (wide/tall/big) plus a tiny class for very small boxes.
  function room(w, h) {
    const a = w / h, r = [];
    if (a >= 1.9) r.push("wide"); if (a <= 0.62 || (h > w * 1.5)) r.push("tall");
    if (Math.min(w, h) >= 430 && w * h >= 430 * 430 * 1.6) r.push("big");
    if (w * h < 190 * 190 || Math.min(w, h) < 120) r.push("tiny");
    if (h < 150) r.push("shallow"); if (w < 230) r.push("narrow");
    return r;
  }
  const api = { FAMILIES, TILES, resolveStyle, describeStyle, saveStyle, AP_DEFAULT, resolveBox, stackAppearance, exportBox, importBox, TREATMENTS, iconTreatment, room };
  if (typeof module !== "undefined") module.exports = api; else root.S3 = Object.assign(root.S3 || {}, api);
})(typeof window !== "undefined" ? window : globalThis);
