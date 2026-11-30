/* Prototype layout renderer: a composition (theme + layout + per-box settings) -> a dashboard. The only "engine" is S3.resolveStyle,
   S3.resolveBox and S3.room from model.js; every tile style is a function in S3.T. Nothing here is Countertop code. */
(function () {
  const px = S3.px, E = S3.E;
  const PAD = { none: [0, 0], compact: [10, 8], normal: [20, 16], roomy: [30, 26] };
  const TITLES = { clock: "", date: "", weather: "Weather", forecast: "Forecast", hours: "Next hours", horizon: "Today", agenda: "Agenda", nextevent: "", countdown: "Countdown", month: "Month", week: "Week ahead", dinner: "Dinner", list: "Grocery", sunmoon: "Sun & Moon", ha: "Home", sensor: "Thermostat", photos: "", note: "", briefing: "Daily briefing", tip: "Did you know" };
  S3.render = function (root, o) {
    const th0 = S3.THEMES[o.theme], th = Object.assign({}, o.night ? S3.night(th0) : th0), W = o.vp[0], Hh = o.vp[1];
    if (o.family) th.family = o.family;
    const sc = o.bgScene && S3.SCENES[o.bgScene] || null; let scrim = "rgba(6,10,16,.5)", scrim2 = "rgba(6,10,16,.3)";
    if (sc && sc.bright) { Object.assign(th, { ink: "#101a24", mute: "rgba(16,26,36,.78)", line: "rgba(16,26,36,.4)", accent: "#a84a14", on: "#fff", fill: "rgba(255,255,255,.58)", solid: "rgba(255,255,255,.82)", mode: "light" }); scrim = "rgba(255,255,255,.62)"; scrim2 = "rgba(255,255,255,.36)"; }
    if (sc && sc.busy) { scrim = sc.bright ? "rgba(255,255,255,.82)" : "rgba(6,10,16,.78)"; }
    const small = Math.min(W, Hh) < 900, margin = small ? 14 : 24, gap = small ? 10 : 16, orient = Hh > W ? "port" : "land", gridW = orient === "land" ? 48 : 32, gridH = orient === "land" ? 32 : 48;
    const fx = o.fixture || S3.FX[o.fx || "normal"], now = Object.assign({}, HH.now, o.night ? { h: 22, m: 10, temp: 41, cond: "Clear" } : {}, o.nowOver || {}), fix = Object.assign({}, fx);
    const cell = { w: (W - 2 * margin + gap) / gridW, h: (Hh - 2 * margin + gap) / gridH };
    root.innerHTML = ""; root.className = "dash th-" + o.theme + " m-" + th.mode + (o.night ? " night" : "");
    root.style.cssText = "width:" + W + "px;height:" + Hh + "px;position:relative;overflow:hidden;--ink:" + th.ink + ";--mute:" + th.mute + ";--line:" + th.line + ";--fill:" + th.fill + ";--solid:" + th.solid + ";--accent:" + th.accent + ";--accent-soft:" + th.accent + "2e;--accent2:" + th.accent2 + ";--on:" + th.on + ";--fd:'" + th.fontDisplay + "',serif;--fb:'" + th.fontBody + "',system-ui;--night:" + (th.mode === "dark" ? "rgba(0,0,0,.28)" : "rgba(30,40,80,.09)") + ";--bg0:" + (th.mode === "dark" ? "#0b1020" : "#f5f1e8") + ";--track:" + (th.mode === "dark" ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.13)") + ";--scrim:" + scrim + ";--scrim2:" + scrim2 + ";--r:" + th.radius + "px;--w:" + th.weight + ";--good:" + th.good + ";--warn:" + th.warn + ";--bad:" + th.bad + ";font-family:var(--fb);color:var(--ink);font-weight:" + th.weight + ";";
    const bg = document.createElement("div"); bg.className = "bg"; bg.style.background = o.bgScene ? "url(" + S3.wall(o.bgScene) + ") center/cover" : th.bg; root.appendChild(bg);
    if (o.bgScene) { const v = document.createElement("div"); v.className = "bg"; v.style.background = o.bgFilter || "transparent"; root.appendChild(v); }
    const boxes = o.comp.layout[orient] || o.comp.layout.land, audit = { overflow: [], boxes: [], family: th.family, theme: o.theme };
    boxes.forEach(b => {
      const members = b.stack || [b], pk = o.pick && o.pick[b.id], vis = members[pk != null && pk >= 0 ? pk : (o.stackIndex || 0) % members.length], ap = S3.stackAppearance(b);
      if (pk === -1) return;                       // Stage 3C: a stack with nothing to show is hidden, as in Countertop (the box goes idle)
      const bw = b.w * cell.w - gap, bh = b.h * cell.h - gap, r = S3.resolveBox(th, ap), pd = PAD[r.attrs["data-pad"]] || PAD.normal, padx = Math.min(pd[0], bw * .09), pady = Math.min(pd[1], bh * .09);
      const el = document.createElement("section"); el.className = "bx"; el.dataset.box = b.id; el.dataset.tile = vis.tile;
      el.style.cssText = "left:" + (margin + b.x * cell.w) + "px;top:" + (margin + b.y * cell.h) + "px;width:" + bw + "px;height:" + bh + "px;padding:" + pady + "px " + padx + "px;--surf-op:" + (ap.opacity != null ? ap.opacity : 1) + ";" + Object.entries(r.vars).map(([k, v]) => k + ":" + v).join(";");
      for (const k in r.attrs) el.setAttribute(k, r.attrs[k]);
      if (ap.tint) el.dataset.tint = ap.tint === "accent" ? "accent" : "color";
      if (ap.scrim) el.dataset.scrim = (sc && sc.busy) ? "panel" : ap.scrim;
      if (ap.rule) el.dataset.rule = ap.rule;
      if (ap.align) el.dataset.align = ap.align;
      const showTitle = r.attrs["data-title"] !== "hide" && (vis.title !== "" ) && (vis.title || TITLES[vis.tile]);
      const hd = showTitle ? 30 : 0;
      let inner = "";
      if (showTitle) inner += '<h3 style="' + (ap.titleAlign ? "text-align:" + ap.titleAlign : "") + '">' + E(vis.title || TITLES[vis.tile]) + "" + "</h3>";
      const iw = bw - 2 * padx, ih = bh - 2 * pady - hd;
      const res = S3.resolveStyle(vis.tile, vis.style, th.family, false), shape = S3.room(iw, ih);
      const fn = (S3.T[vis.tile] || {})[res.id];
      const c = { emph: (o.emph || {})[b.id], ctx: o.ctx, id: b.id, w: iw, h: ih, room: shape, th, H: fix, now, opt: vis.opt, userIcons: o.userIcons, composeOff: o.composeOff };
      let html = fn ? fn(c) : '<div class="fl ctr sub">' + vis.tile + "</div>";
      inner += '<div class="bd" style="width:' + iw + 'px;height:' + ih + 'px" data-room="' + shape.join(" ") + '" data-style="' + res.id + '" data-via="' + res.via + '">' + html + "</div>";
      if (members.length > 1) inner += '<div class="stkdots' + (o.pend && o.pend[b.id] ? " pend" : "") + '" aria-label="Stack members">' + members.map((m, i) => '<i class="' + (m === vis ? "on" : "") + '"></i>').join("") + (o.pend && o.pend[b.id] ? '<b>!</b>' : "") + "</div>";
      if (o.showWhy && o.why && o.why[b.id]) inner += '<div class="why">' + E(o.why[b.id]) + "</div>";
      if (o.takeover && o.takeover[b.id]) el.dataset.takeover = "1";
      el.innerHTML = inner; root.appendChild(el);
      audit.boxes.push({ id: b.id, tile: vis.tile, style: res.id, via: res.via, w: Math.round(iw), h: Math.round(ih), room: shape.join(" ") });
    });
    root.querySelectorAll(".bx").forEach(el => { const bd = el.querySelector(".bd"); if (bd && (bd.scrollHeight > bd.clientHeight + 3 || bd.scrollWidth > bd.clientWidth + 3)) { el.dataset.overflow = "1"; audit.overflow.push(el.dataset.box + ":" + el.dataset.tile + " " + bd.scrollWidth + "x" + bd.scrollHeight + " in " + bd.clientWidth + "x" + bd.clientHeight); } });
    window.__AUDIT = audit; return audit;
  };
  S3.resolveStyle = S3.resolveStyle;
})();
