/* Day timeline: today's events laid out along the hours. Styles: Classic (the usual blocks), Ruler (Editorial) and Horizon (Instrument).
   Ruler and Horizon write every event's title in full (wrapping, never cut with "…"); when the day is too busy for that, the least useful events
   (ones already over, then the furthest away) are left out of the picture and counted ("+N more"). */
Tile("timeline", {
  title:"Day timeline", cat:"Calendar", every:60, size:[24, 6, 16, 4], feeds:["events"],
  desc:"Today laid out along the hours, with your events as blocks and a line for now, so free time is easy to spot. After the evening it shows tomorrow.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Classic", "Ruler", "Horizon"], default:"Follow theme", fam:{standard:"Classic", editorial:"Ruler", instrument:"Horizon"}, help:"Classic: events as blocks on the hours. Ruler: an hour ruler with each event's title in full above a slim bar showing how long it lasts. Horizon: a day line shaded for daylight, with each event as a light on it and its title above; the now marker is a sun or moon. Ruler and Horizon count what they had to leave out."},
    cals:{type:"source", kind:"calendars", multi:true, label:"Calendars", default:[]},
    from:{type:"int", label:"Starts at (hour)", default:7, min:0, max:12},
    to:{type:"int", label:"Ends at (hour)", default:22, min:13, max:24}
  },
  css:`.m-tl .ax{position:relative;flex:1 1 auto;min-height:60px;margin-top:4px}
    .m-tl .hr{position:absolute;top:0;bottom:22px;border-left:1px solid var(--surface-line)}
    .m-tl .hr span{position:absolute;bottom:-24px;left:-14px;font-size:15px;color:var(--faint);white-space:nowrap}
    .m-tl .hr.first span{left:0} .m-tl .hr.last span{left:auto;right:-1px}
    .m-tl .ev{position:absolute;height:38px;border-radius:9px;background:var(--ec,color-mix(in srgb,var(--accent) 35%,transparent));padding:6px 10px;font-size:19px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box;border:1px solid var(--surface-line)}
    .m-tl .now{position:absolute;top:-4px;bottom:18px;border-left:2px solid var(--bad)}
    .m-tl{display:flex;flex-direction:column}
    .m-tl.tl-ruler h3,.m-tl.tl-horizon h3{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px}
    .m-tl.tl-ruler h3 small,.m-tl.tl-horizon h3 small{color:var(--dim);white-space:normal;margin-left:auto}
    .m-tl .tla{position:relative;flex:1 1 0;min-height:0;overflow:hidden;font-size:17px;line-height:1.25}
    .m-tl .tla .tle{position:absolute;color:var(--fg);overflow-wrap:break-word;box-sizing:border-box;z-index:2}
    .m-tl .tla .tle{background:var(--surface);border-radius:4px}
    .m-tl .tla .tle.past{color:var(--fg2)}
    .m-tl .tla .tlb{position:absolute;border-radius:3px;background:var(--ec,var(--accent))}
    .m-tl .tla .tlb.past{opacity:.55}
    .m-tl .tla .tlh{position:absolute;font-size:15px;line-height:1.2;color:var(--fg2);white-space:nowrap}
    .m-tl .tla .tlt{position:absolute;width:1px;background:var(--line)}
    .m-tl .tla .tlx{position:absolute;height:1px;background:var(--dim);opacity:.6}
    .m-tl .tla .tln{position:absolute;width:2px;background:var(--accent);z-index:1}
    .m-tl .tla .tlm{position:absolute;font-size:15px;line-height:1.2;color:var(--dim);white-space:nowrap;right:0;z-index:3}
    .m-tl .tla .tlq{position:absolute;left:0;color:var(--dim);font-size:17px}
    .m-tl.tl-ruler .tla .tle{font-family:Fraunces,Georgia,serif}
    .m-tl.tl-ruler .tla .tlh{font-family:Fraunces,Georgia,serif;font-style:italic}
    .m-tl.tl-horizon .tla .tle{text-align:center;background:var(--surface);border-radius:4px}
    .m-tl.tl-horizon .tla .tll{z-index:1}
    .m-tl.tl-horizon .tla .tlk{position:absolute;border-radius:50%;background:var(--ec,var(--accent));box-shadow:0 0 0 2px var(--surface);z-index:2}
    .m-tl.tl-horizon .tla .tlk.past{opacity:.55}
    .m-tl.tl-horizon .tla .tll{position:absolute;width:1px;background:var(--dim);opacity:.7}
    .m-tl.tl-horizon .tla .tlr{position:absolute;border-radius:7px;background:var(--track,var(--line))}
    .m-tl.tl-horizon .tla .tlr.tld{background:color-mix(in srgb,var(--accent) 45%,transparent)}
    .m-tl.tl-horizon .tla .tls{position:absolute;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px var(--surface);z-index:3}
    .m-tl.tl-horizon .tla .tls.moon{background:transparent;border:2px solid var(--fg);box-shadow:0 0 0 2px var(--surface)}`,
  cls:"m-tl", noFit:true,
  render(el){
    const st = this.styleName, styled = st === "Ruler" || st === "Horizon";
    el.classList.toggle("tl-ruler", st === "Ruler"); el.classList.toggle("tl-horizon", st === "Horizon");
    if (styled) return this.tlDraw(el, st === "Ruler" ? "ruler" : "horizon");
    this.tlStop(el);
    const s = this.s, a = s.from == null ? 7 : s.from, b = s.to == null ? 22 : s.to, now = new Date();
    const day = now.getHours() >= b ? new Date(now.getTime() + 86400e3) : now, d0 = startOfDay(day).getTime();
    const t0 = d0 + a * 3600e3, t1 = d0 + b * 3600e3, pct = t => ((t - t0) / (t1 - t0) * 100);
    const E = eventsOn(day, s.cals).filter(e => !e.allDay), allday = eventsOn(day, s.cals).filter(e => e.allDay);
    let h = (el.clientHeight && el.clientHeight < 180 ? "" : '<h3><span>' + tr(day === now ? "Today" : "Tomorrow") + '</span>' + (allday.length ? '<small>' + esc(allday.map(e => e.summary).join(" · ")) + '</small>' : "") + '</h3>') + '<div class="ax" data-keep>';      // a very short box keeps the hours and drops the heading
    const stepH = b - a > 10 ? 2 : 1, lastX = a + Math.floor((b - a) / stepH) * stepH;      // the first and last hour labels sit inside the edges
    for (let x = a; x <= b; x += stepH) h += '<div class="hr' + (x === a ? " first" : x === lastX ? " last" : "") + '" style="left:' + pct(d0 + x * 3600e3) + '%"><span>' + new Date(d0 + x * 3600e3).toLocaleTimeString([], {hour:"numeric"}) + '</span></div>';
    const lanes = [];
    E.forEach(e => {
      const st = evDate(e).getTime(), en = e.end ? new Date(e.end).getTime() : st + 3600e3;
      if (en < t0 || st > t1) return;
      let ln = lanes.findIndex(x => x <= st); if (ln < 0){ ln = lanes.length; lanes.push(0); } lanes[ln] = en;
      const L = Math.max(0, pct(st)), R = Math.min(100, pct(en));
      h += '<div class="ev" style="left:' + L + '%;width:calc(' + Math.max(R - L, 3) + '% - 3px);top:' + (ln * 44) + 'px' + (e.color ? ";--ec:color-mix(in srgb," + esc(e.color) + " 53%,transparent)" : "") + '">' + esc(e.summary || "") + '</div>';
    });
    if (day === now && now.getTime() > t0 && now.getTime() < t1) h += '<div class="now" style="left:' + pct(now.getTime()) + '%"></div>';
    if (!E.length) h += '<div class="empty" style="position:absolute;top:4px;left:0">Nothing scheduled' + ((SOURCES.calendars || []).length ? "" : ": connect a calendar in Setup") + '</div>';
    el.innerHTML = h + '</div>';
  },
  // ---- Ruler and Horizon ----
  tlStop(el){
    if (el._tlRaf && typeof cancelAnimationFrame === "function"){ cancelAnimationFrame(el._tlRaf); el._tlRaf = 0; }
    if (el._tlObs){ el._tlObs.disconnect(); el._tlObs = null; }
  },
  tlDraw(el, st){
    const s = this.s, a = s.from == null ? 7 : s.from, b = s.to == null ? 22 : s.to, now = new Date();
    const isToday = now.getHours() < b, day = isToday ? now : new Date(now.getTime() + 86400e3), d0 = startOfDay(day).getTime();
    const all = eventsOn(day, s.cals), wx = (STATE.wx && STATE.wx.daily) || null, k = isToday ? 0 : 1;
    const sun = wx && wx.sunrise && wx.sunset && wx.sunrise[k] && wx.sunset[k] ? {r:new Date(wx.sunrise[k]).getTime(), s:new Date(wx.sunset[k]).getTime()} : null;
    const ev = all.filter(e => !e.allDay).map(e => { const t = evDate(e).getTime(); return {t, end:e.end ? new Date(e.end).getTime() : t + 3600e3, title:String(e.summary || ""), color:e.color || ""}; })
      .filter(e => !isNaN(e.t) && e.end >= d0 + a * 3600e3 && e.t <= d0 + b * 3600e3).sort((x, y) => x.t - y.t);
    el._tlD = {st, a, b, d0, isToday, now:now.getTime(), ev, allday:all.filter(e => e.allDay).map(e => String(e.summary || "")), sun, hasCal:(SOURCES.calendars || []).length > 0, day:tr(isToday ? "Today" : "Tomorrow")};
    el._tlKey = "";
    this.tlFit(el);
    this.tlStart(el);
  },
  tlStart(el){
    const sched = () => { if (!el.isConnected){ this.tlStop(el); return; } if (!el._tlRaf && typeof requestAnimationFrame === "function") el._tlRaf = requestAnimationFrame(() => { el._tlRaf = 0; if (el.isConnected) this.tlFit(el); else this.tlStop(el); }); };
    sched();
    if (typeof ResizeObserver === "function" && !el._tlObs){ el._tlObs = new ResizeObserver(sched); el._tlObs.observe(el); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sched);
  },
  tlMeasure(text, px, font, weight){
    const c = this._tlCv || (this._tlCv = document.createElement("canvas")), ctx = c.getContext && c.getContext("2d");
    if (!ctx) return String(text).length * px * .56;
    ctx.font = (weight || 400) + " " + px + "px " + font;
    return ctx.measureText(String(text)).width;
  },
  // how many lines a title takes in a box w px wide (words wrap; a word longer than the box breaks)
  tlLines(text, w, px, font){
    let n = 1, cur = 0; const sp = this.tlMeasure(" ", px, font);
    for (const word of String(text).split(/\s+/)){
      const ww = this.tlMeasure(word, px, font);
      if (cur && cur + sp + ww > w){ n++; cur = 0; }
      if (ww > w){ const extra = Math.ceil(ww / w) - 1; n += extra; cur = ww - extra * w; } else cur = cur ? cur + sp + ww : ww;
    }
    return n;
  },
  tlFit(el){
    const D = el._tlD; if (!D) return;
    const key = [el.clientWidth, el.clientHeight, D.st, D.a, D.b, D.d0, Math.floor(D.now / 60e3), D.sun ? D.sun.r + "-" + D.sun.s : "", D.allday.join("|"), D.ev.map(e => e.t + e.end + e.title + e.color).join("~"), D.hasCal].join("|");
    if (key === el._tlKey) return;
    el._tlKey = key;
    const esc = x => this.esc(x), tm = x => esc(new Date(D.d0 + x * 3600e3).toLocaleTimeString([], {hour:"numeric"}));
    const head = el.clientHeight >= 180;      // a very short box keeps the hours and drops the heading
    const hd = n => head ? '<h3><span>' + esc(D.day) + '</span>' + (D.allday.length ? '<small>' + esc(D.allday.join(" · ")) + '</small>' : "") + (n > 0 ? '<small>' + esc(tr("+{n} more", {n})) + '</small>' : "") + '</h3>' : "";
    el.innerHTML = hd(0) + '<div class="tla" data-keep></div>';
    const ax = el.querySelector(".tla"), horizon = D.st === "horizon";
    const zoom = parseFloat(getComputedStyle(ax).zoom) || 1, floorPx = Math.ceil(15 / zoom);
    const aw = ax.clientWidth, ah0 = ax.clientHeight;
    if (aw < 40 || ah0 < 20) return;
    const t0 = D.d0 + D.a * 3600e3, t1 = D.d0 + D.b * 3600e3, X = t => Math.max(0, Math.min(aw, (t - t0) / (t1 - t0) * aw));
    const font = horizon ? (getComputedStyle(ax).fontFamily || "system-ui") : "Fraunces, Georgia, serif";
    const hfont = horizon ? font : "italic " + font.replace(/^italic\s*/, "");
    // the hours: the smallest step whose labels do not touch
    const wid = Math.max(...[D.a, D.b].map(x => this.tlMeasure(new Date(D.d0 + x * 3600e3).toLocaleTimeString([], {hour:"numeric"}), floorPx, hfont))) + 14;
    let step = 1; for (const c of [1, 2, 3, 4, 6, 12]){ step = c; if (aw / (D.b - D.a) * c >= wid) break; }
    const hours = []; for (let x = D.a; x <= D.b; x += step) hours.push(x);
    const lastX = hours[hours.length - 1];
    const band = floorPx * 1.25 + 8 + (horizon ? 18 : 6);      // the ruler or day line with the hour labels
    const cand = D.ev.map((e, i) => { const x0 = X(e.t), x1 = Math.max(X(e.end), x0 + 1), past = e.end <= D.now; return Object.assign({i, x0, x1, past, mid:(x0 + x1) / 2, ongoing:D.now >= e.t && D.now < e.end, pri:0}, e); });
    // keep order by usefulness: what is happening or still to come first (soonest first), then what is over (latest first)
    const rank = cand.slice().sort((p, q) => (p.past - q.past) || (p.past ? q.t - p.t : p.t - q.t));
    const sizes = []; for (let u = 19; u >= floorPx; u -= 2) sizes.push(u); if (sizes[sizes.length - 1] !== floorPx) sizes.push(floorPx);
    const layout = (list, u, availH) => {
      const lh = u * 1.25, out = []; let lanes = 0;
      const placed = [];
      for (const e of list.slice().sort((p, q) => p.t - q.t)){
        const lw = this.tlMeasure(e.title, u, font) + 3;
        const bw = Math.min(aw, lw), lines = lw > aw ? this.tlLines(e.title, aw - 3, u, font) : 1;
        const w = lines > 1 ? aw : bw, h = lines * lh;
        let L, R;
        if (horizon){ L = Math.max(0, Math.min(aw - w, e.mid - w / 2)); R = L + w; }
        else { L = Math.max(0, Math.min(aw - w, e.x0)); R = Math.max(L + w, e.x1); }
        let lane = 0, ok = false;
        for (; lane < 12 && !ok; lane++){
          ok = true;
          for (const p of placed){
            if (p.lane === lane && !(R + 6 <= p.L || L - 6 >= p.R)) { ok = false; break; }
          }
          if (ok) break;
        }
        if (!ok) return null;
        placed.push({e, lane, L, R, w, h, lines});
      }
      // lane heights: a lane is as tall as its tallest title
      const laneH = []; placed.forEach(p => { laneH[p.lane] = Math.max(laneH[p.lane] || 0, p.h); });
      for (let i = 0; i < laneH.length; i++) if (!laneH[i]) laneH[i] = lh;
      const gap = horizon ? 6 : 4, bar = horizon ? 0 : 4;
      const need = laneH.reduce((n, h) => n + h + bar + gap, 0);
      return need <= availH ? {placed, laneH, gap, bar, lh, u} : null;
    };
    // find the biggest text size that shows the most events; events are dropped from the bottom of the ranking until everything left fits
    let best = null, shown = rank.length;
    const reserve = n => (!head && n > 0 ? Math.ceil(floorPx * 1.4) : 0);
    for (; shown >= 0 && !best; shown--){
      const keep = rank.slice(0, shown), left = rank.length - shown, availH = ah0 - band - reserve(left);
      if (availH <= 0 && shown > 0) continue;
      if (!shown){ best = {placed:[], laneH:[], gap:0, bar:0, lh:floorPx * 1.25, u:floorPx}; break; }
      for (const u of sizes){ const r = layout(keep, u, availH); if (r){ best = r; break; } }
    }
    const left = rank.length - best.placed.length;
   
    if (head && left > 0) el.innerHTML = hd(left) + '<div class="tla" data-keep></div>';
    const A = el.querySelector(".tla"), AH = A.clientHeight || ah0, topRes = reserve(left);
    let h = "";
    if (!head && left > 0) h += '<div class="tlm" style="top:0">' + esc(tr("+{n} more", {n:left})) + '</div>';
    const colv = c => c ? ";--ec:" + esc(c) : "";
    // the vertical position of the ruler / day line from the bottom of the area
    const baseY = AH - band + 2;      // top of the ruler line (ruler) or of the day line (horizon)
    const hourLab = (x, top) => '<div class="tlh" style="top:' + top + 'px;left:' + (x === D.a ? 0 : x === lastX ? "auto" : (X(D.d0 + x * 3600e3) - 14) + "px") + ';' + (x === lastX && x !== D.a ? "right:0" : "") + '">' + tm(x) + '</div>';
    const showNow = D.isToday && D.now > t0 && D.now < t1;
    if (!horizon){
      // ruler: titles and slim bars above, the ruler with its hours below
      h += '<div class="tlx" style="left:0;width:' + aw + 'px;top:' + baseY + 'px"></div>';
      hours.forEach(x => { h += '<div class="tlt" style="left:' + X(D.d0 + x * 3600e3) + 'px;top:' + baseY + 'px;height:6px"></div>' + hourLab(x, baseY + 8); });
      let y = topRes; const tops = [];
      best.laneH.forEach(hh => { tops.push(y); y += hh + best.bar + best.gap; });
      best.placed.forEach(p => {
        const ty = tops[p.lane], e = p.e;
        h += '<div class="tle' + (e.past ? " past" : "") + '" style="left:' + p.L + 'px;top:' + ty + 'px;width:' + p.w + 'px;font-size:' + best.u + 'px;line-height:' + best.lh + 'px">' + esc(e.title) + '</div>' +
          '<div class="tlb' + (e.past ? " past" : "") + '" style="left:' + e.x0 + 'px;width:' + Math.max(4, e.x1 - e.x0) + 'px;top:' + (ty + p.h + 1) + 'px;height:' + best.bar + 'px' + colv(e.color) + '"></div>';
      });
      if (showNow) h += '<div class="tln" style="left:' + (X(D.now) - 1) + 'px;top:' + topRes + 'px;height:' + (baseY - topRes + 6) + 'px"></div>';
    } else {
      // horizon: the day line (daylight shaded), its hours, and a light for each event with its title above on a thin leader
      const ty = baseY, th = 14;
      h += '<div class="tlr" style="left:0;width:' + aw + 'px;top:' + ty + 'px;height:' + th + 'px"></div>';
      if (D.sun){ const r = X(D.sun.r), s2 = X(D.sun.s); if (s2 > r) h += '<div class="tlr tld" style="left:' + r + 'px;width:' + (s2 - r) + 'px;top:' + ty + 'px;height:' + th + 'px;border-radius:7px"></div>'; }
      hours.forEach(x => { h += hourLab(x, ty + th + 4); });
      // lanes grow upward from the line: lane 0 is nearest
      const bottoms = []; let y = ty - best.gap; best.laneH.forEach((hh, i) => { y -= hh; bottoms[i] = y; y -= best.gap; });
      best.placed.forEach(p => {
        const e = p.e, top = bottoms[p.lane], dur = (e.end - e.t) / 3600e3, dia = Math.round(Math.max(12, Math.min(26, 10 + dur * 5)));
        h += '<div class="tll" style="left:' + (e.mid - .5) + 'px;top:' + (top + p.h) + 'px;height:' + Math.max(2, ty + th / 2 - top - p.h) + 'px"></div>' +
          '<div class="tle' + (e.past ? " past" : "") + '" style="left:' + p.L + 'px;top:' + top + 'px;width:' + p.w + 'px;font-size:' + best.u + 'px;line-height:' + best.lh + 'px">' + esc(e.title) + '</div>' +
          '<div class="tlk' + (e.past ? " past" : "") + '" style="left:' + Math.max(0, Math.min(aw - dia, e.mid - dia / 2)) + 'px;top:' + (ty + th / 2 - dia / 2) + 'px;width:' + dia + 'px;height:' + dia + 'px' + colv(e.color) + '"></div>';
      });
      if (showNow){
        const dayNow = D.sun ? D.now >= D.sun.r && D.now <= D.sun.s : D.now >= D.d0 + 6 * 3600e3 && D.now <= D.d0 + 20 * 3600e3, sz = 20;
        h += '<div class="tls' + (dayNow ? "" : " moon") + '" style="left:' + Math.max(0, Math.min(aw - sz, X(D.now) - sz / 2)) + 'px;top:' + (ty + th / 2 - sz / 2) + 'px;width:' + sz + 'px;height:' + sz + 'px"></div>';
      }
    }
    if (!D.ev.length) h += '<div class="tlq" style="top:' + Math.max(0, (baseY - 24) / 2) + 'px">' + "Nothing scheduled" + (D.hasCal ? "" : ": connect a calendar in Setup") + '</div>';
    A.innerHTML = h;
  }
});
