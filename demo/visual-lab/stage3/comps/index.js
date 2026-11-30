/* Stage 3 compositions: seven designs plus the "same layout, different themes" set. A composition is plain data:
   a theme, an optional family override, a landscape layout (48x32 grid) and a portrait layout (32x48), per-box style and appearance settings.
   `style` is "follow" or a stable style id; absent ap = Follow theme. Manifests (what each needs) live in comps/manifests.js. */
window.S3 = window.S3 || {};
(function () {
  const B = (id, tile, x, y, w, h, o) => Object.assign({ id, tile, x, y, w, h, style: "follow" }, o || {});
  // portrait rows: [ [rowHeight, [id, width], ...], ... ] on a 32-wide grid; ids refer to boxes in the landscape list
  const portrait = (land, rows) => { const by = {}; land.forEach(b => by[b.id] = b); const out = []; let y = 0; rows.forEach(r => { let x = 0; r.slice(1).forEach(([id, w]) => { out.push(Object.assign({}, by[id], { x, y, w, h: r[0] })); x += w; }); y += r[0]; }); return out; };
  const C = S3.COMPS = {};
  const mk = (id, name, theme, land, port, extra) => C[id] = Object.assign({ id, name, theme, layout: { land, port } }, extra || {});
  const clear = { surface: "clear", edge: "none" };

  // ---------------------------------------------------------------- S1a Evolutionary Everyday (Dark Sky, familiar composition)
  const s1a = [
    B("clock", "clock", 0, 0, 12, 8, { ap: clear, title: "" }), B("wx", "weather", 0, 8, 12, 8, { ap: clear, title: "" }),
    B("hours", "hours", 12, 0, 22, 10, { title: "Next hours" }), B("fc", "forecast", 12, 10, 22, 6),
    B("next", "nextevent", 34, 0, 14, 7, { ap: { edge: "outline", accent: "#ffb866" } }), B("agenda", "agenda", 34, 7, 14, 17, { style: "periods" }),
    B("week", "week", 0, 16, 34, 8, { style: "wash", ap: { surface: "clear", edge: "hair" } }),
    B("grocery", "list", 0, 24, 14, 8), B("dinner", "dinner", 14, 24, 14, 8, { title: "Dinner" }), B("sun", "sunmoon", 28, 24, 6, 8, { title: "Sun" }), B("home", "ha", 34, 24, 14, 8)];
  mk("s1a", "Evolutionary Everyday", "darksky", s1a, portrait(s1a, [[6, ["clock", 16], ["wx", 16]], [9, ["hours", 32]], [5, ["fc", 32]], [6, ["next", 32]], [13, ["agenda", 32]], [8, ["week", 32]], [7, ["grocery", 16], ["dinner", 16]], [5, ["sun", 12], ["home", 20]]]));

  // ---------------------------------------------------------------- S1b Reimagined Everyday (Day horizon as the hero)
  const s1b = [
    B("clock", "clock", 0, 0, 14, 10, { ap: clear, title: "" }), B("wx", "weather", 14, 0, 10, 10, { ap: clear, title: "" }),
    B("next", "nextevent", 26, 0, 22, 6, { ap: { tint: "accent", edge: "none" }, title: "" }),
    B("horizon", "horizon", 0, 10, 26, 9, { style: "horizon", title: "Today, hour by hour", ap: { surface: "clear", edge: "hair" } }),
    B("agenda", "agenda", 26, 6, 22, 13, { style: "periods", ap: { surface: "clear", edge: "none", rule: "left" } }),
    B("fc", "forecast", 0, 19, 13, 13, { style: "range" }), B("month", "month", 13, 19, 17, 13, { style: "badge", ap: { surface: "clear", edge: "hair" } }),
    B("dinner", "dinner", 30, 19, 9, 13, { title: "Dinner" }), B("grocery", "list", 39, 19, 9, 13)];
  mk("s1b", "Reimagined Everyday", "darksky", s1b, portrait(s1b, [[7, ["clock", 18], ["wx", 14]], [6, ["next", 32]], [9, ["horizon", 32]], [13, ["agenda", 32]], [10, ["fc", 16], ["month", 16]], [9, ["dinner", 16], ["grocery", 16]]]));

  // ---------------------------------------------------------------- S2 Morning Edition (Newspaper + Editorial family, mostly Follow theme)
  const s2 = [
    B("date", "date", 0, 0, 13, 9, { ap: { rule: "thick" }, title: "" }), B("clock", "clock", 13, 0, 13, 9, { ap: { rule: "thick" }, title: "" }), B("next", "nextevent", 26, 0, 22, 9, { ap: { rule: "thick" }, title: "" }),
    B("agenda", "agenda", 0, 9, 16, 15, { title: "The schedule", ap: { rule: "bottom" } }), B("dinner", "dinner", 16, 9, 20, 15, { title: "", ap: { pad: "roomy", rule: "left" } }),
    B("wx", "weather", 36, 9, 12, 15, { ap: { rule: "left" } }),
    B("hours", "hours", 0, 24, 22, 8, { title: "The next 24 hours" }), B("fc", "forecast", 22, 24, 14, 8, { ap: { rule: "left" } }), B("grocery", "list", 36, 24, 12, 8, { ap: { rule: "left" } })];
  mk("s2", "Morning Edition", "newspaper", s2, portrait(s2, [[6, ["date", 14], ["clock", 18]], [7, ["next", 32]], [11, ["agenda", 32]], [10, ["dinner", 32]], [7, ["wx", 16], ["fc", 16]], [8, ["hours", 32]], [7, ["grocery", 32]]]));

  // ---------------------------------------------------------------- S3 At Home (Hearth warm; Standard family, two explicit styles)
  const s3 = [
    B("clock", "clock", 0, 0, 10, 9, { ap: { surface: "clear", edge: "none", pad: "roomy" }, title: "" }), B("wx", "weather", 10, 0, 10, 9, { ap: { surface: "clear", edge: "none" }, title: "" }),
    B("brief", "briefing", 20, 0, 28, 9, { style: "sentence", title: "", ap: { pad: "roomy" } }),
    B("agenda", "agenda", 0, 9, 20, 23, { style: "periods", title: "Today's rhythm" }), B("chores", "list", 20, 9, 14, 14, { title: "Today's routine", opt: { kind: "chores" } }),
    B("dinner", "dinner", 34, 9, 14, 14, { title: "Tonight" }), B("grocery", "list", 20, 23, 14, 9), B("home", "ha", 34, 23, 14, 9, { title: "Around the house" })];
  mk("s3", "At Home", "hearth", s3, portrait(s3, [[6, ["clock", 16], ["wx", 16]], [8, ["brief", 32]], [13, ["agenda", 32]], [9, ["chores", 32]], [7, ["dinner", 16], ["grocery", 16]], [5, ["home", 32]]]));

  // ---------------------------------------------------------------- S4 Family Hub (Nordic, calendar first)
  const s4 = [
    B("month", "month", 0, 0, 24, 18, { style: "badge", title: "November" }), B("week", "week", 0, 18, 24, 14, { style: "wash" }),
    B("agenda", "agenda", 24, 0, 13, 20, { style: "periods", title: "Agenda" }), B("dinner", "dinner", 24, 20, 13, 12, { title: "Dinner" }),
    B("wx", "weather", 37, 0, 11, 7, { title: "" }), B("next", "nextevent", 37, 7, 11, 6, { ap: { tint: "accent", edge: "none" }, title: "" }),
    B("chores", "list", 37, 13, 11, 10, { title: "Routine", opt: { kind: "chores" } }), B("grocery", "list", 37, 23, 11, 9)];
  mk("s4", "Family Hub", "nordic", s4, portrait(s4, [[6, ["wx", 16], ["next", 16]], [17, ["month", 32]], [9, ["week", 32]], [12, ["agenda", 32]], [8, ["chores", 16], ["grocery", 16]], [6, ["dinner", 32]]]));

  // ---------------------------------------------------------------- S5 Ambient Gallery (photo-first, floating information)
  const s5 = [
    B("clock", "clock", 1, 15, 22, 15, { ap: { surface: "clear", edge: "none", scrim: "soft", valign: "bottom" }, title: "", opt: {} }),
    B("wx", "weather", 31, 1, 16, 5, { ap: { surface: "clear", edge: "none", scrim: "soft", pad: "compact" }, title: "" }),
    B("agenda", "agenda", 33, 8, 14, 12, { ap: { surface: "clear", edge: "none", scrim: "soft", rule: "left" }, title: "" }),
    B("next", "nextevent", 33, 22, 14, 8, { ap: { surface: "see", edge: "hair" }, title: "" })];
  mk("s5a", "Ambient Gallery: atmosphere and photo", "ambient", s5, portrait(s5, [[8, ["wx", 32]], [14, ["clock", 32]], [12, ["agenda", 32]], [8, ["next", 32]]]), { bgScene: "goldenHour", scenes: ["goldenHour", "morning", "dusk", "sage"] });
  const s5b = [
    B("photo", "photos", 8, 2, 24, 28, { style: "matted", ap: { surface: "clear", edge: "none", pad: "none" }, title: "", opt: { scene: "morning", caption: "Lake Evergreen · October · by Jordan" } }),
    B("clock", "clock", 33, 2, 14, 8, { ap: { surface: "clear", edge: "none", scrim: "soft" }, title: "" }), B("wx", "weather", 33, 10, 14, 6, { ap: { surface: "clear", edge: "none", scrim: "soft" }, title: "" }),
    B("next", "nextevent", 33, 22, 14, 8, { ap: { surface: "clear", edge: "none", scrim: "soft", rule: "left" }, title: "" })];
  mk("s5b", "Ambient Gallery: matted frame", "ambient", s5b, portrait(s5b, [[7, ["clock", 16], ["wx", 16]], [27, ["photo", 32]], [8, ["next", 32]]]), { bgScene: "dusk" });

  // ---------------------------------------------------------------- S6 Instrument
  const s6 = [
    B("clock", "clock", 0, 0, 20, 7, { title: "" }), B("next", "nextevent", 20, 0, 12, 7, { title: "" }), B("fc", "forecast", 32, 0, 16, 17),
    B("wx", "weather", 0, 7, 9, 10), B("hours", "hours", 9, 7, 23, 10),
    B("cd", "countdown", 0, 17, 8, 8, { title: "Thanksgiving" }), B("sensor", "sensor", 0, 25, 8, 7), B("sun", "sunmoon", 8, 17, 12, 8, { title: "Daylight" }), B("list", "list", 8, 25, 12, 7, { title: "Grocery" }),
    B("home", "ha", 20, 17, 12, 15), B("agenda", "agenda", 32, 17, 16, 15, { title: "Today" })];
  mk("s6", "Instrument", "instrument", s6, portrait(s6, [[7, ["clock", 32]], [6, ["next", 32]], [11, ["fc", 32]], [8, ["wx", 12], ["sun", 20]], [8, ["hours", 32]], [6, ["cd", 16], ["sensor", 16]], [10, ["agenda", 32]]]));

  // ---------------------------------------------------------------- S7 Countertop Signature
  const s7 = [
    B("clock", "clock", 0, 0, 20, 11, { style: "classic", ap: { surface: "clear", edge: "none" }, title: "" }), B("wx", "weather", 20, 0, 10, 11, { ap: { surface: "clear", edge: "none" }, title: "" }),
    B("next", "nextevent", 30, 0, 18, 11, { style: "banner", ap: { tint: "accent", edge: "none", pad: "roomy" }, title: "" }),
    B("horizon", "horizon", 0, 11, 36, 10, { title: "The day ahead", ap: { surface: "see", edge: "hair" } }),
    B("stack", "agenda", 36, 11, 12, 10, { ap: { surface: "clear", edge: "hair", pad: "compact" }, stack: [{ tile: "briefing", style: "summary", title: "Briefing" }, { tile: "countdown", style: "follow", title: "Countdown" }, { tile: "tip", style: "follow", title: "Did you know" }] }),
    B("fc", "forecast", 0, 21, 14, 11), B("hours", "hours", 14, 21, 22, 11), B("dinner", "dinner", 36, 21, 12, 11, { title: "Dinner" })];
  mk("s7", "Countertop Signature", "signature", s7, portrait(s7, [[9, ["clock", 18], ["wx", 14]], [7, ["next", 32]], [9, ["horizon", 32]], [8, ["stack", 32]], [9, ["fc", 32]], [8, ["hours", 32]], [6, ["dinner", 32]]]));

  // ---------------------------------------------------------------- Part E: one unchanged layout, different theme and family (the layout is S1a's)
  const derive = (id, name, theme, family, patch) => C[id] = Object.assign({}, C.s1a, { id, name, theme, family, layout: { land: C.s1a.layout.land.map(b => Object.assign({}, b, (patch || {})[b.id] || {})), port: C.s1a.layout.port.map(b => Object.assign({}, b, (patch || {})[b.id] || {})) }, derived: true });
  // For a fair comparison the Part E layout drops the S1a per-box looks, so every difference comes from the theme and family.
  const bare = C.s1a.layout.land.map(b => Object.assign({}, b, { ap: undefined, style: "follow", title: undefined })), bareP = C.s1a.layout.port.map(b => Object.assign({}, b, { ap: undefined, style: "follow", title: undefined }));
  const E1 = (id, name, theme, family, patch) => C[id] = { id, name, theme, family, derived: true, layout: { land: bare.map(b => Object.assign({}, b, (patch || {})[b.id] || {})), port: bareP.map(b => Object.assign({}, b, (patch || {})[b.id] || {})) } };
  E1("e1", "Dark Sky + Standard", "darksky", "standard");
  E1("e2", "Newspaper + Editorial", "newspaper", "editorial");
  E1("e3", "Instrument + Instrument", "instrument", "instrument");
  E1("e4", "Japandi + Editorial", "japandi", "editorial");
  E1("e5", "Instrument Light + Instrument", "instrumentlight", "instrument");
  E1("e6", "Newspaper colors + Instrument family", "newspaper", "instrument");
  E1("e7", "Newspaper + Editorial, one explicit style and box overrides", "newspaper", "editorial", { fc: { style: "range" }, agenda: { ap: { surface: "solid", edge: "outline", tint: "accent", accent: "#a02a1c" } }, hours: { ap: { surface: "clear", edge: "hair" } } });
})();
