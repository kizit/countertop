/* Stage 3C world: a deterministic household situation (no network), the has()/urgent() signals each tile type would report in it,
   the stack engine call, and the scripted scenarios. The signal rules mirror the real tiles (source lines in SRC) so a stack here
   is driven by the same conditions Countertop would use. Everything about WHEN (windows, context-only, hold, settle) is CTX.exp. */
window.S3C = window.S3C || {};
(function () {
  const HHn = window.HH, W = S3C;
  W.SRC = { nextevent: "tools/tiles/nextevent.js:20-21 (has: within; urgent: soon minutes before, until 5 min after)", radar: "tools/tiles/radar.js:52-53 (has: onlyRain; urgent: rain or snow near)",
    team: "tools/tiles/team.js:69-78 (urgent: live, or within 3 hours of a match)", hasensor: "tools/tiles/hasensor.js:63-65 (urgent: HA.alert)", planes: "tools/tiles/planes.js:39-40 (urgent: low and close)",
    others: "Agenda, Dinner, lists, weather, photos, notes and the rest have no has() or urgent(): they always count as having something and never take over" };
  W.fresh = () => ({ min: 9 * 60 + 24, fx: "normal", evIn: null, team: { state: "none" }, rain: null, sensor: null, plane: null, cdToday: false, choresDone: false, hold: null });
  W.NAMES = { nextevent: "Next event", team: "Team", countdown: "Countdown", agenda: "Agenda", week: "Week", radar: "Radar", forecast: "Forecast", hours: "Next hours", briefing: "Daily briefing", dinner: "Dinner", sunmoon: "Sun & Moon", ha: "Home controls", hasensor: "Sensor", planes: "Planes", note: "Quote", horizon: "Day horizon", list: "List" };
  W.fmtMin = m => HHn.fmt(Math.floor(m / 60) % 24, m % 60);

  // fixture with an injected "event in N minutes" and the time-of-day weather curve
  W.fixture = w => {
    const base = S3.FX[w.fx] || S3.FX.normal, ev = base.events.slice();
    if (w.evIn != null) { const t = w.min + w.evIn; ev.push({ d: 0, h: Math.floor(t / 60), m: t % 60, mins: 45, t: "Pick up Ava from piano", who: "ava", loc: "Harmony Music School" }); }
    return Object.assign({}, base, { events: ev });
  };
  W.nowOver = w => { const h = Math.floor(w.min / 60) % 24, m = w.min % 60; return { h, m, temp: HHn.temp(h), cond: w.rain ? "Rain starting soon" : S3.FX.normal && HHn.now.cond }; };
  const nextEv = (fx, min) => { const e = fx.events.filter(e => e.d === 0 && !e.allDay && e.h * 60 + e.m >= min).sort((a, b) => a.h * 60 + a.m - b.h * 60 - b.m)[0] || fx.events.filter(e => e.d > 0 && !e.allDay).sort((a, b) => a.d - b.d || a.h * 60 + a.m - b.h * 60 - b.m)[0]; return e ? { e, mins: e.d * 1440 + e.h * 60 + e.m - min } : null; };

  // what a tile type reports (and what its signal object looks like for drawing)
  W.signal = (tile, mem, w, fx) => {
    switch (tile) {
      case "nextevent": { const n = nextEv(fx, w.min), soon = mem.soon || 30, im = !!n && n.mins < soon && n.mins > -5;
        return { has: !!n && (!mem.within || n.mins < mem.within * 60), urgent: im, emph: im ? { imminent: true, soon } : undefined }; }
      case "radar": return { has: !mem.onlyRain || !!w.rain, urgent: !!w.rain, emph: w.rain ? { rain: w.rain } : undefined };
      case "team": { const s = w.team.state; return { has: true, urgent: s === "live" || s === "soon", emph: s === "none" ? undefined : s === "soon" ? { state: "soon", mins: w.team.mins || 90 } : w.team }; }
      case "hasensor": return { has: true, urgent: !!w.sensor, emph: w.sensor ? { alert: true, mins: w.sensor.mins, since: w.sensor.since } : undefined };
      case "planes": { const p = w.plane, low = !!p && p.alt < 5000 && p.dist < 3; return { has: !mem.hideEmpty || !!p, urgent: low, emph: p ? Object.assign({ low }, p) : undefined }; }
      case "countdown": return { has: true, urgent: false, emph: w.cdToday ? { today: true } : undefined };
      case "list": return { has: true, urgent: false, emph: w.choresDone ? { complete: true } : undefined };
      case "dinner": return { has: !!fx.dinner, urgent: false };
      case "agenda": { if (mem.opt && mem.opt.tomorrow) return { has: fx.events.some(e => e.d === 1), urgent: false }; return { has: true, urgent: false }; }
      default: return { has: true, urgent: false };
    }
  };
  // member -> engine member for a given world. `takeover` is the tile's own "take over" switch; the signal's urgent only counts when it is on.
  W.members = (box, w, fx) => (box.stack || []).map((m, i) => { const s = W.signal(m.tile, m, w, fx), take = !!m.take;
    return { id: box.id + ":" + i, i, tile: m.tile, label: (m.opt && m.opt.tomorrow) ? "Tomorrow's agenda" : (W.NAMES[m.tile] || m.tile), has: () => s.has, urgent: () => take && s.urgent, sigUrgent: s.urgent, win: m.win || null, emph: s.emph, cfg: m, take }; });
  W.TYPE_ORDER = ["hasensor", "nextevent", "radar", "team", "planes"];

  // ---- one step of the whole display: for each stack box, ask the engine. engineKind: "today" (verbatim real engine) or "ext" (experimental)
  W.step = (comp, orient, w, clockMs, memo, opt) => {
    const out = { pick: {}, emph: {}, why: {}, whyKind: {}, pend: {}, takeover: {}, info: {} };
    const fx = W.fixture(w); out.fixture = fx; out.nowOver = W.nowOver(w);
    (comp.layout[orient] || comp.layout.land).forEach(b => {
      const members = W.members(b, w, fx); if (!b.stack) { const sig = W.signal(b.tile, b, w, fx); out.emph[b.id] = sig.emph; if (!sig.has) out.pick[b.id] = -1; return; }
      memo[b.id] = memo[b.id] || {}; const st = memo[b.id], slot = { id: b.id, every: b.every || 20, mode: b.mode || "timed+context", primary: b.primary != null ? b.id + ":" + b.primary : null };
      const ids = members.map(m => m.id), env = { now: clockMs, min: w.min, hold: b.protect ? w.hold : null, has: id => members.find(m => m.id === id).has(), urgent: id => members.find(m => m.id === id).urgent() };
      let r;
      if (opt.engine === "today") {
        const real = CTX.real.pick(Object.assign({}, slot, { every: b.every }), ids, env, st); r = real; r.today = true;
        if (slot.mode === "context") r.note = "context-only does not exist today: this is what the real engine does with the same members";
      } else {
        const sl = Object.assign({}, slot); r = CTX.exp.pick(sl, members, Object.assign({}, env, { hold: b.protect ? w.hold : null }), st, opt.features);
      }
      st.cur = r.id; const m = members.find(x => x.id === r.id);
      out.pick[b.id] = m ? m.i : -1; out.emph[b.id] = m ? m.emph : undefined; out.why[b.id] = W.why(r, m, members, slot);
      out.whyKind[b.id] = r.why; out.takeover[b.id] = r.why === "takeover" || r.why === "settling"; out.pend[b.id] = r.pending || null; out.info[b.id] = r;
      // emphasis of a member that is NOT the visible one is irrelevant; but a visible member keeps its own emphasis (in-tile emphasis independent of takeover)
    });
    return out;
  };
  W.why = (r, m, members, slot) => {
    if (!m) return "Nothing to show";
    const nm = m.label, n = members.length;
    switch (r.why) {
      case "takeover": return nm + " took over" + (r.of > 1 ? " (1 of " + r.of + " urgent, stack order)" : "");
      case "settling": return nm + " stays " + r.left + " s more (just cleared)";
      case "manual": return "You chose " + nm + (r.left ? ", back in " + r.left + " s" : "");
      case "held": return "Held: you're using " + nm + (r.pending ? " (alert waiting)" : "");
      case "grace": return "Held for " + r.left + " s after you finished" + (r.pending ? " (alert waiting)" : "");
      case "window": return nm + " (window " + W.fmtMin(r.win[0]) + "–" + W.fmtMin(r.win[1]) + ")";
      case "primary": return nm + " (resting)";
      case "fallback": return nm + " (fallback)";
      case "rotation": return nm + " (turn " + (r.idx + 1) + " of " + r.n + ", next in " + r.left + " s)";
      default: return nm;
    }
  };
  // ---- scenario scripts: [seconds, patch, text]. patches change the world; `min` can be set. The clock runs 1 sim-second per real second at 1x.
  W.SCENARIOS = [
    { id: "quiet", name: "A quiet day", min: 10 * 60 + 5, world: { fx: "sparse" }, steps: [], says: "Nearly empty calendar and lists. Look at what each box does with nothing to say." },
    { id: "busy", name: "A busy day, everything at once", min: 9 * 60 + 40, world: { fx: "busy", evIn: 20, rain: { inMin: 25, kind: "Rain", pp: 80 }, team: { state: "live", us: 2, them: 1, min: 63 }, sensor: { mins: 42, since: [9, 0] } }, steps: [], says: "Event in 20 min, rain in 25, a live match and a garage alert together. The first member in each stack's order wins its box." },
    { id: "event", name: "An event crosses its threshold", min: 10 * 60 - 5, world: {}, steps: [[0, {}, "Coffee with Sam is 35 min away (threshold 30)."], [300, { min: 10 * 60 + 5 }, "Under 30 min: Next event is urgent."], [1500, { min: 10 * 60 + 32 }, "The event started; urgent ends 5 min after in real Countertop."]], tick: 60, says: "Time advances one minute per second." },
    { id: "match", name: "A live match begins and ends", min: 14 * 60 + 30, world: {}, steps: [[0, {}, "Next match is Saturday: not urgent."], [5, { team: { state: "soon", mins: 90 } }, "Within 3 hours of kick-off: Team becomes urgent (existing rule)."], [14, { team: { state: "live", us: 0, them: 0, min: 1 } }, "Live."], [26, { team: { state: "live", us: 2, them: 1, min: 63 } }, "Score changes; the tile keeps the box."], [40, { team: { state: "final", us: 3, them: 1 } }, "Final: urgent clears. Today's engine drops the box back to rotation at once."], [52, { team: { state: "none" } }, ""]], says: "" },
    { id: "rain", name: "Rain approaches and clears", min: 13 * 60, world: {}, steps: [[4, { rain: { inMin: 25, kind: "Rain", pp: 70 } }, "Rain in about 25 min: Radar urgent."], [20, { rain: { inMin: 5, kind: "Rain", pp: 90 } }, "5 min away."], [36, { rain: null }, "Clear: Radar releases the box."]], says: "" },
    { id: "sensor", name: "A sensor enters and leaves alert", min: 16 * 60, world: {}, steps: [[4, { sensor: { mins: 3, since: [15, 57] } }, "Garage door left open."], [30, { sensor: null }, "Closed again."]], says: "" },
    { id: "compete", name: "Several urgent at once, then clearing", min: 17 * 60, world: {}, steps: [[3, { rain: { inMin: 20, kind: "Rain", pp: 70 } }, "Radar urgent."], [8, { evIn: 20 }, "Next event urgent too."], [13, { sensor: { mins: 1, since: [16, 59] } }, "Sensor alert too: three urgent at once."], [24, { sensor: null }, "Sensor clears: next in order takes the box."], [32, { evIn: null }, "Event gone."], [40, { rain: null }, "All clear: the box returns to its resting content."]], says: "" },
    { id: "flap", name: "A signal that flickers", min: 16 * 60, world: {}, steps: [...Array(16)].map((_, i) => [3 + i * 4, { sensor: i % 2 === 0 ? { mins: 1, since: [15, 59] } : null }, i === 0 ? "Sensor flips on and off every 4 s for a minute." : ""]), says: "Compare Today's engine with 'Proposed extensions' (settling)." },
    { id: "typing", name: "Someone is typing when an alert arrives", min: 18 * 60, world: { hold: { kind: "typing" } }, steps: [[6, { sensor: { mins: 1, since: [17, 59] } }, "Alert arrives while someone is typing in the box."], [20, { hold: null }, "Typing ends: grace period starts."]], says: "Today's engine swaps at once. The extension holds, shows a pending badge, then switches after the grace period." },
    { id: "windows", name: "A day of time windows", min: 5 * 60, world: {}, steps: [...Array(19)].map((_, i) => [i * 3, { min: 5 * 60 + i * 60 }, ""]), tick: 0, says: "Runs from 5:00 AM to 11:00 PM; the Daily rhythm box changes with its windows." }
  ];
})();
