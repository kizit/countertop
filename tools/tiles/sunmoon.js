/* Sun & moon: sunrise, sunset, daylight and the moon phase. Styles: Classic (the usual look) and Solar arc (Instrument) */
Tile("sunmoon", {
  title:"Sun & moon", cat:"Weather", every:300, size:[12, 8, 8, 5], feeds:["wx"],
  desc:"Sunrise and sunset with an arc showing where the sun is now, how much daylight you get (and whether days are getting longer), and tonight's moon.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Classic", "Solar arc"], default:"Follow theme", fam:{standard:"Classic", instrument:"Solar arc"}, help:"Classic: the usual arc with sunrise, sunset and moon. Solar arc: an open arc with the sun's place and the daylight left."}
  },
  css:`.m-sun .arc{position:relative;height:96px;margin:6px 0 4px}
    .m-sun .arc svg{width:100%;height:100%;overflow:visible}
    html.light .m-sun .sa{stroke:rgba(0,0,0,.55)} html.light .m-sun .sh{stroke:rgba(0,0,0,.3)} html.light .m-sun .sd{stroke:#9a5b00;stroke-width:2}
    .m-sun .rs{display:flex;justify-content:space-between;font-size:26px}
    .m-sun .rs small{display:block;font-size:16px;color:var(--dim)}
    .m-sun .ft{margin-top:8px;font-size:20px;color:var(--dim)}
    .m-sun.ss-arc .sa-w{position:absolute;left:var(--pad-x);right:var(--pad-x);top:calc(var(--pad-y) + 1.9em);bottom:var(--pad-y);display:flex;flex-direction:column;justify-content:space-between;align-items:center;gap:calc(var(--su,32px) * .16);min-height:0;min-width:0}
    html.notitles .m-sun.ss-arc .sa-w{top:var(--pad-y)}
    .m-sun.ss-arc .sa-g{position:relative;flex:1 1 0;width:100%;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
    .m-sun.ss-arc .sa-svg{width:100%;height:100%;max-height:100%;display:flex;align-items:center;justify-content:center;min-height:0}
    .m-sun.ss-arc .sa-svg svg{width:100%;height:100%;max-width:100%;max-height:100%}
    .m-sun.ss-arc .sa-mid{position:absolute;left:12%;right:12%;bottom:2%;text-align:center;pointer-events:none}
    .m-sun.ss-arc .sa-val{font-size:calc(var(--su,32px) * 1.15);font-weight:200;line-height:1;white-space:nowrap;color:var(--fg)}
    .m-sun.ss-arc .sa-lbl{font-size:max(15px,calc(var(--su,32px) * .38));color:var(--dim);margin-top:3px;white-space:nowrap}
    .m-sun.ss-arc .sa-ends{display:flex;justify-content:space-between;width:100%;gap:12px;flex:0 0 auto;min-width:0}
    .m-sun.ss-arc .sa-end{min-width:0} .m-sun.ss-arc .sa-r{text-align:right}
    .m-sun.ss-arc .sa-tm{font-size:max(18px,calc(var(--su,32px) * .56));font-weight:400;white-space:nowrap;display:block;line-height:1.1}
    .m-sun.ss-arc .sa-end small{display:block;font-size:max(15px,calc(var(--su,32px) * .34));color:var(--dim);line-height:1.15}
    .m-sun.ss-arc .sa-ft{font-size:max(15px,calc(var(--su,32px) * .36));color:var(--dim);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;flex:0 0 auto}
    .m-sun.ss-arc .sa-w.short .sa-ft{display:none}
    .m-sun.ss-arc .sa-w.row{flex-direction:row;align-items:center;justify-content:space-between;gap:calc(var(--su,32px) * .5)}
    .m-sun.ss-arc .sa-w.row .sa-g{flex:1 1 0;height:100%;min-width:0;flex-direction:row;align-items:center;justify-content:flex-start;gap:calc(var(--su,32px) * .45)}
    .m-sun.ss-arc .sa-w.row .sa-svg{height:100%;width:auto;aspect-ratio:108 / 62;max-width:46%;min-width:0;flex:0 1 auto}
    .m-sun.ss-arc .sa-w.row .sa-mid{position:static;text-align:left;min-width:0;flex:0 1 auto}
    .m-sun.ss-arc .sa-w.row .sa-ends{width:auto;flex:0 0 auto;gap:calc(var(--su,32px) * .6)}
    .m-sun.ss-arc .sa-w.row .sa-ft{display:none}
    .m-sun.ss-arc.ad-tall .sa-w:not(.row){justify-content:center;gap:calc(var(--su,28px) * .9)}
    .m-sun.ss-arc.ad-tall .sa-w:not(.row) .sa-g{flex:0 1 auto;width:100%;gap:calc(var(--su,28px) * .25)}
    .m-sun.ss-arc.ad-tall .sa-w:not(.row) .sa-svg{width:100%;height:auto;aspect-ratio:108 / 62;max-height:none}
    .m-sun.ss-arc.ad-tall .sa-w:not(.row) .sa-mid{position:static;text-align:center}
    .m-sun.ss-arc.ad-tall .sa-w:not(.row) .sa-ends{flex-direction:column;align-items:center;text-align:center;gap:calc(var(--su,28px) * .35)}
    .m-sun.ss-arc.ad-tall .sa-w:not(.row) .sa-r{text-align:center}
    .m-sun.ss-arc.ad-tall .sa-w:not(.row) .sa-ft{white-space:normal;line-height:1.3}
    .m-sun.ss-arc .sa-w.nar .sa-ft{display:none}`,
  cls:"m-sun",
  render(el){
    const j = STATE.wx, arc = slug(styleOf(this)) === "solar-arc";
    el.classList.toggle("ss-arc", arc);
    if (arc){
      if (!j || !j.daily){ el.classList.remove("ss-night"); el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="empty">' + tr(STATE.noLoc ? "Set your location in Setup" : "Loading…") + '</div>'; return; }
      const D = j.daily, now = new Date(), mo = moon(now);
      const r0 = D.sunrise && D.sunrise[0] ? new Date(D.sunrise[0]) : null;
      const s0 = D.sunset && D.sunset[0] ? new Date(D.sunset[0]) : null;
      const polar = !r0 || !s0 || isNaN(r0) || isNaN(s0) || s0 <= r0;
      const dur = mins => { const m = Math.max(0, Math.round(mins)), h = Math.floor(m / 60), mm = m % 60; return h ? (mm ? tr("{h}h {min}m", {h, min:mm}) : tr("{h}h", {h})) : tr("{min}m", {min:mm}); };
      let f, up, val, lbl, riseTxt = "", setTxt = "", ftTxt = "";
      if (polar){
        up = !!(j.current && j.current.is_day === 1) || !!(D.daylight_duration && D.daylight_duration[0] > 43200);
        f = up ? 1 : 0; val = tr("{h}h", {h:up ? 24 : 0}); lbl = tr(up ? "Polar day" : "Polar night"); ftTxt = mo[0] + " " + mo[1];
      } else {
        const len = (s0 - r0) / 60e3, len2 = D.sunrise[1] && D.sunset[1] ? (new Date(D.sunset[1]) - new Date(D.sunrise[1])) / 60e3 : len;
        const dm = Math.round(len2 - len);
        up = now > r0 && now < s0;
        if (up){
          f = Math.max(0, Math.min(1, (now - r0) / (s0 - r0)));
          val = dur((s0 - now) / 60e3); lbl = tr("daylight left");
        } else {
          const nextR = now < r0 ? r0 : (D.sunrise[1] ? new Date(D.sunrise[1]) : new Date(r0.getTime() + 86400e3));
          const prevS = now < r0 ? new Date(s0.getTime() - 86400e3) : s0;
          f = Math.max(0, Math.min(1, (now - prevS) / Math.max(60e3, nextR - prevS)));
          val = dur((nextR - now) / 60e3); lbl = tr("until sunrise");
        }
        riseTxt = fmtTime(r0); setTxt = fmtTime(s0);
        ftTxt = tr("{h} h {min} min of daylight", {h:Math.floor(len / 60), min:Math.round(len % 60)}) + (dm ? " · " + tr("{change} min tomorrow", {change:(dm > 0 ? "+" : "−") + Math.abs(dm)}) : "") + " · " + mo[0] + " " + mo[1];
      }
      el.classList.toggle("ss-night", !up);
      const w = 7, rad = (180 + 180 * f) * Math.PI / 180, r = 50 - w / 2 - 1;
      const cx = 50 + r * Math.cos(rad), cy = 50 + r * Math.sin(rad);
      const mk = up
        ? '<circle class="sa-mk" cx="' + cx.toFixed(2) + '" cy="' + cy.toFixed(2) + '" r="5.5" fill="var(--accent)" stroke="var(--card,var(--bg,#111))" stroke-width="2"/>'
        : '<path class="sa-mk" d="M' + (cx + 2.2).toFixed(2) + ' ' + (cy - 4.8).toFixed(2) + 'A5.4 5.4 0 1 0 ' + (cx + 2.2).toFixed(2) + ' ' + (cy + 4.8).toFixed(2) + 'A4.1 4.1 0 1 1 ' + (cx + 2.2).toFixed(2) + ' ' + (cy - 4.8).toFixed(2) + 'Z" fill="var(--fg)"/>';
      const svg = this.draw.arc(f, {sweep:180, width:w, color:up ? "var(--accent)" : "var(--dim)"}).replace('viewBox="0 0 100 100"', 'viewBox="-4 -4 108 62"').replace("</svg>", mk + "</svg>");
      const W = el.clientWidth || 460, H = el.clientHeight || 260, row = W >= H * 2.1, nar = W < 180, tall = H >= W * 1.6, short = !(row ? false : tall ? H >= 440 : (W >= 420 && H >= 290));
      const ih = Math.max(40, H - 56 - 44), iw = Math.max(80, W - 48);
      const su = Math.max(12, Math.min(row ? ih / 2.6 : ih / 4.6, iw / (row ? 18 : 7.5), 72));
      el.style.setProperty("--su", su.toFixed(1) + "px");
      const ends = riseTxt ? '<div class="sa-ends"><div class="sa-end"><span class="sa-tm">' + esc(riseTxt) + '</span><small>' + tr("Sunrise") + '</small></div><div class="sa-end sa-r"><span class="sa-tm">' + esc(setTxt) + '</span><small>' + tr("Sunset") + '</small></div></div>' : "";
      el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="sa-w' + (row ? " row" : "") + (nar ? " nar" : "") + (short ? " short" : "") + '">' +
        '<div class="sa-g"><div class="sa-svg">' + svg + '</div><div class="sa-mid" data-keep><div class="sa-val">' + esc(val) + '</div><div class="sa-lbl">' + esc(lbl) + '</div></div></div>' +
        ends + (ftTxt ? '<div class="sa-ft">' + ftTxt + '</div>' : "") + '</div>';
      return;
    }
    el.classList.remove("ss-night");
    if (!j || !j.daily.sunrise){ el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="empty">' + tr(STATE.noLoc ? "Set your location in Setup" : "Loading…") + '</div>'; return; }
    const D = j.daily, rise = new Date(D.sunrise[0]), set = new Date(D.sunset[0]), now = new Date();
    const len = (set - rise) / 60e3, len2 = D.sunrise[1] ? (new Date(D.sunset[1]) - new Date(D.sunrise[1])) / 60e3 : len;
    const f = Math.max(0, Math.min(1, (now - rise) / (set - rise))), up = now > rise && now < set;
    const x = 10 + f * 280, y = 90 - Math.sin(f * Math.PI) * 80, mo = moon(now), dm = Math.round(len2 - len);
    el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="arc"><svg viewBox="0 0 300 96" preserveAspectRatio="none"><path d="M10 90 Q150 -70 290 90" fill="none" class="sa" stroke="rgba(255,255,255,.25)" stroke-width="2" stroke-dasharray="4 5"/>' +
      '<line class="sh" x1="0" y1="90" x2="300" y2="90" stroke="rgba(255,255,255,.15)"/>' + (up ? '<circle class="sd" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="9" fill="#ffd166"/>' : "") + '</svg></div>' +
      '<div class="rs" data-keep><div><i data-fx="">🌅</i> ' + fmtTime(rise) + '<small>' + tr("Sunrise") + '</small></div><div style="text-align:right"><i data-fx="">🌇</i> ' + fmtTime(set) + '<small>' + tr("Sunset") + '</small></div></div>' +
      '<div class="ft">' + tr("{h} h {min} min of daylight", {h:Math.floor(len / 60), min:Math.round(len % 60)}) + (dm ? " · " + tr("{change} min tomorrow", {change:(dm > 0 ? "+" : "−") + Math.abs(dm)}) : "") + ' · ' + mo[0] + ' ' + mo[1] + '</div>';
  }
});
