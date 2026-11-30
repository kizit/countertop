/* Stage 3C context engine.
   CTX.real  = a port of Countertop's stack selection (tools/dash/grid.js stackPick + stackNext, v0.8.3 / main 9e5a5e0), written as pure
               functions of a virtual clock. test-engine.js runs the REAL source text of those two functions beside this port on thousands of
               random situations and fails on any difference, so what the simulator calls "today's engine" is checked, not assumed.
   CTX.exp   = the experimental extensions Stage 3C asks about. NOT Countertop code and not proposed as final design:
               context-only stacks, time windows, interaction hold, minimum takeover time, longer manual hold.
   Members are {id, has, urgent}. urgent already includes the tile's own "take over" switch (tileUrgent in screen.js).
   slot = {id, every, mode, primary, hold:{...}}; st = per-stack memory the caller keeps between calls. */
(function (root) {
  const everyMs = slot => Math.max(5, +slot.every || 20) * 1000;
  const real = {
    // grid.js stackPick, with EDIT off. ids = member ids in stack order.
    pick(slot, ids, env, st) {
      const mp = st.pick;
      if (mp && env.now < mp.until && ids.includes(mp.id)) return { id: mp.id, why: "manual" };
      const urg = ids.find(id => env.urgent(id));
      if (urg) return { id: urg, why: "takeover" };
      const show = ids.filter(id => env.has(id));
      if (!show.length) return { id: null, why: "empty" };
      const idx = Math.floor(env.now / everyMs(slot)) % show.length;
      return { id: show[idx], why: "rotation", idx, n: show.length, left: Math.ceil((everyMs(slot) - env.now % everyMs(slot)) / 1000) };
    },
    // grid.js stackNext (tap the dots)
    next(slot, ids, cur, env, st) {
      if (ids.length < 2) return;
      const show = ids.filter(id => env.has(id)), L = show.length > 1 ? show : ids, i = L.indexOf(cur);
      st.pick = { id: L[(i + 1) % L.length], until: env.now + everyMs(slot) };
    }
  };

  // ---- time windows (experimental). minutes of the day; from > to means the window crosses midnight.
  const inWindow = (w, min) => !w ? true : w[0] === w[1] ? true : w[0] < w[1] ? (min >= w[0] && min < w[1]) : (min >= w[0] || min < w[1]);

  const DEF = { manualHold: 60000, minShow: 20000, touchGrace: 8000, typeGrace: 15000 };
  const exp = {
    DEF,
    // members: [{id, has, urgent, win?}]. mode: "rotate" | "timed+context" | "context". Returns {id, why, ...}.
    // opts says which experimental features are on, so each can be shown alone.
    pick(slot, members, env, st, opts) {
      opts = Object.assign({ context: true, windows: true, hold: true, settle: true, longManual: true }, opts || {});
      const by = id => members.find(m => m.id === id), ids = members.map(m => m.id), mode = slot.mode || "timed+context";
      const eligible = m => m.has(env) && (!opts.windows || inWindow(m.win, env.min));
      const urgentIds = mode === "rotate" ? [] : members.filter(m => m.urgent(env)).map(m => m.id);
      const firstUrgent = urgentIds[0] || null;
      st.log = st.log || [];
      // 1. someone is using the tile: keep it. A takeover that arrives meanwhile waits and shows as a pending badge.
      const h = env.hold;
      if (opts.hold && h && h.kind && st.cur && by(st.cur) && (by(st.cur).has(env))) {
        st.holdUntil = Math.max(st.holdUntil || 0, env.now + (h.kind === "typing" ? DEF.typeGrace : DEF.touchGrace));
        const pend = firstUrgent && firstUrgent !== st.cur ? firstUrgent : null;
        return { id: st.cur, why: "held", kind: h.kind, pending: pend, exp: true };
      }
      if (opts.hold && st.holdUntil && env.now < st.holdUntil && st.cur && by(st.cur) && by(st.cur).has(env))
        return { id: st.cur, why: "grace", left: Math.ceil((st.holdUntil - env.now) / 1000), pending: firstUrgent && firstUrgent !== st.cur ? firstUrgent : null, exp: true };
      // 2. manual choice (longer than one interval in the proposed engine)
      const mp = st.pick, manualMs = opts.longManual && mode === "context" ? Math.max(DEF.manualHold, everyMs(slot)) : null;
      if (mp && env.now < (manualMs ? mp.at + manualMs : mp.until) && ids.includes(mp.id)) return { id: mp.id, why: "manual", left: Math.ceil(((manualMs ? mp.at + manualMs : mp.until) - env.now) / 1000), exp: !!manualMs };
      // 3. takeover, with a minimum time on screen so a flickering sensor does not flicker the box
      if (firstUrgent) { st.tk = { id: firstUrgent, since: (st.tk && st.tk.id === firstUrgent) ? st.tk.since : env.now, last: env.now }; return { id: firstUrgent, why: "takeover", order: ids.indexOf(firstUrgent) + 1, of: urgentIds.length };}
      if (opts.settle && st.tk && by(st.tk.id) && by(st.tk.id).has(env) && env.now - st.tk.last < DEF.minShow && env.now - st.tk.since >= 0 && mode !== "rotate")
        return { id: st.tk.id, why: "settling", left: Math.ceil((DEF.minShow - (env.now - st.tk.last)) / 1000), exp: true };
      st.tk = null;
      // 4. resting content
      if (mode === "context" && opts.context) {
        const win = members.find(m => m.win && eligible(m));
        if (win) return { id: win.id, why: "window", win: win.win, exp: true };
        const pr = by(slot.primary) && by(slot.primary).has(env) ? by(slot.primary) : members.find(m => m.has(env));
        return pr ? { id: pr.id, why: pr.id === slot.primary ? "primary" : "fallback", exp: true } : { id: null, why: "empty", exp: true };
      }
      const show = members.filter(eligible);
      if (!show.length) return { id: null, why: "empty" };
      const idx = Math.floor(env.now / everyMs(slot)) % show.length;
      return { id: show[idx].id, why: "rotation", idx, n: show.length, left: Math.ceil((everyMs(slot) - env.now % everyMs(slot)) / 1000), exp: opts.windows && members.some(m => m.win) };
    },
    next(slot, members, cur, env, st) {
      const L = members.filter(m => m.has(env)).map(m => m.id), all = members.map(m => m.id), list = L.length > 1 ? L : all, i = list.indexOf(cur);
      st.pick = { id: list[(i + 1) % list.length], until: env.now + everyMs(slot), at: env.now };
    }
  };
  const api = { real, exp, inWindow, everyMs };
  if (typeof module !== "undefined") module.exports = api; else root.CTX = api;
})(typeof window !== "undefined" ? window : globalThis);
