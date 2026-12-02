/* Date: today's date, big and clear. Styles: Stacked (the usual look), Edition (Editorial) and Year ring (Instrument).
   All three size themselves to the box; the lowest-priority lines (day of the year, the year, the long names) go before any text is cut or made small. */
Tile("date", {
  title:"Date", cat:"Time", card:false, noFit:true, every:60, size:[10, 8, 8, 4],
  desc:"Today's date, big and easy to read: the weekday, the day number and the month. Edition reads like a newspaper masthead; Year ring shows how far through the year we are.",
  settings:{
    style:{look:true, type:"choice", label:"Style", choices:["Follow theme", "Stacked", "Edition", "Year ring"], default:"Follow theme", fam:{standard:"Stacked", editorial:"Edition", instrument:"Year ring"}, preview:true, help:"Stacked: the weekday, a big day number and the month. Edition: a masthead, with the number in a serif beside the weekday. Year ring: a ring that fills through the year. All three fill the box and follow the theme by default."},
    font:{look:true, type:"choice", label:"Font", choices:["Style default", "System", "Outfit", "Bebas Neue", "DM Serif Display", "Fraunces", "JetBrains Mono", "Nunito", "Space Grotesk"], default:"Style default"},
    size:{look:true, type:"int", label:"Text size (%)", min:60, max:160, default:100},
    weekday:{part:"weekday", type:"bool", label:"Show the weekday", default:true},
    year:{part:"year", type:"bool", label:"Show the year", default:true},
    progress:{part:"progress", type:"bool", label:"Show the day of the year (\"Day 335 of 365\")", default:true}
  },
  css:`.m-date{width:100%;height:100%;box-sizing:border-box;padding:8px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--T,100px) * .05);text-align:center;min-width:0;min-height:0;overflow:hidden;font-family:Outfit,system-ui,sans-serif}
    html.dfont .m-date:not(.ownfont) .dd-n{font-family:var(--font-display)}
    .m-date .dd-n{font-size:var(--T,100px);font-weight:200;line-height:1;letter-spacing:-.02em;color:var(--big,var(--fg));white-space:nowrap;font-variant-numeric:tabular-nums;flex:0 0 auto}
    .m-date .dd-l{font-size:clamp(15px,calc(var(--T,100px) * .11),28px);line-height:1.2;color:var(--fg2);white-space:nowrap;letter-spacing:.1em;text-transform:uppercase;font-weight:500}
    .m-date .dd-p{font-size:clamp(15px,calc(var(--T,100px) * .085),22px);line-height:1.2;color:var(--dim);white-space:nowrap}
    .m-date.ds-stacked.dd-row{flex-direction:row;justify-content:center;gap:calc(var(--T,100px) * .22)}
    .m-date.ds-stacked.dd-row .dd-tx{display:flex;flex-direction:column;align-items:flex-start;gap:calc(var(--T,100px) * .06);min-width:0}
    .m-date.ds-stacked:not(.dd-row) .dd-tx{display:contents}
    .m-date.ds-edition{font-family:Fraunces,Georgia,serif;align-items:stretch;justify-content:space-between;gap:calc(var(--T,100px) * .06)}
    .m-date.ds-edition .rl{flex:0 0 auto;border-top:3px double var(--fg2);opacity:.75}
    .m-date.ds-edition .dd-n{font-weight:300;letter-spacing:-.03em;line-height:1.05;text-align:center;align-self:center}
    .m-date.ds-edition .dd-mid{flex:1 1 auto;display:flex;align-items:center;justify-content:center;min-height:0}
    .m-date.ds-edition .dd-l{font-weight:600;font-size:clamp(15px,calc(var(--T,100px) * .09),24px);letter-spacing:.16em;text-align:center}
    .m-date.ds-edition .dd-w{font-size:clamp(17px,calc(var(--T,100px) * .16),44px);font-style:italic;font-weight:400;line-height:1.1;color:var(--fg);text-align:center;white-space:nowrap}
    .m-date.ds-edition .dd-p{text-align:center;font-style:italic}
    .m-date.ds-edition.dd-row{flex-direction:row;align-items:stretch;justify-content:center;gap:calc(var(--T,100px) * .18)}
    .m-date.ds-edition.dd-row .dd-mid{flex:0 0 auto}
    .m-date.ds-edition.dd-row .dd-tx{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:calc(var(--T,100px) * .06);border-left:1px solid var(--fg3);padding-left:calc(var(--T,100px) * .18);min-width:0}
    .m-date.ds-edition.dd-row .dd-l,.m-date.ds-edition.dd-row .dd-w,.m-date.ds-edition.dd-row .dd-p{text-align:left}
    .m-date.ds-edition.dd-row .dd-l{letter-spacing:.12em}
    .m-date.ds-year-ring{flex-direction:column;gap:calc(var(--T,100px) * .06)}
    .m-date.ds-year-ring.dd-row{flex-direction:row;gap:calc(var(--T,100px) * .14)}
    .m-date .dd-rg{position:relative;flex:0 0 auto;width:var(--T,100px);height:var(--T,100px)}
    .m-date .dd-rg svg{position:absolute;inset:0;width:100%;height:100%}
    .m-date .dd-mid2{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--T,100px) * .01)}
    .m-date.ds-year-ring .dd-n{font-size:calc(var(--T,100px) * .5);line-height:1}
    .m-date.ds-year-ring.dd-lab .dd-n{font-size:calc(var(--T,100px) * .42)}
    .m-date.ds-year-ring .dd-ml{font-size:15px;line-height:1.1;color:var(--fg2);letter-spacing:.12em;text-transform:uppercase;font-weight:500;display:none}
    .m-date.ds-year-ring.dd-lab .dd-ml{display:block}
    .m-date.ds-year-ring .dd-tx{display:flex;flex-direction:column;align-items:center;gap:calc(var(--T,100px) * .02);min-width:0}
    .m-date.ds-year-ring.dd-row .dd-tx{align-items:flex-start;text-align:left}
    .m-date.ds-year-ring .dd-l{font-size:clamp(15px,calc(var(--T,100px) * .07),22px)}
    .m-date.ds-year-ring .dd-p{font-size:clamp(15px,calc(var(--T,100px) * .06),20px)}`,

  // today's date in pieces
  info(d){
    const yr = d.getFullYear(), t0 = startOfDay(d), doy = Math.round((t0 - new Date(yr, 0, 1)) / 86400e3) + 1, tot = Math.round((new Date(yr + 1, 0, 1) - new Date(yr, 0, 1)) / 86400e3);
    const f = o => d.toLocaleDateString([], o);
    return {wd:f({weekday:"long"}), wds:f({weekday:"short"}), mo:f({month:"long"}), mos:f({month:"short"}), day:d.getDate(), yr, doy, tot, frac:doy / tot};
  },
  // the parts of the date, for the tile designer: what each would show today
  parts(){
    const x = this.info(new Date());
    return [
      {id:"weekday", label:"Weekday", html:esc(x.wd)},
      {id:"day", label:"Day number", html:String(x.day), big:true},
      {id:"month", label:"Month", html:esc(x.mo)},
      {id:"year", label:"Year", html:String(x.yr)},
      {id:"progress", label:"Day of the year", html:esc(tr("Day {n} of {total}", {n:x.doy, total:x.tot}))}];
  },
  // true when something drawn in `root` sticks out of it
  over(root){
    const R = root.getBoundingClientRect();
    if (root.scrollHeight > root.clientHeight + 1 || root.scrollWidth > root.clientWidth + 1) return true;
    const mid = root.querySelector(".dd-mid"), n = root.querySelector(".dd-n");
    if (mid && n){ const a = mid.getBoundingClientRect(), b = n.getBoundingClientRect(); if (b.top < a.top - 1 || b.bottom > a.bottom + 1 || b.left < a.left - 1 || b.right > a.right + 1) return true; }
    return [...root.querySelectorAll(".dd-n, .dd-l, .dd-w, .dd-p, .dd-rg, .dd-tx, .dd-ml")].some(e => {
      if (getComputedStyle(e).display === "none") return false;
      const r = e.getBoundingClientRect();
      return r.width > 0 && (r.top < R.top - 1 || r.bottom > R.bottom + 1 || r.left < R.left - 1 || r.right > R.right + 1);
    });
  },
  // The lines a style can show, from most to least wanted. A level is a list of choices; the first level whose number can stay close to the biggest any level
  // allows is used, so a little extra text never shrinks the number much and a lot of it is dropped instead of squeezing the number.
  levels(st, s){
    const wd = s.weekday !== false, yr = s.year !== false, pr = s.progress !== false, L = [];
    const add = (w, y, p, short) => { const k = [w, y, p, short].join(); if (!L.some(l => l.k === k)) L.push({k, wd:w, yr:y, pr:p, short}); };
    add(wd, yr, pr, false); add(wd, yr, false, false); add(wd, false, false, false); add(wd, false, false, true); add(false, false, false, true);
    return L;
  },
  markup(st, x, lv, mode){
    const P = (id, h) => '<span data-part="' + id + '">' + h + '</span>';
    const wdTxt = esc(lv.short ? x.wds : x.wd), moTxt = esc(lv.short ? x.mos : x.mo);
    const mo = P("month", moTxt) + (lv.yr ? " " + P("year", x.yr) : "");
    const prog = lv.pr ? '<div class="dd-p" data-part="progress">' + esc(tr("Day {n} of {total}", {n:x.doy, total:x.tot})) + '</div>' : "";
    const num = '<div class="dd-n" data-part="day" data-keep>' + x.day + '</div>';
    const cls = "m-date ds-" + st + (mode === "row" ? " dd-row" : "");
    if (st === "edition"){
      const wdh = lv.wd ? '<div class="dd-w" data-part="weekday">' + wdTxt + '</div>' : "";
      if (mode === "row") return '<div class="' + cls + '"><div class="dd-mid">' + num + '</div><div class="dd-tx"><div class="dd-l">' + mo + '</div>' + wdh + prog + '</div></div>';
      return '<div class="' + cls + '"><div class="rl"></div><div class="dd-l">' + mo + '</div><div class="dd-mid">' + num + '</div><div class="rl"></div>' + wdh + prog + '</div>';
    }
    if (st === "year-ring"){
      const ring = this.draw.ring(x.frac, {color:"var(--accent)", width:7});
      const tx = (lv.wd ? '<div class="dd-l" data-part="weekday">' + wdTxt + '</div>' : "") + '<div class="dd-l">' + mo + '</div>' + prog;
      return '<div class="' + cls + '"><div class="dd-rg" role="img" aria-label="' + esc(tr("Day {n} of {total}", {n:x.doy, total:x.tot})) + '">' + ring + '<div class="dd-mid2"><div class="dd-ml">' + esc(x.wds) + '</div>' + num + '<div class="dd-ml">' + esc(x.mos) + '</div></div></div>' +
        (lv.txt === false ? "" : '<div class="dd-tx">' + tx + '</div>') + '</div>';
    }
    const wdh = lv.wd ? '<div class="dd-l" data-part="weekday">' + wdTxt + '</div>' : "";
    return '<div class="' + cls + '">' + (mode === "row" ? num + '<div class="dd-tx">' + wdh + '<div class="dd-l">' + mo + '</div>' + prog + '</div>' :
      wdh + num + '<div class="dd-l">' + mo + '</div>' + prog) + '</div>';
  },
  render(el){
    if (designed(this)) return designRender(el, this);
    const d = new Date(), s = this.s, st = slug(styleOf(this)), x = this.info(d);
    const W = el.clientWidth || 520, H = el.clientHeight || 260;
    const key = [st, s.font, s.size, s.weekday, s.year, s.progress, x.day, x.mo, x.yr, W, H, FITGEN].join("|");
    if (el._dk === key && el.querySelector(".m-date")) return;
    if (document.fonts && document.fonts.addEventListener && !el._dfl){      // a font arriving changes the text's width: draw again when it is here
      el._dfl = true; document.fonts.addEventListener("loadingdone", () => { const r = el.querySelector(".m-date"); if (r && this.over(r)){ el._dk = null; render(this.id); } });      // only when something now sticks out, so this cannot loop
    }
    // the box's shape picks the arrangement before anything is fitted
    const row = st === "edition" ? W >= H * 1.5 : st === "year-ring" ? W >= H * 1.5 : W >= H * 1.7;
    const mode = row ? "row" : "col";
    const fontName = !s.font || s.font === "Style default" ? ({stacked:"Outfit", edition:"Fraunces", "year-ring":"Outfit"})[st] : s.font;
    const own = !!s.font && s.font !== "Style default";
    const lvls = this.levels(st, s);
    if (st === "year-ring") lvls.push({k:"ring", wd:false, yr:false, pr:false, short:true, txt:false});      // the ring alone, in a small box
    const hiOf = () => st === "year-ring" ? Math.min(W - 12, H - 4, 520) : Math.min(row ? W : W * 1.05, H * 1.5, 520);
    const fit = lv => {
      el.innerHTML = this.markup(st, x, lv, mode);
      const root = el.firstChild;
      root.style.fontFamily = FONTS[fontName] || "";
      root.classList.toggle("ownfont", own);
      root.style.width = W + "px"; root.style.height = H + "px";
      const set = T => { root.style.setProperty("--T", T.toFixed(1) + "px"); root.classList.toggle("dd-lab", st === "year-ring" && T >= 150); };
      let lo = 20, up = hiOf();
      set(lo); if (this.over(root)) return {lv, T:0};
      for (let i = 0; i < 11; i++){ const m = (lo + up) / 2; set(m); if (this.over(root)) up = m; else lo = m; }
      return {lv, T:lo};
    };
    const tries = lvls.map(fit);
    const top = Math.max(...tries.map(t => t.T));
    let pick = tries.find(t => t.T >= top * .82 && t.T > 0) || tries.find(t => t.T > 0) || tries[tries.length - 1];
    const k = Math.min(1, Math.max(.6, (+s.size || 100) / 100));
    fit(pick.lv);
    const root = el.firstChild;
    const set = T => { root.style.setProperty("--T", T.toFixed(1) + "px"); root.classList.toggle("dd-lab", st === "year-ring" && T >= 150); };
    set(Math.max(20, pick.T * k * .96));      // a little slack, so a font that is a pixel taller on another machine still fits
    el._dk = key;
    clearTimeout(el._dre);      // an emoji or font that arrives just after the first draw: look again shortly, and draw again only if something sticks out
    el._dre = setTimeout(() => { const r = el.querySelector(".m-date"); if (r && this.over(r)){ el._dk = null; render(this.id); } }, 150);
  }
});
