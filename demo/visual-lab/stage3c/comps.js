/* Stage 3C compositions. Same data shape as stage3/comps/index.js, plus stacks:
   box.stack = [{tile, style, title, take (the tile's own "take over" switch), within, soon, onlyRain, win:[fromMin,toMin] (EXPERIMENTAL), opt}]
   box.mode  = "rotate" | "timed+context" | "context" (EXPERIMENTAL)   box.primary = index of the resting member   box.every = seconds per turn
   box.protect = the box holds an editable list or a sensitive control (the extension keeps it while someone uses it)
   Every member of a stack shares the box's title and appearance so the frame never changes when the content does. */
window.S3 = window.S3 || {};
(function () {
  const B = (id, tile, x, y, w, h, o) => Object.assign({ id, tile, x, y, w, h, style: "follow" }, o || {});
  const portrait = (land, rows) => { const by = {}; land.forEach(b => by[b.id] = b); const out = []; let y = 0; rows.forEach(r => { let x = 0; r.slice(1).forEach(([id, w]) => { out.push(Object.assign({}, by[id], { x, y, w, h: r[0] })); x += w; }); y += r[0]; }); return out; };
  const C = S3.COMPS3C = {};
  const M = (tile, o) => Object.assign({ tile, style: "follow" }, o || {});
  const H = h => h * 60;
  const mk = (id, name, theme, land, port, extra) => C[id] = Object.assign({ id, name, theme, layout: { land, port } }, extra || {});
  const clear = { surface: "clear", edge: "none" };

  // ------------------------------------------------------------------ C1 Contextual Everyday (Dark Sky, Standard family)
  const t1 = "Today", t2 = "Weather outlook", t3 = "What's happening", t4 = "Day & dinner", t5 = "Around the house";
  const c1 = [
    B("clock", "clock", 0, 0, 13, 9, { ap: clear, title: "" }), B("wx", "weather", 13, 0, 11, 9, { ap: clear, title: "" }),
    B("happen", "nextevent", 24, 0, 24, 9, { title: "", ap: { edge: "hair" }, mode: "context", primary: 0, every: 20,
      stack: [M("nextevent", { take: true, soon: 30, title: "" }), M("team", { take: true, title: "" }), M("countdown", { take: false, title: "" })] }),
    B("today", "agenda", 0, 9, 19, 23, { title: t1, mode: "context", primary: 0, every: 20,
      stack: [M("agenda", { style: "periods", title: t1 }), M("agenda", { style: "periods", title: t1, win: [H(20), H(24)], opt: { tomorrow: true } }), M("week", { style: "wash", title: t1 })] }),
    B("outlook", "forecast", 19, 9, 29, 11, { title: t2, mode: "context", primary: 1, every: 20,
      stack: [M("radar", { take: true, title: t2 }), M("forecast", { style: "range", title: t2 }), M("hours", { title: t2 })] }),
    B("day", "briefing", 19, 20, 12, 12, { title: t4, mode: "context", primary: 2, every: 20,
      stack: [M("briefing", { style: "summary", title: t4, win: [H(5), H(11)] }), M("dinner", { title: t4, win: [H(15), H(21)] }), M("sunmoon", { title: t4 })] }),
    B("grocery", "list", 31, 20, 9, 12, { title: "Grocery" }),
    B("house", "ha", 40, 20, 8, 12, { title: t5, mode: "context", primary: 0, every: 20, protect: true,
      stack: [M("ha", { title: t5, style: "chips" }), M("hasensor", { take: true, title: t5 })] })];
  mk("c1", "Contextual Everyday", "darksky", c1, portrait(c1, [[6, ["clock", 16], ["wx", 16]], [6, ["happen", 32]], [14, ["today", 32]], [10, ["outlook", 32]], [8, ["day", 32]], [8, ["grocery", 16], ["house", 16]]]));

  // ------------------------------------------------------------------ C2 Living Ambient (photo-first)
  const c2 = [
    B("clock", "clock", 1, 14, 24, 16, { ap: { surface: "clear", edge: "none", scrim: "soft", valign: "bottom" }, title: "" }),
    B("wx", "weather", 31, 1, 16, 5, { ap: { surface: "clear", edge: "none", scrim: "soft", pad: "compact" }, title: "" }),
    B("ambient", "note", 28, 8, 19, 15, { title: "", ap: { surface: "clear", edge: "none", scrim: "soft" }, mode: "context", primary: 5, every: 30,
      stack: [M("hasensor", { take: true, title: "" }), M("nextevent", { take: true, soon: 30, title: "" }), M("radar", { take: true, title: "" }), M("team", { take: true, title: "" }), M("agenda", { style: "list", title: "" }),
        M("note", { style: "message", title: "", opt: { text: "Slow down. The kettle's on." } })] })];
  mk("c2", "Living Ambient", "ambient", c2, portrait(c2, [[8, ["wx", 32]], [14, ["clock", 32]], [14, ["ambient", 32]]]), { bgScene: "goldenHour" });

  // ------------------------------------------------------------------ C3 Countertop Signature (contextual)
  const tn = "Now";
  const c3 = [
    B("clock", "clock", 0, 0, 18, 10, { ap: clear, title: "" }), B("wx", "weather", 18, 0, 10, 10, { ap: clear, title: "" }),
    B("next", "nextevent", 28, 0, 20, 10, { title: "", ap: { tint: "accent", edge: "none", pad: "roomy" }, style: "banner" }),
    B("focus", "horizon", 0, 10, 29, 17, { title: tn, ap: { surface: "see", edge: "hair", rule: "left" }, mode: "context", primary: 6, every: 20,
      stack: [M("hasensor", { take: true, title: tn }), M("team", { take: true, title: tn }), M("planes", { take: true, title: tn }), M("briefing", { style: "sentence", title: tn, win: [H(5), H(11)] }),
        M("dinner", { title: tn, win: [H(15), H(20)] }), M("agenda", { style: "periods", title: tn, win: [H(20), H(5)], opt: { tomorrow: true } }), M("horizon", { style: "horizon", title: tn })] }),
    B("outlook", "forecast", 29, 10, 19, 17, { title: "Weather outlook", mode: "context", primary: 1, every: 20,
      stack: [M("radar", { take: true, title: "Weather outlook" }), M("forecast", { style: "range", title: "Weather outlook" }), M("hours", { title: "Weather outlook" })] }),
    B("grocery", "list", 0, 27, 29, 5, { title: "Grocery", style: "compact" }), B("home", "ha", 29, 27, 19, 5, { title: "Home" })];
  mk("c3", "Countertop Signature", "signature", c3, portrait(c3, [[8, ["clock", 18], ["wx", 14]], [7, ["next", 32]], [14, ["focus", 32]], [10, ["outlook", 32]], [4, ["grocery", 32]], [5, ["home", 32]]]));
})();
