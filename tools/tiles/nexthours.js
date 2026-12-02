/* Next hours: a chart of temperature and rain for the rest of the day, with your events on it. Styles: Classic (the usual dark chart), Quiet (Editorial) and Hybrid (Instrument), both drawn in the theme's own colors */
viewTile("nexthours", {
  title:"Next hours chart", cat:"Weather", size:[26, 18, 12, 8], feeds:["wx", "events"],
  desc:"A chart of the temperature and chance of rain for the next hours, with sunset and your events marked on it.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Classic", "Quiet", "Hybrid"], default:"Follow theme", fam:{standard:"Classic", editorial:"Quiet", instrument:"Hybrid"}, help:"Classic: the usual dark chart. Quiet: a thin accent line with faint rules and slim rain bars. Hybrid: a filled curve with weather icons, night shading and your events as labeled chips. Quiet and Hybrid use the theme's own colors."},
    hours:{type:"int", label:"Hours on the chart", default:18, min:6, max:36},
    events:{type:"bool", label:"Show my events", default:true},
    cals:{type:"source", kind:"calendars", multi:true, label:"Events from", default:[]}
  },
  css:`.v-nexthours .tl{right:22px}
    .v-nexthours.sm .tl b{display:none} .v-nexthours.sm .tl span{font-size:17px;line-height:1.25}
    .m-stage.nh-th{background:var(--surface);color:var(--text)}
    html.light .m-stage.nh-th,html.tcol .m-stage.nh-th{--fg:inherit;--fg2:inherit;--fg3:inherit;--dim:inherit;--faint:inherit;--text:inherit;--text-dim:inherit;--text-faint:inherit;--ok:inherit;--info:inherit;--warn:inherit;--bad:inherit;--ic-sun:inherit;--ic-moon:inherit;--ic-rain:inherit;--ic-bolt:inherit;--ic-snow:inherit;--ic-sunrise:inherit;--ic-sunset:inherit;--ic-hot:inherit;color:var(--text)}
    .nh-th .ovl{text-shadow:none}
    .nh-th .tl{left:var(--pad-x);right:var(--pad-x);top:var(--pad-y)}
    .nh-th .tl b{font-size:16px;letter-spacing:.9px;text-transform:uppercase;font-weight:600;color:var(--text-dim)}
    .nh-th .tl span{font-size:17px;line-height:1.3;color:var(--text);white-space:nowrap}
    html.notitles .nh-th .tl b{display:none}`
}, {
  build(box){ box.innerHTML = '<canvas data-keep></canvas><div class="ovl tl"><b>Next hours</b><span class="gs"></span></div>'; this.box = box; },
  show(){ this.drawn = Date.now(); this.wx = STATE.wx; this.ev = STATE.events; this.draw(); },
  draw(){
    const kind = slug(styleOf(this.tile));
    this.kind = kind;
    const th = kind === "hybrid" || kind === "quiet";
    this.box.parentNode.classList.toggle("nh-th", th);      // Quiet and Hybrid sit on the theme's own tile color; Classic keeps its dark stage
    if (th) return this.drawThemed(kind === "quiet");
    this.drawClassic();
  },
  drawClassic(){
    const box = this.box, cv = box.querySelector("canvas"), W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    box.classList.toggle("sm", H < 350);
    this.size = W + "x" + H;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    const css = getComputedStyle(box), TX = css.getPropertyValue("--text").trim() || "#e9ecf1", DIM = css.getPropertyValue("--text-dim").trim() || "#98a0aa",
      INFO = css.getPropertyValue("--info").trim() || "#8fc3ff", ACC = css.getPropertyValue("--accent").trim() || "#7cb7ff";      // the chart's text and event colors follow the theme
    const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const rows = hourlyFrom(STATE.wx, this.s.hours || 18);
    if (rows.length < 3){ c.fillStyle = DIM; c.font = "22px system-ui"; c.fillText(tr(STATE.noLoc ? "Set your location in Setup to see the forecast" : "Waiting for the forecast…"), 30, H / 2); return; }
    const compact = H < 350;
    const ovl = box.querySelector(".ovl"), top = (ovl ? ovl.offsetHeight : 0) + 18, labelY = top + 22;      // the summary sits top left: nothing is drawn under it
    const B = H - Math.min(120, H * .27), n = rows.length;
    const L = 40, R = W - 40, T = Math.min(B - 40, Math.max(Math.min(185, H * .55), labelY + 14 + (compact ? 38 : 86)));
    const X = i => L + (R - L) * i / (n - 1);
    const temps = rows.map(r => r.temp), lo = Math.min(...temps) - 3, hi = Math.max(...temps) + 3;
    const Y = v => B - (v - lo) / (hi - lo) * (B - T);
    const tOf = ms => { const f = (ms - rows[0].t) / (rows[n - 1].t - rows[0].t); return f >= 0 && f <= 1 ? L + (R - L) * f : null; };
    // night shading
    rows.forEach((r, i) => { if (!r.day && i < n - 1){ c.fillStyle = "rgba(10,14,40,.35)"; c.fillRect(X(i), 40, X(i + 1) - X(i) + 1, H - 40); } });
    // rain bars
    const bw = Math.max(6, (R - L) / n * .55);
    rows.forEach((r, i) => {
      if (!r.pp) return;
      const h = (H - B - 46) * r.pp / 100;
      c.fillStyle = r.pp >= 50 ? "rgba(110,175,255,.85)" : "rgba(110,175,255,.45)";
      c.beginPath(); c.roundRect ? c.roundRect(X(i) - bw / 2, H - 46 - h, bw, h, 4) : c.rect(X(i) - bw / 2, H - 46 - h, bw, h); c.fill();
      if (!compact && r.pp >= 30 && (i % 2 === 0 || n <= 12)){ c.fillStyle = INFO; c.font = "600 14px system-ui"; c.textAlign = "center"; c.fillText(r.pp + "%", X(i), H - 52 - h); }
    });
    // temperature area + line
    const grad = c.createLinearGradient(0, T, 0, B + 40);
    grad.addColorStop(0, "rgba(255,180,90,.45)"); grad.addColorStop(1, "rgba(255,180,90,0)");
    c.beginPath(); c.moveTo(X(0), Y(temps[0]));
    for (let i = 1; i < n; i++){ const xm = (X(i - 1) + X(i)) / 2; c.bezierCurveTo(xm, Y(temps[i - 1]), xm, Y(temps[i]), X(i), Y(temps[i])); }
    const line = new Path2D(); line.moveTo(X(0), Y(temps[0]));
    for (let i = 1; i < n; i++){ const xm = (X(i - 1) + X(i)) / 2; line.bezierCurveTo(xm, Y(temps[i - 1]), xm, Y(temps[i]), X(i), Y(temps[i])); }
    c.lineTo(X(n - 1), B + 40); c.lineTo(X(0), B + 40); c.closePath(); c.fillStyle = grad; c.fill();
    c.strokeStyle = "#ffbe6b"; c.lineWidth = 4; c.lineJoin = "round"; c.stroke(line);
    // labels: temp + icon every few hours, hour ticks
    const every = n > 24 ? 4 : n > 12 ? 3 : 2;
    c.textAlign = "center";
    rows.forEach((r, i) => {
      if (i % every) return;
      c.fillStyle = TX; c.font = compact ? "600 19px system-ui" : "600 22px system-ui";
      c.fillText(Math.round(r.temp) + "°", X(i), Y(r.temp) - (compact ? 21 : 34));
      if (!compact){ c.font = "24px system-ui"; c.fillText(wx(r.code, !r.day).g, X(i), Y(r.temp) - 62); }      // a short chart keeps the temperatures and drops the icons
      c.fillStyle = DIM; c.font = "16px system-ui";
      c.fillText(i === 0 ? tr("Now") : new Date(r.t).toLocaleTimeString([], {hour:"numeric"}).replace(" ", "").toLowerCase(), X(i), H - 20);
      c.fillStyle = TX; c.beginPath(); c.arc(X(i), Y(r.temp), 5, 0, 7); c.fill();
    });
    // sunrise / sunset markers
    const j = STATE.wx;
    if (j && j.daily && j.daily.sunrise){
      for (let k = 0; k < j.daily.sunrise.length; k++){
        for (const [v, g] of [[j.daily.sunrise[k], "🌅"], [j.daily.sunset[k], "🌇"]]){
          const x = tOf(new Date(v).getTime()); if (x == null) continue;
          c.strokeStyle = "rgba(255,210,120,.5)"; c.setLineDash([4, 6]); c.lineWidth = 2;
          c.beginPath(); c.moveTo(x, labelY + 8); c.lineTo(x, H - 44); c.stroke(); c.setLineDash([]);
          c.font = "18px system-ui"; c.fillStyle = "#ffd98a"; c.fillText(g + " " + fmtTime(new Date(v)).replace(/\s?([AP])M/i, (m, a) => a.toLowerCase()), x, labelY);
        }
      }
    }
    // events: a marker on the temperature line at the start time, a thin line down, and a label with time and temperature
    const tempAt = ms => { const f = (ms - rows[0].t) / 3600e3, i = Math.max(0, Math.min(n - 2, Math.floor(f))), u = Math.max(0, Math.min(1, f - i));
      return temps[i] + (temps[i + 1] - temps[i]) * u; };
    const evs = this.s.events === false ? [] : calEvents(this.s.cals).filter(e => !e.allDay).map(e => ({e, ms:evDate(e).getTime(), x:tOf(evDate(e).getTime())})).filter(p => p.x != null).slice(0, 6);
    let lastX = -1e9, row = 0;
    evs.forEach(p => {
      const tv = tempAt(p.ms), cy = Y(tv);
      row = p.x - lastX < 230 ? (row + 1) % 2 : 0;
      if (compact && row && p.x - lastX < 230) return;      // a short chart has one row of event labels, below the curve
      lastX = p.x;
      const ec = /^#[0-9a-f]{6}$/i.test(p.e.color || "") ? p.e.color : null, EC = ec || ACC;      // the calendar's own color marks its events
      const ly = compact ? B + 14 : B - 16 - row * 32;
      c.strokeStyle = EC; c.globalAlpha = .7; c.lineWidth = 2; c.setLineDash([3, 4]);
      c.beginPath(); c.moveTo(p.x, cy + 8); c.lineTo(p.x, ly - 12); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      c.fillStyle = "#0b0f16"; c.strokeStyle = EC; c.lineWidth = 3; c.beginPath(); c.arc(p.x, cy, 7, 0, 7); c.fill(); c.stroke();
      const nm = p.e.summary.length > 20 ? p.e.summary.slice(0, 19) + "…" : p.e.summary;
      const tx = shortTime(new Date(p.ms)) + " " + nm + " · " + Math.round(tv) + "°";
      c.font = "600 16px system-ui"; const tw = c.measureText(tx).width;
      let lx = p.x - tw / 2 - 8; lx = Math.max(L - 10, Math.min(R + 10 - tw - 16, lx));
      c.fillStyle = "rgba(20,40,70,.92)"; c.beginPath(); c.roundRect ? c.roundRect(lx, ly - 12, tw + 16, 26, 8) : c.rect(lx, ly - 12, tw + 16, 26); c.fill();
      if (ec){ c.fillStyle = ec; c.beginPath(); c.roundRect ? c.roundRect(lx, ly - 12, 5, 26, [8, 0, 0, 8]) : c.rect(lx, ly - 12, 5, 26); c.fill(); }
      c.fillStyle = TX; c.textAlign = "left"; c.fillText(tx, lx + (ec ? 11 : 8), ly + 6); c.textAlign = "center";
    });
    // summary line
    let iHi = 0, iLo = 0; temps.forEach((v, i) => { if (v > temps[iHi]) iHi = i; if (v < temps[iLo]) iLo = i; });
    const hr = i => i === 0 ? tr("now") : new Date(rows[i].t).toLocaleTimeString([], {hour:"numeric"});
    const wet = rows.findIndex(r => r.pp >= 50);
    box.querySelector(".gs").textContent = tr("High {temp} {time}", {temp:Math.round(temps[iHi]) + "°", time:hr(iHi)}) + " · " + tr("Low {temp} {time}", {temp:Math.round(temps[iLo]) + "°", time:hr(iLo)}) +
      " · " + (wet < 0 ? tr("Dry") : SNOWY(rows[wet].code) ? tr(wet === 0 ? "Snow likely now" : "Snow likely from {time}", {time:hr(wet)}) : tr(wet === 0 ? "Rain likely now" : "Rain likely from {time}", {time:hr(wet)}));
    const oh = box.querySelector(".ovl").offsetHeight;
    if (oh !== this.ovh){ this.ovh = oh; this.drawClassic(); }      // the summary's height decides where the chart starts
  },
  // Quiet and Hybrid: drawn in the theme's own colors, laid out for the box (labels thin out to fit, events get lanes of their own, nothing is cut with "…")
  drawThemed(quiet){
    const box = this.box, cv = box.querySelector("canvas"), W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    box.classList.toggle("sm", H < 350);
    this.size = W + "x" + H;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    const css = getComputedStyle(box), tok = (k, d) => css.getPropertyValue(k).trim() || d;
    const TX = tok("--text", "#e9ecf1"), DIM = tok("--text-dim", "#a9b1bb"), INFO = tok("--info", "#8fc3ff"), ACC = tok("--accent", "#7cb7ff"),
      SUNR = tok("--ic-sunrise", "#ffab5c"), SUNS = tok("--ic-sunset", "#ff9b73");
    const FONT = css.fontFamily || "system-ui";
    const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const rgb = col => { const z = document.createElement("canvas").getContext("2d"); z.fillStyle = col; const v = z.fillStyle; if (v[0] === "#") return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)); return (v.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); };
    const rgba = (col, a) => { const r = rgb(col); return "rgba(" + r[0] + "," + r[1] + "," + r[2] + "," + a + ")"; };
    const lumOf = col => { const r = rgb(col).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r[0] + .7152 * r[1] + .0722 * r[2]; };
    const darkCard = lumOf(TX) > .4;      // light text means a dark tile
    const rows = hourlyFrom(STATE.wx, this.s.hours || 18);
    const gs = box.querySelector(".gs");
    if (rows.length < 3){ gs.textContent = ""; c.fillStyle = DIM; c.font = "18px " + FONT; c.fillText(tr(STATE.noLoc ? "Set your location in Setup to see the forecast" : "Waiting for the forecast…"), 24, H / 2); return; }
    const n = rows.length, temps = rows.map(r => r.temp);
    let iHi = 0, iLo = 0; temps.forEach((v, i) => { if (v > temps[iHi]) iHi = i; if (v < temps[iLo]) iLo = i; });
    const hr = i => i === 0 ? tr("now") : new Date(rows[i].t).toLocaleTimeString([], {hour:"numeric"});
    const wet = rows.findIndex(r => r.pp >= 50);
    // summary: whole facts only, packed onto as many lines as the box can spare; the least useful (low, then high) go first, never cut in half
    const facts = {
      hi:tr("High {temp} {time}", {temp:Math.round(temps[iHi]) + "°", time:hr(iHi)}),
      lo:tr("Low {temp} {time}", {temp:Math.round(temps[iLo]) + "°", time:hr(iLo)}),
      rain:wet < 0 ? tr("Dry") : SNOWY(rows[wet].code) ? tr(wet === 0 ? "Snow likely now" : "Snow likely from {time}", {time:hr(wet)}) : tr(wet === 0 ? "Rain likely now" : "Rain likely from {time}", {time:hr(wet)})};
    // a box too short for any event chip says how many events are coming instead, so none is silently dropped
    const evCount = this.s.events === false ? 0 : calEvents(this.s.cals).filter(e => !e.allDay).map(e => evDate(e).getTime()).filter(ms => ms >= rows[0].t && ms <= rows[n - 1].t).length;
    const estLanes = Math.floor((H - 16 - (this.ovhT || 48) - 8 - 10 - 28 - (H < 350 ? 84 : 150) - (H < 350 ? 34 : 66)) / 32);
    const keys0 = ["hi", "lo", "rain"];
    if (evCount && estLanes < 1){ facts.ev = tr(evCount === 1 ? "1 event coming" : "{n} events coming", {n:evCount}); keys0.push("ev"); }
    const availW = W - 2 * 20, maxLines = H < 230 ? 1 : 2;
    c.font = "17px " + FONT;
    const pack = keys => { const out = []; let cur = []; for (const k of keys){ const t = (cur.concat(facts[k])).join(" · "); if (cur.length && c.measureText(t).width > availW){ out.push(cur.join(" · ")); cur = [facts[k]]; } else cur.push(facts[k]); } if (cur.length) out.push(cur.join(" · ")); return out; };
    let keys = keys0, lines = pack(keys);
    for (const drop of ["lo", "hi"]){ if (lines.length <= maxLines) break; keys = keys.filter(k => k !== drop); lines = pack(keys); }
    gs.innerHTML = lines.map(esc).join("<br>");
    const ovh = box.querySelector(".ovl").offsetHeight;
    const padX = 20, top = (box.querySelector(".ovl").offsetTop || 16) + ovh + 8, bottom = 10;
    const L = padX + 12, R = W - padX - 12, step = (R - L) / (n - 1);
    const X = i => L + step * i;
    const tOf = ms => { const f = (ms - rows[0].t) / (rows[n - 1].t - rows[0].t); return f >= 0 && f <= 1 ? L + (R - L) * f : null; };
    const compact = H < 350, icons = !quiet && !compact;
    const tickRow = 28, laneH = 32, fitWords = (txt, maxW) => { const w = txt.split(" "); let o = ""; for (const x of w){ const t = o ? o + " " + x : x; if (c.measureText(t).width > maxW) break; o = t; } return o; };
    // events: markers on the curve, labels in lanes under the hours (as many lanes as the box can spare)
    const evs = this.s.events === false ? [] : calEvents(this.s.cals).filter(e => !e.allDay).map(e => ({e, ms:evDate(e).getTime(), x:tOf(evDate(e).getTime())})).filter(p => p.x != null).slice(0, 8);
    const stack = icons ? 66 : 34, minPlot = compact ? 84 : 150;
    const maxLanes = Math.max(0, Math.min(3, Math.floor((H - top - bottom - tickRow - minPlot - stack) / laneH)));
    c.font = "600 16px " + FONT;
    // each event gets a chip: its whole title on one line, else wrapped onto two (when there is room), else it is counted in "+N more"; titles are never cut
    const place = reserve => {
      const lanes = [], chips = []; let skipped = 0;
      c.font = "600 16px " + FONT;
      if (reserve && maxLanes) lanes[0] = [{x:W - 8 - reserve, w:reserve}];
      evs.forEach(p => {
        const ec = /^#[0-9a-f]{6}$/i.test(p.e.color || "") ? p.e.color : null, tm = shortTime(new Date(p.ms)), name = p.e.summary || "", lead = quiet ? 18 : 16;
        if (!name) { skipped++; return; }
        const full = tm + " " + name, fullW = c.measureText(full).width, textMax = Math.max(90, Math.min(W * .46, 300) - lead - 12), cands = [];
        if (fullW + lead + 12 <= W * .6) cands.push({lines:[full], w:fullW + lead + 12});
        if (maxLanes >= 2){
          const l1 = fitWords(full, textMax), rest = full.slice(l1.length).trim();
          if (l1 && rest && c.measureText(rest).width <= textMax) cands.push({lines:[l1, rest], w:Math.max(c.measureText(l1).width, c.measureText(rest).width) + lead + 12});
        }
        for (const cd of cands){
          const span = cd.lines.length, x = Math.max(8, Math.min(W - 8 - cd.w, p.x - cd.w / 2));
          let li = -1;
          for (let k = 0; k + span <= maxLanes && li < 0; k++){ let free = true; for (let q = k; q < k + span; q++) if ((lanes[q] || []).some(b => x < b.x + b.w + 8 && x + cd.w > b.x - 8)) free = false; if (free) li = k; }
          if (li < 0) continue;
          for (let q = li; q < li + span; q++) (lanes[q] = lanes[q] || []).push({x, w:cd.w});
          chips.push({p, ec, lines:cd.lines, x, w:cd.w, li, span}); return;
        }
        skipped++;
      });
      return {lanes, chips, skipped};
    };
    let pl = place(0);
    if (pl.skipped){ c.font = "600 15px " + FONT; pl = place(c.measureText(tr("+{n} more", {n:pl.skipped})).width + 12); }      // keep room for the count
    const {lanes, chips, skipped} = pl;
    const usedLanes = Math.max(chips.length ? Math.max(...chips.map(k => k.li + k.span)) : 0, skipped && maxLanes ? 1 : 0);
    const more = skipped && maxLanes ? tr("+{n} more", {n:skipped}) : "";
    // vertical layout, bottom up: lanes, hours, rain, then the curve
    const rainMax = Math.max(...rows.map(r => r.pp || 0)), hasRain = rainMax >= 10;
    const laneTop = H - bottom - usedLanes * laneH + (usedLanes ? 2 : 0);
    const axisY = laneTop - (usedLanes ? 4 : 0) - tickRow + 4;      // the hours sit on this line
    const rb = hasRain ? (compact ? 36 : 46) : 0, plotB = axisY - rb - (rb ? 6 : 4), T = top + stack;
    const lo = Math.min(...temps) - 2, hi = Math.max(...temps) + 2;
    const Y = v => plotB - (v - lo) / (hi - lo) * (plotB - T);
    // night bands
    c.fillStyle = darkCard ? "rgba(0,0,0,.24)" : rgba(TX, .06);
    rows.forEach((r, i) => { if (!r.day && i < n - 1) c.fillRect(X(i), top - 4, X(i + 1) - X(i) + .5, axisY - top + 4); });
    // faint rules (Quiet): three, in the text's color
    if (quiet){ c.strokeStyle = rgba(TX, .14); c.lineWidth = 1; for (const f of [0, .5, 1]){ const y = Math.round(plotB - (plotB - T) * f) + .5; c.beginPath(); c.moveTo(L - 8, y); c.lineTo(R + 8, y); c.stroke(); } }
    // rain: bars in the band under the curve, percent above the likelier ones
    const strideMin = Math.max(1, Math.ceil(58 / step));
    const STR = [1, 2, 3, 4, 6, 8, 12].find(v => v >= strideMin) || 12;
    if (hasRain){
      const bw = quiet ? 4 : Math.max(5, Math.min(18, step * .55)), bh = rb - 18;
      rows.forEach((r, i) => {
        if (!r.pp || r.pp < 10) return;
        const h = Math.max(3, bh * r.pp / 100);
        c.fillStyle = rgba(INFO, r.pp >= 50 ? .9 : .5);
        c.beginPath(); c.roundRect ? c.roundRect(X(i) - bw / 2, axisY - 2 - h, bw, h, quiet ? 2 : 4) : c.rect(X(i) - bw / 2, axisY - 2 - h, bw, h); c.fill();
        if (r.pp >= 30 && i % STR === 0){ c.fillStyle = INFO; c.font = "600 15px " + FONT; c.textAlign = "center"; c.fillText(r.pp + "%", Math.max(16, Math.min(W - 16, X(i))), axisY - 6 - h); }
      });
    }
    // the curve
    const path = new Path2D(); path.moveTo(X(0), Y(temps[0]));
    for (let i = 1; i < n; i++){ const xm = (X(i - 1) + X(i)) / 2; path.bezierCurveTo(xm, Y(temps[i - 1]), xm, Y(temps[i]), X(i), Y(temps[i])); }
    const area = new Path2D(path); area.lineTo(X(n - 1), plotB + 4); area.lineTo(X(0), plotB + 4); area.closePath();
    const grad = c.createLinearGradient(0, T, 0, plotB + 4);
    grad.addColorStop(0, rgba(quiet ? TX : ACC, quiet ? .10 : .42)); grad.addColorStop(1, rgba(quiet ? TX : ACC, 0));
    c.fillStyle = grad; c.fill(area);
    c.strokeStyle = ACC; c.lineWidth = quiet ? 2.5 : 4; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(path);
    // temperatures (and, in Hybrid, the weather) at the hours that have room for them
    const hourLabel = i => i === 0 ? tr("Now") : new Date(rows[i].t).toLocaleTimeString([], {hour:"numeric"}).replace(" ", "").toLowerCase();
    c.textAlign = "center";
    const tickXs = [];
    const tempAt = ms => { const f = (ms - rows[0].t) / 3600e3, i = Math.max(0, Math.min(n - 2, Math.floor(f))), u = Math.max(0, Math.min(1, f - i)); return temps[i] + (temps[i + 1] - temps[i]) * u; };
    const markers = evs.map(p => { const r = (quiet ? 6 : 7.5) + 2; return {x:p.x - r, y:Y(tempAt(p.ms)) - r, w:2 * r, h:2 * r}; }), labels = [];
    const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const free = rc => !markers.some(m => hit(rc, m)) && !labels.some(m => hit(rc, m));
    rows.forEach((r, i) => {
      if (i % STR) return;
      const x = Math.max(20, Math.min(W - 20, X(i))), yy = Y(r.temp);
      c.font = (compact ? "600 18px " : "600 20px ") + FONT; const tw = c.measureText(Math.round(r.temp) + "°").width + 4, fh = compact ? 20 : 22;
      // the temperature sits above its point; if an event marker is there it goes below, and if that is taken too it is left out (the event matters more)
      const above = {x:x - tw / 2, y:yy - (quiet ? 12 : 14) - fh + 4, w:tw, h:fh}, below = {x:x - tw / 2, y:yy + 9, w:tw, h:fh};
      let rc = null, up = true;
      if (free(above)) rc = above; else if (yy + 9 + fh <= plotB + 6 && free(below)){ rc = below; up = false; }
      if (rc){
        labels.push(rc); c.fillStyle = TX; c.fillText(Math.round(r.temp) + "°", x, rc.y + fh - 4);
        if (icons && LOOK.mode !== "none"){      // Hybrid's weather: line icons (a pale color emoji would vanish on a light tile), colored by the Icons setting
          const m = ICONLIB.find(wx(r.code, !r.day).g), ir = {x:x - 12, y:up ? rc.y - 28 : yy - 38, w:24, h:24};
          if (m && free(ir)){
            labels.push(ir); c.save(); c.translate(ir.x, ir.y);
            c.strokeStyle = LOOK.mode === "accent" ? ACC : LOOK.mode === "color" && ICONLIB.color(m, !darkCard) || TX; c.lineWidth = ICONLIB.stroke; c.lineCap = "round"; c.lineJoin = "round";
            ICONLIB.PATHS[m[0]].forEach(d => c.stroke(new Path2D(d))); c.restore();
          }
        }
      }
      c.fillStyle = quiet ? ACC : TX; c.beginPath(); c.arc(X(i), yy, quiet ? 4 : 5.5, 0, 7); c.fill();
      tickXs.push([x, hourLabel(i)]);
    });
    // sunrise and sunset: a dashed line and the time in the hours row (the hour label it would sit on gives way)
    const j = STATE.wx, suns = [];
    if (j && j.daily && j.daily.sunrise){
      for (let k = 0; k < j.daily.sunrise.length; k++) for (const [v, g, col] of [[j.daily.sunrise[k], "🌅", SUNR], [j.daily.sunset[k], "🌇", SUNS]]){
        const x = tOf(new Date(v).getTime()); if (x == null) continue;
        suns.push({x, txt:g + " " + fmtTime(new Date(v)).replace(/\s?([AP])M/i, (m, a) => a.toLowerCase()), col});
      }
    }
    c.font = "15px " + FONT;
    suns.forEach(s => { s.w = c.measureText(s.txt).width + 4; });
    suns.forEach(s => {
      c.strokeStyle = rgba(s.col, .6); c.lineWidth = 2; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(s.x, T - 6); c.lineTo(s.x, axisY); c.stroke(); c.setLineDash([]);
    });
    c.textAlign = "center";
    tickXs.forEach(([x, t]) => {
      if (suns.some(s => Math.abs(s.x - x) < s.w / 2 + 22)) return;      // the sun's time takes this spot
      c.fillStyle = DIM; c.font = "15px " + FONT; c.fillText(t, x, axisY + 20);
    });
    suns.forEach(s => { c.fillStyle = TX; c.font = "600 15px " + FONT;      // the line carries the sun's color; its time is in the text color so it reads on any tile
     c.fillText(s.txt, Math.max(s.w / 2 + 4, Math.min(W - s.w / 2 - 4, s.x)), axisY + 20); });
    // events
    evs.forEach(p => {
      const ec = /^#[0-9a-f]{6}$/i.test(p.e.color || "") ? p.e.color : ACC, cy = Y(tempAt(p.ms)), chip = chips.find(k => k.p === p);
      if (chip){
                c.strokeStyle = rgba(ec, .75); c.lineWidth = 2; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(p.x, cy + 9); c.lineTo(p.x, axisY - 1); c.stroke(); c.setLineDash([]);
      }
      c.fillStyle = ec; c.strokeStyle = TX; c.lineWidth = 2.5; c.beginPath(); c.arc(p.x, cy, quiet ? 6 : 7.5, 0, 7); c.fill(); c.stroke();
    });
    chips.forEach(k => {
      const y = laneTop + k.li * laneH, ec = k.ec || ACC, h = k.span === 2 ? laneH + 14 : 27;
      if (!quiet){
        c.fillStyle = rgba(TX, .10); c.beginPath(); c.roundRect ? c.roundRect(k.x, y, k.w, h, 9) : c.rect(k.x, y, k.w, h); c.fill();
        c.fillStyle = ec; c.beginPath(); c.roundRect ? c.roundRect(k.x, y, 6, h, [9, 0, 0, 9]) : c.rect(k.x, y, 6, h); c.fill();
      } else { c.fillStyle = ec; c.strokeStyle = rgba(TX, .6); c.lineWidth = 1.5; c.beginPath(); c.arc(k.x + 7, y + 14, 5, 0, 7); c.fill(); c.stroke(); }
      c.fillStyle = TX; c.font = "600 16px " + FONT; c.textAlign = "left";
      k.lines.forEach((t, q) => c.fillText(t, k.x + (quiet ? 18 : 14), y + 19 + q * 18));
      k.rect = {x:k.x, y, w:k.w, h};
    });
    this.hits = {W, H, labels, markers, chips:chips.map(k => ({rect:k.rect, text:k.lines.join(" "), full:shortTime(new Date(k.p.ms)) + " " + k.p.e.summary})), skipped, more:!!more};
    if (more){
      c.font = "600 15px " + FONT; c.fillStyle = DIM; c.textAlign = "right"; c.fillText(more, W - 8, laneTop + 19);      // lane 1 keeps room for the count
    }
    if (ovh !== this.ovhT){ this.ovhT = ovh; this.drawThemed(quiet); }      // the summary's height decides where the chart starts
  },
  tick(){
    if (this.size !== this.box.clientWidth + "x" + this.box.clientHeight || Date.now() - this.drawn > 60e3 || this.kind !== slug(styleOf(this.tile)) ||
        this.wx !== STATE.wx || this.ev !== STATE.events) this.show();
  },
  hide(){}
});
