/* Agenda: your next events as a list. Styles: List (the usual look), Day periods, Timetable (Editorial) and Timeline (Instrument). The three newer
   styles fill the box: every event that fits is shown, and "+N more" appears only when something had to be left out */
Tile("agenda", {
  api:1, uses:["events"],
  title:"Agenda", cat:"Calendar", cls:"m-today", every:300, size:[12, 12, 8, 6], feeds:["events"],
  desc:"Your next events as a list, with the day and time. Repeating events show once, marked \"every Tue\". Uses the calendars you set up in Setup.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "List", "Day periods", "Timetable", "Timeline"], default:"Follow theme", fam:{standard:"List", editorial:"Timetable", instrument:"Timeline"}, help:"List: the usual list. Day periods: today split into morning, afternoon and evening, each with an icon. Timetable: times in a column with rules. Timeline: a line with the events along it and a marker for now. All but List fill the box with as many events as fit."},
    cals:{type:"source", kind:"calendars", multi:true, label:"Calendars", default:[]},
    count:{type:"int", label:"How many events", default:5, min:1, max:12, help:"For the List style. The other styles show every event that fits."},
    repeats:{type:"bool", label:"Show repeating events once", default:true},
    focus:{type:"bool", label:"Emphasise today and tomorrow", default:false, help:"For Day periods, Timetable and Timeline. Today and tomorrow come first and stand out; events further ahead are quieter and limited to the next three."}
  },
  css:`.m-today .ag{position:absolute;left:var(--pad-x);right:var(--pad-x);top:calc(var(--pad-y) + 36px * var(--ts,1));bottom:var(--pad-y);overflow:hidden;min-height:0;font-size:var(--au,22px);line-height:1.24;display:grid;grid-template-columns:repeat(var(--ac,1),minmax(0,1fr));column-gap:var(--ag-cg,1.6em);align-items:start}
    html.notitles .m-today .ag{top:var(--pad-y)}
    .m-today .ag .ag-col{min-width:0;max-height:100%;overflow:hidden}
    .m-today .ag .ev{display:grid;grid-template-columns:var(--tw,5.6em) minmax(0,1fr);column-gap:.7em;padding:var(--ag-py,.28em) 0;align-items:baseline}
    .m-today .ag .ev.ad{grid-template-columns:minmax(0,1fr)}
    .m-today .ag.stacked .ev{grid-template-columns:minmax(0,1fr);row-gap:.08em}
    .m-today .ag .tm{color:var(--dim);font-size:max(15px,.88em);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
    .m-today .ag.stacked .tm{font-size:max(15px,.78em)}
    .m-today .ag .tt{display:flex;align-items:baseline;gap:.45em;min-width:0}
    .m-today .ag.stacked .tt{flex-direction:column;align-items:flex-start;gap:.18em}
    .m-today .ag .tt-txt{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .m-today .ag.stacked .tt-txt{width:100%}
    .m-today .ag .tt-txt .rep{display:inline-block;margin-left:.45em;vertical-align:baseline;white-space:nowrap}
    .m-today .ag.wrap .tt-txt{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:var(--ag-wl,2);overflow:hidden;word-break:break-word}
    .m-today .ag .rep{flex:0 0 auto;white-space:nowrap;font-size:max(15px,.72em);color:var(--dim);border:1px solid var(--line);border-radius:1em;padding:.05em .55em}
    .m-today .ag .gh{font-size:max(15px,.76em);letter-spacing:.13em;text-transform:uppercase;color:var(--dim);padding:calc(var(--ag-py,.28em) * 1.9) 0 calc(var(--ag-py,.28em) * .7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .m-today .ag .ag-col>.gh:first-child{padding-top:0}
    .m-today .ag .more{font-size:max(15px,.82em);color:var(--dim);padding:calc(var(--ag-py,.28em) * 1.1) 0 0}
    .m-today.as-per .ag .ev{border-left:.18em solid var(--ec,transparent);padding-left:.5em}
    .m-today.as-per .ag .gh{letter-spacing:.1em}
    .m-today.as-per .ag .gic{color:var(--accent);margin-right:.45em;letter-spacing:0;font-size:1.1em;line-height:1}
    .m-today .ag .gh.near{color:var(--fg)}
    .m-today .ag .ev.far .tt,.m-today .ag .ev.far .tm{color:var(--dim);font-weight:400}
    .m-today.as-tt .ag .gh{border-bottom:1px solid var(--line);padding:calc(var(--ag-py,.28em) * 2) 0 calc(var(--ag-py,.28em) * .85);margin-bottom:.08em}
    .m-today.as-tt .ag .ag-col>.gh:first-child{padding-top:0}
    .m-today.as-tt .ag .ev{border-bottom:1px solid var(--line);padding:calc(var(--ag-py,.28em) * 1.2) 0}
    .m-today.as-tt .ag .tm{color:var(--fg);font-size:max(15px,1em);font-weight:300}
    .m-today.as-tt .ag.stacked .tm{color:var(--dim);font-size:max(15px,.78em);font-weight:400}
    .m-today.as-tt .ag .ev .tt{font-weight:500}
    .m-today.as-tt .ag .ev[style] .tt{box-shadow:inset .16em 0 0 var(--ec);padding-left:.5em}
    .m-today.as-tt .ag.stacked .ev[style]{box-shadow:inset .16em 0 0 var(--ec);padding-left:.5em}
    .m-today.as-tt .ag.stacked .ev[style] .tt{box-shadow:none;padding-left:0}
    .m-today.as-tl .ag .ev,.m-today.as-tl .ag .gh{display:grid;grid-template-columns:var(--tw,5.6em) 1.5em minmax(0,1fr);column-gap:.35em;padding:0;align-items:stretch;font-size:1em;letter-spacing:0;text-transform:none}
    .m-today.as-tl .ag .ev>*,.m-today.as-tl .ag .gh>*{padding:var(--ag-py,.28em) 0}
    .m-today.as-tl .ag .tm{color:var(--fg);text-align:right}
    .m-today.as-tl .ag .gh .gl{font-size:max(15px,.76em);letter-spacing:.1em;text-transform:uppercase;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .m-today.as-tl .ag.stacked .ev,.m-today.as-tl .ag.stacked .gh{grid-template-columns:1.35em minmax(0,1fr);column-gap:.35em;row-gap:0}
    .m-today.as-tl .ag.stacked .ev .dt{grid-column:1;grid-row:1 / span 2}
    .m-today.as-tl .ag.stacked .ev .tm{grid-column:2;grid-row:1;text-align:left;color:var(--dim);font-size:max(15px,.76em);padding-bottom:0}
    .m-today.as-tl .ag.stacked .ev .tt{grid-column:2;grid-row:2;padding-top:.06em}
    .m-today.as-tl .ag.stacked .gh span:first-child{display:none}
    .m-today.as-tl .ag.stacked .ev.now .dt{grid-row:1}
    .m-today.as-tl .ag.stacked .ev.now .tm{grid-column:2;grid-row:1;color:var(--accent);font-weight:600;display:flex;align-items:center;gap:.45em;padding:var(--ag-py,.28em) 0}
    .m-today.as-tl .ag.stacked .ev.now .tm::after{content:"";flex:1 1 auto;height:2px;background:var(--accent);opacity:.85}
    .m-today.as-tl .ag.stacked .ev.now .tt{display:none}
    .m-today.as-tl .ag .dt{position:relative;display:block;padding:0}
    .m-today.as-tl .ag .dt::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--track)}
    .m-today.as-tl .ag .ev .dt::before{content:"";position:absolute;z-index:1;left:50%;top:calc(var(--ag-py,.28em) + .34em);width:.62em;height:.62em;margin-left:-.31em;border-radius:50%;box-sizing:border-box;border:2px solid var(--fg);background:var(--ec,var(--accent))}
    .m-today.as-tl .ag .now .dt::before{background:var(--accent);border-color:var(--accent);width:.88em;height:.88em;margin-left:-.44em;top:calc(var(--ag-py,.28em) + .2em)}
    .m-today.as-tl .ag .now .tm,.m-today.as-tl .ag .now .tt{color:var(--accent);font-weight:600}
    .m-today.as-tl .ag .now .tt{position:relative;overflow:visible}
    .m-today.as-tl .ag .now .tt::after{content:"";position:absolute;left:0;right:0;top:50%;height:2px;background:var(--accent);opacity:.85}
    .m-today.as-tl .ag .now .tt span{position:relative;z-index:1;background:transparent}`,
  cleanupAg(el){
    if (el._agRaf && typeof cancelAnimationFrame === "function"){ cancelAnimationFrame(el._agRaf); el._agRaf = 0; }
    if (el._agObs){ el._agObs.disconnect(); el._agObs = null; }
    el._agData = null; el._agKey = "";
  },
  render(el){
    if (["Day periods", "Timetable", "Timeline"].includes(this.styleName)) return this.styled(el);
    this.cleanupAg(el);
    for (const k of ["as-per", "as-tt", "as-tl"]) el.classList.toggle(k, false);      // List (the usual look) has none of these
    const s = this.s, esc = x => this.esc(x), tr = (x, v) => this.t(x, v);
    const list = this.events({cals:s.cals, once:s.repeats !== false}).slice(0, s.count || 5);
    const today = new Date().toDateString(), tmr = new Date(Date.now() + 86400e3).toDateString();
    const none = !this.sources("calendars").length;
    el.innerHTML = '<h3>' + esc(this.name) + '</h3>' + (list.length ? list.map(e => {
      const d = e.date, ds = d.toDateString();
      const p = ds === today ? "" : ds === tmr ? tr("Tmrw") + " " : d.toLocaleDateString([], d - Date.now() > 6 * 86400e3 ? {month:"short", day:"numeric"} : {weekday:"short"}) + " ";
      return '<div class="li"' + (list[0] === e ? " data-keep" : "") + (e.color ? ' style="--ec:' + esc(e.color) + '"' : "") + '><div class="t">' + p + (e.allDay ? tr("All day") : d.toLocaleTimeString([], {hour:"numeric", minute:"2-digit"})) + '</div><div class="s">' + esc(e.summary) +
        (e.rep ? '<span class="rep">' + esc(e.rep) + '</span>' : "") + '</div></div>';
    }).join("") : '<div class="empty">' + tr(none ? "Connect a calendar in Setup → Calendars" : "Nothing coming up") + '</div>');
  },
  // NOTE: this layout pass measures the real box and text (document, getComputedStyle, ResizeObserver, canvas). That is fine for a built-in tile but is not
  // something the api:1 sandbox offers; follow-up: a tile API text-measure helper for the api:1 migration (see docs/content-aware-layout.md).
  // the three newer styles: content-aware layout over the full filtered event list, packed into explicit columns
  styled(el){
    const s = this.s, esc = x => this.esc(x), tr = (x, v) => this.t(x, v), st = this.styleName, per = st === "Day periods", tl = st === "Timeline";
    el.classList.toggle("as-per", per); el.classList.toggle("as-tt", st === "Timetable"); el.classList.toggle("as-tl", tl);
    const all = this.events({cals:s.cals, once:s.repeats !== false}), none = !this.sources("calendars").length;
    if (!all.length){
      this.cleanupAg(el);
      el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="empty">' + tr(none ? "Connect a calendar in Setup → Calendars" : "Nothing coming up") + '</div>';
      return;
    }
    const now = Date.now(), today = new Date(now).toDateString(), tmr = new Date(now + 86400e3).toDateString();
    const tmOf = e => e.allDay ? tr("All day") : e.date.toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});
    const dayOf = d => { const ds = d.toDateString(); return ds === today ? tr("Today") : ds === tmr ? tr("Tomorrow") : d.toLocaleDateString([], d - now > 6 * 86400e3 ? {month:"short", day:"numeric"} : {weekday:"long"}); };
    const focus = !!s.focus, nearN = all.filter(e => { const ds = e.date.toDateString(); return ds === today || ds === tmr; }).length;
    const grand = all.length;      // every coming event, however many; only the first 60 are laid out (more than that never fits), the rest are counted in "+N more"
    const items = all.slice(0, focus ? Math.min(60, nearN + 3) : 60).map(e => {
      const d = e.date, ds = d.toDateString(), isT = ds === today, near = ds === today || ds === tmr;
      const gk = per && isT ? (e.allDay ? "all" : d.getHours() < 12 ? "am" : d.getHours() < 17 ? "pm" : "eve") : ds;
      const gl = per && isT ? (gk === "all" ? tr("All day") : gk === "am" ? tr("Morning") : gk === "pm" ? tr("Afternoon") : tr("Evening")) : dayOf(d);
      return {e, ms:d.getTime(), isT, near, ic:per && isT ? ({am:"🌅", pm:"☀️", eve:"🌙"})[gk] || "" : "", gk, gl, ad:per && isT && gk === "all", tm:tmOf(e), sum:e.summary || "", rep:e.rep || "", col:e.color || ""};
    });
    if (el._agRaf && typeof cancelAnimationFrame === "function"){ cancelAnimationFrame(el._agRaf); el._agRaf = 0; }
    el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="ag" data-keep></div>';
    el._agData = {items, grand, st, per, tl, now, focus, self:this};
    el._agKey = "";
    const run = () => {
      el._agRaf = 0;
      if (!el.isConnected){ this.cleanupAg(el); return; }
      if (el._agData) el._agData.self.layoutAg(el);
    };
    const sched = () => {
      if (!el.isConnected){ this.cleanupAg(el); return; }
      if (!el._agRaf && typeof requestAnimationFrame === "function") el._agRaf = requestAnimationFrame(run);
    };
    run(); sched();
    if (typeof ResizeObserver === "function"){
      if (el._agObs) el._agObs.disconnect();
      el._agObs = new ResizeObserver(sched);
      el._agObs.observe(el);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sched);
  },
  // measure text width in the tile's actual computed font without DOM reflow
  measureText(text, px, font, weight){
    const c = this._agCv || (this._agCv = document.createElement("canvas")), ctx = c.getContext && c.getContext("2d");
    if (!ctx) return String(text).length * px * .56;
    ctx.font = (weight || 400) + " " + px.toFixed(1) + "px " + (font || "sans-serif");
    return ctx.measureText(String(text)).width;
  },
  // evaluate a small set of layout candidates from measured box area + typography, then pack the winner into real DOM columns
  layoutAg(el){
    const D = el._agData, ag = el.querySelector && el.querySelector(".ag");
    if (!D || !ag) return;
    const h3 = el.querySelector(":scope > h3");
    if (ag.style.zoom) ag.style.zoom = "";
    if (h3){ if (h3.style.zoom) h3.style.zoom = ""; h3.classList.remove("cut"); }
    const aw = ag.clientWidth, ah = ag.clientHeight;
    if (aw < 40 || ah < 30) return;
    const cs = getComputedStyle(ag), elCs = getComputedStyle(el), rootCs = getComputedStyle(document.documentElement);
    const font = cs.fontFamily || "sans-serif", padY = parseFloat(elCs.paddingTop) || 16;
    const ts = Math.max(.75, Math.min(1.5, parseFloat(rootCs.getPropertyValue("--ts")) || 1));
    // respect the active density (Compact=10px, Normal=16px, Roomy=20px) without overriding it
    const dens = Math.max(.78, Math.min(1.22, padY / 16));
    const key = [aw, ah, font, padY.toFixed(1), ts.toFixed(2), D.st, D.items.length].join("|");
    if (el._agKey === key) return;
    el._agKey = key;

    const {items, st, per, tl, now} = D, total = items.length, grand = D.grand || total;
    const esc = x => this.esc(x), tr = (x, v) => this.t(x, v);
    const mw = (t, px, w) => this.measureText(t, px, font, w);
    const sample = items.slice(0, Math.min(total, 18));
    const hasLong = sample.some(it => it.sum.length > 18);

    // base comfortable font size from usable area and textScale; floor keeps all text >= 15px even when textScale < 1
    const baseAu = Math.max(17, Math.max(19, Math.min(26, aw / 22, ah / 11)) * ts);
    const sparseAu = Math.min(Math.max(24, 31 * ts), Math.max(baseAu, Math.min(aw / 17, ah / (Math.max(2, total) * 2.8))));
    const auList = total <= 5 && sparseAu > baseAu + 1.5 ? [baseAu, sparseAu] : [baseAu];
    const wrapList = hasLong ? (total <= 8 ? [4, 3, 2, 1] : [2, 1]) : [1];      // a longer line limit is tried first so a title is only cut when no layout can show it

    // simulate packing for a candidate to score readability, completeness, column balance and chronology
    const simulate = (cols, stacked, wrap, au) => {
      const colGap = au * (cols > 1 ? 1.55 : 0);
      const colW = (aw - (cols - 1) * colGap) / cols;
      const py = au * (.27 * dens);
      const padLeft = per ? au * .68 : (st === "Timetable" && stacked ? au * .5 : 0);
      const timeSample = sample.filter(it => !it.ad).map(it => it.tm);
      const maxTimePx = timeSample.length ? Math.max(...timeSample.map(t => mw(t, Math.max(15, au * (st === "Timetable" ? 1 : .88)), st === "Timetable" ? 300 : 400))) : 0;
      const twPx = Math.max(au * 3.4, maxTimePx + au * .45);
      const trackPx = stacked ? (tl ? au * 1.7 : 0) : (twPx + (tl ? au * 2.2 : au * .7));
      const titleW = Math.max(36, colW - padLeft - trackPx);
      const lh = au * 1.24, tmLh = Math.max(15, au * .78) * 1.22, ghH = Math.max(15, au * .76) * 1.25 + py * 2.6;
      const repLh = Math.max(15, au * .72) * 1.25 + au * .28;
      const moreH = Math.max(15, au * .82) * 1.25 + py * 1.2;
      const rowPad = py * (st === "Timetable" ? 2.4 : 2.0);
      const nowH = Math.max(15, au * .88) * 1.24 + rowPad;

      let idx = 0, lastGk = "", marked = !tl, usedCols = 0, truncCount = 0, visFracSum = 0, maxColFill = 0;
      for (let c = 0; c < cols && idx < total; c++){
        let y = 0, colGk = "", colEvents = 0;
        const lastCol = c === cols - 1;
        while (idx < total){
          const it = items[idx];
          let addH = 0, needNow = false;
          if (tl && !marked && it.ms > now){ addH += nowH; needNow = true; }
          if (it.gk !== lastGk){
            if (!(tl && it.isT && c === 0)) addH += colEvents === 0 ? ghH - py * 1.9 : ghH;
          } else if (colGk === "" && c > 0){
            addH += ghH - py * 1.9;
          }
          // in stacked narrow mode, repeat badges sit beneath the title so titles get the full column width
          const repPx = it.rep ? mw(it.rep, Math.max(15, au * .72), 400) + au * 1.6 : 0, repIn = stacked && wrap > 1 && !!it.rep, repW = !stacked ? repPx : 0;      // wrapping, stacked: the pill follows the title's last line
          const avail = Math.max(24, titleW - repW);
          const sumW = mw(it.sum, au, st === "Timetable" ? 500 : 400) + (repIn ? repPx : 0);
          const lines = wrap > 1 && sumW > avail ? Math.min(wrap, Math.ceil(sumW / (avail * .84))) : 1;
          const evH = (stacked && !it.ad ? tmLh + au * .08 : 0) + lines * lh + (stacked && it.rep && !repIn ? repLh : 0) + rowPad;
          addH += evH;
          const reserve = lastCol && idx + 1 < grand ? moreH : 0;
          if (y + addH + reserve > ah + 1 && (colEvents > 0 || c > 0)) break;
          y += addH;
          if (needNow) marked = true;
          lastGk = it.gk; colGk = it.gk; colEvents++; idx++;
          const cap = avail * (lines > 1 ? lines * .84 : 1);
          const vf = sumW > 0 ? Math.min(1, cap / sumW) : 1;
          visFracSum += vf;
          if (vf < .98) truncCount++;
        }
        if (colEvents > 0){ usedCols++; maxColFill = Math.max(maxColFill, y / ah); }
      }
      const shown = idx, fitsAll = shown === grand, avgVis = shown ? visFracSum / shown : 0;
      const emptyCols = cols - usedCols, truncRatio = shown ? truncCount / shown : 0;
      // readability first, then completeness, then clean column usage and chronological clarity
      let score = 0;
      score += avgVis * 140;
      score -= truncRatio * 400;
      score += (shown / grand) * 110;
      if (fitsAll) score += 45;
      if (fitsAll && truncCount === 0) score += 28;      // never upscale or stay side-by-side if it causes avoidable truncation
      score -= emptyCols * 260;      // never choose a multi-column layout that leaves an empty column
      if (cols === 1) score += fitsAll ? 22 : 4;
      if (cols === 3) score -= 12;
      if (!stacked) score += titleW >= Math.max(au * 9.2, colW * .54) ? 18 : -95;
      else score += titleW < au * 7 ? -20 : 8;
      if (wrap > 1 && hasLong && fitsAll) score += 14;
      if (au > baseAu + 1 && fitsAll && truncCount === 0 && maxColFill <= .92) score += 16;
      if (maxColFill > .97 && !fitsAll) score -= 4;
      return {cols, stacked, wrap, au, py, twPx, colGap, score, shown, fitsAll, usedCols};
    };

    const candidates = [];
    for (const au of auList){
      const maxCols = aw >= au * 56 ? 3 : aw >= au * 28 ? 2 : 1;
      for (let cols = 1; cols <= maxCols; cols++){
        const colW = (aw - (cols - 1) * au * 1.55) / cols;
        if (cols > 1 && colW < au * 12) continue;
        for (const stacked of [false, true]){
          if (stacked && colW > au * 22 && cols === 1) continue;      // wide single columns should stay side-by-side
          for (const wrap of wrapList){
            candidates.push(simulate(cols, stacked, wrap, au));
          }
        }
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0] || simulate(1, false, 1, baseAu);

    // apply winning candidate metrics to the container
    const applyMetrics = (cols, stacked, wrap, au, py, twPx, colGap) => {
      ag.classList.toggle("stacked", stacked);
      ag.classList.toggle("wrap", wrap > 1);
      ag.style.setProperty("--ag-wl", wrap > 1 ? String(wrap) : "2");
      ag.style.setProperty("--ac", cols);
      ag.style.setProperty("--au", au.toFixed(1) + "px");
      ag.style.setProperty("--ag-py", py.toFixed(1) + "px");
      ag.style.setProperty("--tw", (twPx / au).toFixed(2) + "em");
      ag.style.setProperty("--ag-cg", colGap.toFixed(1) + "px");
    };
    applyMetrics(best.cols, best.stacked, best.wrap, best.au, best.py, best.twPx, best.colGap);

    const mkHead = (text, cont, it) => {
      const d = document.createElement("div");
      d.className = (cont ? "gh cont" : "gh") + (D.focus && it ? (it.near ? " near" : " far") : "");
      const label = cont ? tr("{t} (cont.)", {t:text}) : text;
      d.innerHTML = tl ? '<span></span><i class="dt"></i><span class="gl">' + esc(label) + '</span>' : (it && it.ic ? '<span class="gic">' + it.ic + '</span>' : "") + esc(label);
      return d;
    };
    const mkNow = () => {
      const d = document.createElement("div");
      d.className = "ev now";
      d.innerHTML = '<span class="tm">' + esc(tr("Now")) + '</span><i class="dt"></i><span class="tt"><span></span></span>';
      return d;
    };
    const mkEv = it => {
      const d = document.createElement("div");
      d.className = (it.ad ? "ev ad" : "ev") + (D.focus && !it.near ? " far" : "");
      if (it.col) d.style.setProperty("--ec", it.col);
      const pill = it.rep ? '<span class="rep">' + esc(it.rep) + '</span>' : "", inl = best.stacked && best.wrap > 1;      // wrapping, stacked: the pill sits after the last line of the title
      d.innerHTML = (it.ad ? "" : '<span class="tm">' + esc(it.tm) + '</span>') + (tl ? '<i class="dt"></i>' : "") +
        '<span class="tt"><span class="tt-txt"><span class="ttx">' + esc(it.sum) + '</span>' + (inl ? pill : "") + '</span>' + (inl ? "" : pill) + '</span>';
      return d;
    };
    // if a wrapped title still exceeds its line limit, trim cleanly with "…" so scrollHeight never exceeds clientHeight (keeps dashboard cardFit from zooming the tile or hiding its header)
    const trimWrap = eEl => {
      if (best.wrap <= 1) return;
      const box = eEl.querySelector(".tt-txt"), t = eEl.querySelector(".ttx");
      if (!box || !t || box.scrollHeight <= box.clientHeight + 1) return;
      const full = t.textContent || "";
      let lo = 1, hi = full.length;
      while (lo < hi){
        const mid = (lo + hi + 1) >> 1;
        t.textContent = full.slice(0, mid).trimEnd() + "…";
        if (box.scrollHeight <= box.clientHeight + 1) lo = mid; else hi = mid - 1;
      }
      t.textContent = full.slice(0, lo).trimEnd() + "…";
    };
    const mkMore = n => {
      const d = document.createElement("div");
      d.className = "more";
      d.textContent = tr("+{n} more", {n});
      return d;
    };

    // pack real DOM columns from the complete filtered list, stopping as soon as space is exhausted
    ag.innerHTML = "";
    const colsEls = [];
    let idx = 0, lastGk = "", marked = !tl, shown = 0;

    // measure exact height of "+N more" in this box once
    const probeCol = document.createElement("div"); probeCol.className = "ag-col";
    const probeMore = mkMore(grand); probeCol.appendChild(probeMore); ag.appendChild(probeCol);
    const moreH = probeMore.offsetHeight || 22;
    probeCol.remove();

    for (let c = 0; c < best.cols && idx < total; c++){
      const col = document.createElement("div"); col.className = "ag-col";
      ag.appendChild(col); colsEls.push(col);
      let colGk = "", colEvents = 0;
      const lastCol = c === best.cols - 1;
      while (idx < total){
        const it = items[idx], added = [];
        let markHere = false;
        if (tl && !marked && it.ms > now){ const nEl = mkNow(); col.appendChild(nEl); added.push(nEl); markHere = true; }
        if (it.gk !== lastGk){
          if (!(tl && it.isT && c === 0)){ const hEl = mkHead(it.gl, false, it); col.appendChild(hEl); added.push(hEl); }
        } else if (colGk === "" && c > 0){
          const hEl = mkHead(it.gl, true, it); col.appendChild(hEl); added.push(hEl);
        }
        const eEl = mkEv(it); col.appendChild(eEl); added.push(eEl);
        trimWrap(eEl);
        const needMore = lastCol && idx + 1 < grand;
        const fits = col.scrollHeight + (needMore ? moreH : 0) <= ah + 1;
        if (!fits && (colEvents > 0 || c > 0)){
          for (const n of added) n.remove();
          break;
        }
        if (markHere) marked = true;
        lastGk = it.gk; colGk = it.gk; colEvents++; shown++; idx++;
        if (!fits) break;      // first event alone filled a tiny box: stop adding more
      }
    }
    if (tl && !marked && colsEls.length){
      const last = colsEls[colsEls.length - 1], nEl = mkNow();
      last.appendChild(nEl);
      if (last.scrollHeight + (shown < grand ? moreH : 0) > ah + 1) nEl.remove();
    }
    // collapse unused columns if fewer than planned were needed
    const used = colsEls.filter(c => c.children.length > 0);
    for (const c of colsEls) if (!c.children.length) c.remove();
    if (used.length && used.length < best.cols) ag.style.setProperty("--ac", used.length);

    const hidden = grand - shown;
    if (hidden > 0 && used.length){
      const last = used[used.length - 1];
      last.appendChild(mkMore(hidden));
      // in an extreme tiny box where 1 event + "+N more" barely exceeds ah, tighten vertical padding & clamp to 1 line rather than deleting "+N more"
      if (last.scrollHeight > ah + 1){
        ag.classList.remove("wrap");
        ag.style.setProperty("--ag-py", Math.max(1, best.py * .45).toFixed(1) + "px");
      }
      if (last.scrollHeight > ah + 1 && shown > 1){
        const evs = [...last.querySelectorAll(".ev:not(.now)")];
        if (evs.length > 1){
          evs[evs.length - 1].remove(); shown--;
          const m = last.querySelector(".more"); if (m) m.textContent = tr("+{n} more", {n:grand - shown});
        }
      }
    }
  }
});
