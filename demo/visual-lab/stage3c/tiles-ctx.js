/* Stage 3C prototype tiles: the context-aware states. Same renderer contract as stage3/kit (S3.T[tile][style](c) -> html).
   c.emph is that tile's current signal object from world.js (undefined = calm). Nothing here is Countertop code.
   Emphasis rules: change hierarchy and wording first; a shape or a word always carries the meaning, color only reinforces; the box frame never changes. */
(function () {
  const T = S3.T, E = S3.E, px = S3.px, cl = S3.cl, HHn = window.HH;
  // ---- model registration (new tiles and styles resolve through the same Stage 3 rules)
  Object.assign(S3.TILES, {
    team: { def: "card", styles: { card: "Card" }, fam: {} },
    radar: { def: "map", styles: { map: "Map" }, fam: {} },
    planes: { def: "list", styles: { list: "List" }, fam: {} },
    hasensor: { def: "value", styles: { value: "Value", hero: "Hero reading" }, fam: { instrument: "hero" } }
  });
  const sig = (c, lvl) => lvl === "alert" ? c.th.bad : lvl === "live" ? c.th.good : c.th.warn;
  const tag = (c, word, lvl, fs) => '<span class="sg" style="display:inline-flex;align-items:center;gap:.45em;font-size:' + px(fs) + ';font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:' + sig(c, lvl) + '"><svg width="' + fs * 1.05 + '" height="' + fs * 1.05 + '" viewBox="0 0 12 12"><' + (lvl === "alert" ? 'path d="M6 1 L11.2 10.6 H.8 Z"' : lvl === "live" ? 'circle cx="6" cy="6" r="4.6"' : 'rect x="1.4" y="1.4" width="9.2" height="9.2" rx="2"') + ' fill="currentColor"/></svg>' + E(word) + "</span>";
  const bar = (c, f, lvl, h) => '<div style="height:' + px(h) + ';border-radius:' + px(h) + ';background:var(--track,rgba(127,127,127,.25));overflow:hidden"><i style="display:block;height:100%;width:' + Math.round(cl(0, f, 1) * 100) + '%;background:' + sig(c, lvl) + '"></i></div>';

  // ---- Next event: when it is imminent the countdown becomes the hero (same tile, same style family)
  const NE = T.nextevent;
  Object.keys(NE).forEach(sid => {
    const orig = NE[sid];
    NE[sid] = c => {
      const em = c.emph; if (!em || !em.imminent) return orig(c);
      const e = S3.nextEvent(c); if (!e) return orig(c);
      const mins = Math.max(0, e.d * 1440 + S3.evStart(e) - S3.nowMin(c)), wide = c.w > c.h * 1.5 && c.w > 440, big = cl(28, Math.min(c.h * (wide ? .62 : .3), c.w * (wide ? .2 : .36)), 150), t = cl(16, Math.min(c.h * .15, c.w * .045), 34);
      const num = mins === 0 ? "Now" : mins, unit = mins === 0 ? "" : '<span style="font-size:' + px(big * .3) + ';font-weight:400"> min</span>';
      const who = S3.who(c, e);
      const left = '<div class="fl" style="gap:' + px(t * .35) + ';justify-content:center;min-width:0;flex:1">' + tag(c, mins === 0 ? "Starting now" : "Starting soon", "soon", cl(12, t * .78, 20)) + '<div style="font-family:var(--fd);font-size:' + px(t * 1.5) + ';line-height:1.08;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + E(e.t) + '</div><div class="sub" style="font-size:' + px(t * .9) + '"><i class="pd" style="background:' + who.c + '"></i>' + HHn.fmt(e.h, e.m) + (e.loc ? " · " + E(e.loc) : "") + "</div></div>";
      const right = '<div class="num" style="font-size:' + px(big) + ';line-height:.9;text-align:' + (wide ? "right" : "left") + ';flex:none">' + num + unit + "</div>";
      if (sid === "ring" || c.th.family === "instrument") {
        const s = Math.min(c.h * .8, c.w * (wide ? .36 : .8)), r = s * .43, C = 2 * Math.PI * r, f = Math.max(0, 1 - mins / (em.soon || 30));
        return '<div class="fl" style="flex-direction:' + (wide ? "row" : "column") + ';align-items:center;justify-content:center;gap:' + px(s * .1) + ';height:100%"><div style="position:relative;flex:none;width:' + px(s) + ';height:' + px(s) + '"><svg width="' + s + '" height="' + s + '"><circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="var(--track)" stroke-width="' + s * .07 + '"/><circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="' + sig(c, "soon") + '" stroke-width="' + s * .07 + '" stroke-linecap="round" stroke-dasharray="' + C * f + " " + C + '" transform="rotate(-90 ' + s / 2 + " " + s / 2 + ')"/></svg><div class="fl ctr" style="position:absolute;inset:0"><div class="num" style="font-size:' + px(s * .3) + ';line-height:1">' + num + '</div><div class="eyebrow">' + (mins ? "min" : "") + "</div></div></div>" + left + "</div>";
      }
      return '<div class="fl" style="height:100%;justify-content:center;gap:' + px(t * .5) + '"><div style="display:flex;flex-direction:' + (wide ? "row" : "column") + ';align-items:' + (wide ? "center" : "flex-start") + ';gap:' + px(t) + ';justify-content:space-between">' + left + right + "</div>" + bar(c, 1 - mins / (em.soon || 30), "soon", cl(5, t * .35, 10)) + "</div>";
    };
  });

  // ---- Countdown: the day itself
  const CD = T.countdown;
  Object.keys(CD).forEach(sid => {
    const orig = CD[sid];
    CD[sid] = c => c.emph && c.emph.today ? '<div class="fl ctr" style="gap:' + px(cl(4, c.h * .04, 14)) + '"><div class="num" style="font-size:' + px(Math.min(c.h * .42, c.w * .26)) + ';line-height:1">Today</div><div class="lead" style="font-size:' + px(cl(18, Math.min(c.h * .16, c.w * .09), 40)) + '">' + E(HHn.countdown.t) + "</div>" + tag(c, "Happening today", "live", cl(12, c.h * .07, 18)) + "</div>" : orig(c);
  });

  // ---- Daily routine: completion state (the list tile in chores mode)
  const LI = T.list;
  Object.keys(LI).forEach(sid => {
    const orig = LI[sid];
    LI[sid] = c => c.emph && c.emph.complete && c.opt && c.opt.kind === "chores" ? '<div class="fl ctr" style="gap:' + px(c.h * .05) + '"><svg width="' + Math.min(c.h * .4, c.w * .4) + '" height="' + Math.min(c.h * .4, c.w * .4) + '" viewBox="0 0 24 24" fill="none" stroke="' + c.th.good + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-7"/></svg><div class="lead" style="font-size:' + px(cl(18, c.h * .13, 38)) + '">All done for today</div><div class="sub">' + c.H.chores.length + " of " + c.H.chores.length + " finished</div></div>" : orig(c);
  });

  // ---- Agenda for tomorrow (a mode of the same tile: the day shifts by one and nothing counts as past)
  const AG = T.agenda;
  Object.keys(AG).forEach(sid => {
    const orig = AG[sid];
    AG[sid] = c => {
      if (!(c.opt && c.opt.tomorrow)) return orig(c);
      const H = Object.assign({}, c.H, { events: c.H.events.filter(e => e.d === 1) });
      return orig(Object.assign({}, c, { H, now: Object.assign({}, c.now, { h: 0, m: 0 }) }));
    };
  });

  // ---- Team
  T.team = {
    card: c => {
      const em = c.emph || { state: "next" }, big = cl(26, Math.min(c.h * .3, c.w * .13), 120), t = cl(14, Math.min(c.h * .08, c.w * .045), 26);
      const vs = '<div class="sub" style="font-size:' + px(t) + '">Rockets <b style="color:var(--ink)">vs</b> Comets · Westside Stadium</div>';
      if (em.state === "live") return '<div class="fl" style="height:100%;justify-content:center;gap:' + px(t * .6) + '">' + tag(c, "Live · " + em.min + "′", "live", cl(12, t * .85, 22)) + '<div style="display:flex;align-items:baseline;gap:' + px(big * .25) + '"><span class="sub" style="font-size:' + px(t * 1.3) + '">Rockets</span><span class="num" style="font-size:' + px(big) + ';line-height:.9">' + em.us + " – " + em.them + '</span><span class="sub" style="font-size:' + px(t * 1.3) + '">Comets</span></div><div class="sub" style="font-size:' + px(t) + '">2nd half · Westside Stadium</div></div>';
      if (em.state === "final") return '<div class="fl" style="height:100%;justify-content:center;gap:' + px(t * .6) + '"><div class="eyebrow">Final · ' + (em.us > em.them ? "Win" : "Loss") + '</div><div class="num" style="font-size:' + px(big) + ';line-height:.9">' + em.us + " – " + em.them + "</div>" + vs + "</div>";
      return '<div class="fl" style="height:100%;justify-content:center;gap:' + px(t * .5) + '"><div class="eyebrow">' + (em.state === "soon" ? "Kick-off in " + em.mins + " min" : "Next match · Saturday 3:00 PM") + '</div><div class="lead" style="font-size:' + px(big * .6) + ';line-height:1.05">Rockets vs Comets</div><div class="sub" style="font-size:' + px(t) + '">Westside Stadium' + (c.h > 150 ? " · last: W 3–1 vs Lions" : "") + "</div></div>";
    }
  };

  // ---- Radar (illustrative: rings, home, a rain cell with a direction arrow; no network)
  T.radar = {
    map: c => {
      const em = c.emph || {}, W = c.w, Hh = c.h, wide = W > Hh * 1.4, mw = wide ? W * .5 : W, mh = wide ? Hh : Hh * .6, cx = mw / 2, cy = mh / 2, R = Math.min(mw, mh) * .46, rain = em.rain;
      let s = '<svg width="' + mw + '" height="' + mh + '" viewBox="0 0 ' + mw + " " + mh + '" style="flex:none">' + [1, .66, .33].map(f => '<circle cx="' + cx + '" cy="' + cy + '" r="' + R * f + '" fill="none" stroke="var(--line)" stroke-width="1.5" stroke-dasharray="' + (f === 1 ? "" : "3 6") + '"/>').join("") + '<path d="M' + (cx - R) + " " + cy + "H" + (cx + R) + "M" + cx + " " + (cy - R) + "V" + (cy + R) + '" stroke="var(--line)" stroke-width="1"/>';
      if (rain) {
        const bx = cx + R * .55, by = cy - R * .45;
        s += '<ellipse cx="' + bx + '" cy="' + by + '" rx="' + R * .36 + '" ry="' + R * .26 + '" fill="' + c.th.accent2 + '" opacity=".55"/><ellipse cx="' + (bx - R * .06) + '" cy="' + (by + R * .03) + '" rx="' + R * .2 + '" ry="' + R * .14 + '" fill="' + c.th.accent2 + '"/><path d="M' + bx + " " + (by + R * .34) + " L" + (cx + R * .17) + " " + (cy - R * .1) + '" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"/><path d="M' + (cx + R * .17) + " " + (cy - R * .1) + ' l-12 -3 l5 -9" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
      }
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="7" fill="var(--accent)"/><circle cx="' + cx + '" cy="' + cy + '" r="14" fill="none" stroke="var(--accent)" stroke-width="2" opacity=".5"/></svg>';
      const t = cl(14, Math.min(Hh * .1, W * .05), 30);
      const txt = rain ? '<div class="fl" style="justify-content:center;gap:' + px(t * .4) + ';flex:1;min-width:0">' + tag(c, "Rain approaching", "soon", cl(12, t * .8, 20)) + '<div class="num" style="font-size:' + px(t * 3) + ';line-height:.95">' + rain.inMin + '<span style="font-size:' + px(t * 1.2) + ';font-weight:400"> min</span></div><div class="sub" style="font-size:' + px(t) + '">' + rain.kind + " from the north-west · " + rain.pp + "% chance</div></div>"
        : '<div class="fl" style="justify-content:center;gap:' + px(t * .3) + ';flex:1"><div class="lead" style="font-size:' + px(t * 1.3) + '">Radar</div><div class="sub" style="font-size:' + px(t) + '">Nothing nearby right now</div></div>';
      return '<div class="fl" style="height:100%;flex-direction:' + (wide ? "row" : "column") + ';align-items:center;gap:' + px(t) + '">' + s + txt + "</div>";
    }
  };

  // ---- Planes
  T.planes = {
    list: c => {
      const em = c.emph || {}, t = cl(14, Math.min(c.h * .09, c.w * .05), 26);
      if (em.low) return '<div class="fl" style="height:100%;justify-content:center;gap:' + px(t * .5) + '">' + tag(c, "Low aircraft overhead", "soon", cl(12, t * .8, 20)) + '<div class="num" style="font-size:' + px(t * 3) + ';line-height:.95">' + em.alt.toLocaleString("en-US") + '<span style="font-size:' + px(t * 1.1) + ';font-weight:400"> ft</span></div><div class="sub" style="font-size:' + px(t) + '">' + em.call + " · " + em.dist + " mi away · heading east</div></div>";
      return '<div class="fl ctr sub" style="font-size:' + px(t) + '">No aircraft nearby</div>';
    }
  };

  // ---- Home Assistant sensor (garage door): the reading, and the alert condition
  const alertBlock = (c) => { const t = cl(14, Math.min(c.h * .075, c.w * .04), 26), big = cl(24, Math.min(c.h * .17, c.w * .075), 84);
    return '<div class="fl" style="height:100%;justify-content:center;gap:' + px(t * .6) + '">' + tag(c, "Needs a look", "alert", cl(12, t * .85, 22)) + '<div class="lead" style="font-size:' + px(big) + ';line-height:1.04">Garage door is open</div><div style="display:flex;align-items:baseline;gap:' + px(t * .5) + '"><span class="num" style="font-size:' + px(big * .8) + ';line-height:1">' + c.emph.mins + '</span><span style="font-size:' + px(t * 1.2) + '">min</span></div><div class="sub" style="font-size:' + px(t) + '">Open since ' + HHn.fmt(c.emph.since[0], c.emph.since[1]) + "</div></div>"; };
  T.hasensor = {
    value: c => {
      const big = Math.min(c.h * .38, c.w * .2), t = cl(14, Math.min(c.h * .09, c.w * .05), 26);
      if (c.emph && c.emph.alert) return alertBlock(c);
      return '<div class="fl ctr" style="gap:' + px(t * .4) + '">' + S3.ic(c, "warehouse", big * .6, "functional") + '<div class="lead" style="font-size:' + px(big * .55) + '">Garage door</div><div class="sub" style="font-size:' + px(t) + '">Closed</div></div>';
    },
    hero: c => {
      const big = Math.min(c.h * .5, c.w * .3), t = cl(14, Math.min(c.h * .09, c.w * .05), 26);
      if (c.emph && c.emph.alert) return alertBlock(c);
      return '<div class="fl ctr" style="gap:' + px(t * .3) + '"><div class="eyebrow">Garage door</div><div class="num" style="font-size:' + px(big * .8) + ';line-height:.95;font-weight:' + (c.th.weight - 100) + '">Closed</div><div class="sub" style="font-size:' + px(t) + '">All normal</div></div>';
    }
  };
})();
