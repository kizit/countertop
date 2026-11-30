/* Lab overlay for the Next hours chart. Re-registers the tile with a draw() that follows the theme.
   Needs `const LV = "adapt" | "quiet" | "bold"` set before it (the experiment adds that line).
   adapt: the same chart, but every color comes from the theme instead of a fixed dark palette.
   quiet: calmer. Thin accent line, no fill, no emoji, rain as thin bars, labels only where they matter.
   bold:  read-from-across-the-room. Larger type, thicker line, rain labeled, solid accent event chips. */
const ST = {
  adapt:{fill:true, icons:true, fs:1, lw:4, rain:.55, rainLbl:30, chip:"soft", hiLoOnly:false, every:0},
  quiet:{fill:false, icons:false, fs:1, lw:3, rain:.18, rainLbl:101, chip:"text", hiLoOnly:false, every:3},
  bold:{fill:true, icons:true, fs:1.3, lw:6, rain:.7, rainLbl:20, chip:"solid", hiLoOnly:false, every:0}
}[LV];
const inkOn = col => { const m = /^#([0-9a-f]{6})$/i.exec(col.trim()); if (!m) return "#fff"; const n = parseInt(m[1], 16), l = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; return l > .6 ? "#10141a" : "#fff"; };
const NH_DRAW = function(){
  const box = this.box, cv = box.querySelector("canvas"), W = box.clientWidth, H = box.clientHeight;
  if (!W || !H) return;
  box.classList.toggle("sm", H < 350);
  this.size = W + "x" + H;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
  const css = getComputedStyle(box), light = document.documentElement.classList.contains("light"), k = ST.fs;
  const TX = css.getPropertyValue("--text").trim() || "#e9ecf1", DIM = css.getPropertyValue("--text-dim").trim() || "#98a0aa",
    ACC = css.getPropertyValue("--accent").trim() || "#7cb7ff", INSET = css.getPropertyValue("--inset").trim() || "rgba(255,255,255,.06)";
  const INFO = light ? "#2563b8" : (css.getPropertyValue("--info").trim() || "#8fc3ff");
  const LINE = LV === "adapt" ? (light ? "#d17a00" : "#ffbe6b") : ACC;
  const SUN = light ? "#9a5a00" : "#ffd98a", SUNL = light ? "rgba(190,115,0,.55)" : "rgba(255,210,120,.5)";
  const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const rows = hourlyFrom(STATE.wx, this.s.hours || 18);
  if (rows.length < 3){ c.fillStyle = DIM; c.font = "22px system-ui"; c.fillText(tr("Waiting for the forecast…"), 30, H / 2); return; }
  const compact = H < 350;
  const ovl = box.querySelector(".ovl"), top = (ovl ? ovl.offsetHeight : 0) + 18, labelY = top + 22;
  const B = H - Math.min(120, H * .27), n = rows.length;
  const L = 40, R = W - 40, T = Math.min(B - 40, Math.max(Math.min(185, H * .55), labelY + 14 + (compact ? 38 : 86) * (k > 1 ? 1.15 : 1)));
  const X = i => L + (R - L) * i / (n - 1);
  const temps = rows.map(r => r.temp), lo = Math.min(...temps) - 3, hi = Math.max(...temps) + 3;
  const Y = v => B - (v - lo) / (hi - lo) * (B - T);
  const tOf = ms => { const f = (ms - rows[0].t) / (rows[n - 1].t - rows[0].t); return f >= 0 && f <= 1 ? L + (R - L) * f : null; };
  // night shading
  rows.forEach((r, i) => { if (!r.day && i < n - 1){ c.fillStyle = light ? "rgba(40,55,110,.09)" : "rgba(10,14,40,.35)"; c.fillRect(X(i), 40, X(i + 1) - X(i) + 1, H - 40); } });
  if (LV === "quiet"){ c.strokeStyle = INSET; c.lineWidth = 1; for (let g = 0; g < 4; g++){ const y = T + (B - T) * g / 3; c.beginPath(); c.moveTo(L, y); c.lineTo(R, y); c.stroke(); } }
  // rain bars
  const bw = Math.max(ST.rain > .3 ? 6 : 4, (R - L) / n * ST.rain);
  rows.forEach((r, i) => {
    if (!r.pp) return;
    const h = (H - B - 46) * r.pp / 100;
    c.fillStyle = INFO; c.globalAlpha = r.pp >= 50 ? .85 : .45;
    c.beginPath(); c.roundRect ? c.roundRect(X(i) - bw / 2, H - 46 - h, bw, h, Math.min(4, bw / 2)) : c.rect(X(i) - bw / 2, H - 46 - h, bw, h); c.fill(); c.globalAlpha = 1;
    if (!compact && r.pp >= ST.rainLbl && (i % 2 === 0 || n <= 12)){ c.fillStyle = INFO; c.font = "600 " + Math.round(14 * k) + "px system-ui"; c.textAlign = "center"; c.fillText(r.pp + "%", X(i), H - 52 - h); }
  });
  // temperature area + line
  const line = new Path2D(); line.moveTo(X(0), Y(temps[0]));
  for (let i = 1; i < n; i++){ const xm = (X(i - 1) + X(i)) / 2; line.bezierCurveTo(xm, Y(temps[i - 1]), xm, Y(temps[i]), X(i), Y(temps[i])); }
  if (ST.fill){
    const grad = c.createLinearGradient(0, T, 0, B + 40);
    const rgb = LV === "adapt" ? (light ? "209,122,0" : "255,180,90") : null;
    if (rgb){ grad.addColorStop(0, "rgba(" + rgb + (light ? ",.28)" : ",.45)")); grad.addColorStop(1, "rgba(" + rgb + ",0)"); }
    else { grad.addColorStop(0, LINE); grad.addColorStop(1, "transparent"); }
    const area = new Path2D(line); area.lineTo(X(n - 1), B + 40); area.lineTo(X(0), B + 40); area.closePath();
    c.save(); c.globalAlpha = rgb ? 1 : .3; c.fillStyle = grad; c.fill(area); c.restore();
  }
  c.strokeStyle = LINE; c.lineWidth = ST.lw; c.lineJoin = "round"; c.stroke(line);
  // labels
  const every = ST.every || (n > 24 ? 4 : n > 12 ? 3 : 2);
  c.textAlign = "center";
  rows.forEach((r, i) => {
    if (i % every) return;
    c.fillStyle = TX; c.font = "600 " + Math.round((compact ? 19 : 22) * k) + "px system-ui";
    c.fillText(Math.round(r.temp) + "°", X(i), Y(r.temp) - (compact ? 21 : 34) * (k > 1 ? 1.1 : 1));
    if (!compact && ST.icons){ c.font = Math.round(24 * k) + "px system-ui"; c.fillText(wx(r.code, !r.day).g, X(i), Y(r.temp) - 62 * (k > 1 ? 1.2 : 1)); }
    c.fillStyle = DIM; c.font = Math.round(16 * k) + "px system-ui";
    c.fillText(i === 0 ? tr("Now") : new Date(r.t).toLocaleTimeString([], {hour:"numeric"}).replace(" ", "").toLowerCase(), X(i), H - 20);
    c.fillStyle = LV === "adapt" ? TX : LINE; c.beginPath(); c.arc(X(i), Y(r.temp), LV === "quiet" ? 4 : 5, 0, 7); c.fill();
  });
  // sunrise / sunset
  const j = STATE.wx;
  if (j && j.daily && j.daily.sunrise){
    for (let q = 0; q < j.daily.sunrise.length; q++){
      for (const [v, g] of [[j.daily.sunrise[q], "🌅"], [j.daily.sunset[q], "🌇"]]){
        const x = tOf(new Date(v).getTime()); if (x == null) continue;
        c.strokeStyle = SUNL; c.setLineDash([4, 6]); c.lineWidth = 2;
        c.beginPath(); c.moveTo(x, labelY + 8); c.lineTo(x, H - 44); c.stroke(); c.setLineDash([]);
        c.font = Math.round(18 * k) + "px system-ui"; c.fillStyle = SUN;
        c.fillText((ST.icons ? g + " " : "") + fmtTime(new Date(v)).replace(/\s?([AP])M/i, (m, a) => a.toLowerCase()), x, labelY);
      }
    }
  }
  // events
  const tempAt = ms => { const f = (ms - rows[0].t) / 3600e3, i = Math.max(0, Math.min(n - 2, Math.floor(f))), u = Math.max(0, Math.min(1, f - i)); return temps[i] + (temps[i + 1] - temps[i]) * u; };
  const evs = this.s.events === false ? [] : calEvents(this.s.cals).filter(e => !e.allDay).map(e => ({e, ms:evDate(e).getTime(), x:tOf(evDate(e).getTime())})).filter(p => p.x != null).slice(0, 6);
  let lastX = -1e9, row = 0;
  evs.forEach(p => {
    const tv = tempAt(p.ms), cy = Y(tv);
    row = p.x - lastX < 230 * k ? (row + 1) % 2 : 0;
    if (compact && row && p.x - lastX < 230) return;
    lastX = p.x;
    const ly = compact ? B + 14 : B - 16 - row * 32 * k;
    c.strokeStyle = ACC; c.globalAlpha = .7; c.lineWidth = 2; c.setLineDash([3, 4]);
    c.beginPath(); c.moveTo(p.x, cy + 8); c.lineTo(p.x, ly - 12); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    c.fillStyle = light ? "#fff" : "#0b0f16"; c.strokeStyle = ACC; c.lineWidth = 3; c.beginPath(); c.arc(p.x, cy, 7, 0, 7); c.fill(); c.stroke();
    const nm = p.e.summary.length > 20 ? p.e.summary.slice(0, 19) + "…" : p.e.summary;
    const tx = shortTime(new Date(p.ms)) + " " + nm + " · " + Math.round(tv) + "°";
    c.font = "600 " + Math.round(16 * k) + "px system-ui"; const tw = c.measureText(tx).width, bh = 26 * k;
    let lx = p.x - tw / 2 - 8; lx = Math.max(L - 10, Math.min(R + 10 - tw - 16, lx));
    if (ST.chip !== "text"){
      c.fillStyle = ST.chip === "solid" ? ACC : (light ? "rgba(30,50,90,.10)" : "rgba(20,40,70,.92)");
      c.beginPath(); c.roundRect ? c.roundRect(lx, ly - bh / 2 - 1, tw + 16, bh, 8) : c.rect(lx, ly - bh / 2 - 1, tw + 16, bh); c.fill();
    }
    c.fillStyle = ST.chip === "solid" ? inkOn(ACC) : TX; c.textAlign = "left"; c.fillText(tx, lx + 8, ly + 6 * k); c.textAlign = "center";
  });
  // summary line (as built in)
  let iHi = 0, iLo = 0; temps.forEach((v, i) => { if (v > temps[iHi]) iHi = i; if (v < temps[iLo]) iLo = i; });
  const hr = i => i === 0 ? tr("now") : new Date(rows[i].t).toLocaleTimeString([], {hour:"numeric"});
  const wet = rows.findIndex(r => r.pp >= 50);
  box.querySelector(".gs").textContent = tr("High {temp} {time}", {temp:Math.round(temps[iHi]) + "°", time:hr(iHi)}) + " · " + tr("Low {temp} {time}", {temp:Math.round(temps[iLo]) + "°", time:hr(iLo)}) +
    " · " + (wet < 0 ? tr("Dry") : SNOWY(rows[wet].code) ? tr(wet === 0 ? "Snow likely now" : "Snow likely from {time}", {time:hr(wet)}) : tr(wet === 0 ? "Rain likely now" : "Rain likely from {time}", {time:hr(wet)}));
  const oh = box.querySelector(".ovl").offsetHeight;
  if (oh !== this.ovh){ this.ovh = oh; this.draw(); }
};
// re-register the real tile with the same build/show/tick, and the lab's draw()
(function(){
  const m = TYPES.nexthours;
  viewTile("nexthours", {title:m.title, cat:m.cat, size:m.size, feeds:m.feeds, desc:m.desc, settings:m.settings}, {
    build(box){ box.innerHTML = '<canvas data-keep></canvas><div class="ovl tl"><b>Next hours</b><span class="gs"></span></div>'; this.box = box; },
    show(){ this.drawn = Date.now(); this.wx = STATE.wx; this.ev = STATE.events; this.draw(); },
    draw: NH_DRAW,
    tick(){ if (this.size !== this.box.clientWidth + "x" + this.box.clientHeight || Date.now() - this.drawn > 60e3 || this.wx !== STATE.wx || this.ev !== STATE.events) this.show(); },
    hide(){}
  });
})();
