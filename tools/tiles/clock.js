/* Clock: the time and date, in one of several styles. Edition (Editorial) and Dot matrix (Instrument) size themselves to the box */
Tile("clock", {
  title:"Clock", cat:"Time", card:false, every:1, size:[18, 6, 10, 4], feeds:["events"],
  desc:"The time and date. Pick a style, then change its font, size and color. Can add a greeting and countdowns to holidays.",
  settings:{
    style:{look:true, type:"choice", label:"Style", choices:["Follow theme", "Classic", "Bold", "Serif", "Digital", "Rounded", "Stacked", "Minimal", "Edition", "Dot matrix"], default:"Follow theme", fam:{standard:"Classic", editorial:"Edition", instrument:"Dot matrix"}, preview:true, help:"Edition: a newspaper masthead (the date between rules, the time in a serif). Dot matrix: the time in an LED dot grid. Both fill the box and follow the theme by default."},
    font:{look:true, type:"choice", label:"Font", choices:["Style default", "System", "Outfit", "Bebas Neue", "DM Serif Display", "Fraunces", "JetBrains Mono", "Nunito", "Space Grotesk"], default:"Style default"},
    size:{look:true, type:"int", label:"Text size (%)", min:60, max:160, default:100},
    align:{look:true, type:"choice", label:"Align", choices:["Left", "Center", "Right"], default:"Left"},
    color:{look:true, theme:true, type:"color", label:"Time color", default:"#ffffff"},
    ampm:{type:"bool", label:"Show AM/PM", default:true},
    seconds:{type:"bool", label:"Show seconds", default:false},
    date:{part:"date", type:"bool", label:"Show the date", default:true},
    greeting:{part:"greet", type:"bool", label:"Greeting (\"Lunch time? 🥪\")", default:true},
    holiday:{part:"holiday", type:"bool", label:"Holiday and season symbol", default:true, help:"The small symbol beside the date for the season or a holiday. Off: none."},
    countdowns:{part:"count", type:"bool", label:"Countdown to the next holidays", default:true},
    extra:{type:"list", share:false, label:"Your own countdowns", help:"One per line: Label, YYYY-MM-DD", default:[]}
  },

  css:`.dz .ap{font-size:.4em;margin-left:.15em;opacity:.85}
    .mini .m-clock.cs-classic .t{font-size:100px}      /* a narrow box that needs less than the smallest zoom: a smaller time, so wide times like 10:56 PM still fit */
    .mini .m-clock.cs-serif .t{font-size:112px}
    .m-clock.cs-serif .t .ap{padding-right:.14em}      /* the italic M leans past its own width: room for it, so the edge of the box doesn't cut it */
    .mini .m-clock.cs-bold .t{font-size:150px}
    .dz .ss{font-size:.45em;opacity:.75}
    .m-clock.cs-edition,.m-clock.cs-dots{zoom:1;height:100%;width:100%;overflow:hidden}
    .ed{height:100%;box-sizing:border-box;padding:0 6px;display:flex;flex-direction:column;justify-content:space-between;gap:calc(var(--S,16px) * .5);min-height:0;min-width:0}
    .ed .rl{flex:0 0 auto;border-top:3px double var(--fg2);opacity:.75}
    .ed .t{font-size:var(--T,100px);font-weight:300;letter-spacing:-.01em;line-height:.95;flex:0 0 auto;text-align:center;white-space:nowrap}
    .ed .t .ap{font-size:.3em;font-style:italic;margin-left:.2em;letter-spacing:0;opacity:.9}
    .ed .dt{font-size:var(--S,16px);font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--fg2);text-align:center;line-height:1.25}
    .ed .gr{font-size:calc(var(--S,16px) * 1.15);font-style:italic;color:var(--fg2);text-align:center;line-height:1.25}
    .ed .gr b{font-weight:400;color:var(--accent);font-style:normal}
    .ed .c{font-size:calc(var(--S,16px) * .9);color:var(--fg2);text-align:center;letter-spacing:.04em;line-height:1.25}
    .ed .gr,.ed .c{text-wrap:balance} .ed .c:empty,.ed .gr:empty,.ed .dt:empty{display:none}
    .ed .main{flex:1 1 auto;display:flex;flex-direction:column;justify-content:space-between;gap:calc(var(--S,16px) * .5);min-height:0;min-width:0}
    .ed .mid{flex:1 1 auto;display:flex;align-items:center;justify-content:center;min-height:0}
    .ed .side{display:contents}
    .ed.wide{flex-direction:row;align-items:stretch;gap:calc(var(--S,16px) * 1.4)}
    .ed.wide .mid{flex:0 0 auto}
    .ed.wide .side{display:flex;flex-direction:column;justify-content:center;gap:calc(var(--S,16px) * .5);flex:1 1 0;min-width:0;border-left:1px solid var(--fg3);padding-left:calc(var(--S,16px) * 1.4)}
    .ed.wide .dt,.ed.wide .gr,.ed.wide .c{text-align:left} .ed.wide .dt{letter-spacing:.1em}
    .ed.tall .t{display:flex;flex-direction:column;align-items:center;line-height:.9}
    .ed.tall .t .sep{display:none}
    .ed.tall .t .mm{border-top:3px double var(--fg2);padding-top:.04em;margin-top:.04em}
    .ed.tall .t .ap,.ed.tall .t .ss{font-size:.22em;margin:.3em 0 0}
    .cs-dots .dm{height:100%;box-sizing:border-box;padding:0 6px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:calc(var(--S,16px) * .6);min-height:0}
    .cs-dots .dm .mx{flex:0 0 auto;display:block}
    .cs-dots .dm .dt{font-size:max(15px,var(--S,16px));letter-spacing:.14em;text-transform:uppercase;color:var(--fg2);text-align:center;line-height:1.25;font-family:var(--mono,"JetBrains Mono",ui-monospace,monospace)}
    .cs-dots .dm .gr{font-size:max(15px,calc(var(--S,16px) * .95));color:var(--fg2);text-align:center;line-height:1.25}
    .cs-dots .dm .gr b{font-weight:400;color:var(--accent)}
    .cs-dots .dm .c{font-size:max(15px,calc(var(--S,16px) * .85));color:var(--fg2);text-align:center;line-height:1.25}
    .cs-dots .dm .c:empty,.cs-dots .dm .gr:empty{display:none}`,
  // the parts of the clock, for the tile designer: what each would show right now
  parts(){
    const d = new Date(), s = this.s, sea = season(d);
    return [
      {id:"time", label:"Time", html:this.timeHtml(d), big:true},
      {id:"date", label:"Date", html:esc(fmtLongDate(d))},
      {id:"greet", label:"Greeting", html:esc(hello(d)), emoji:true},
      {id:"holiday", label:"Holiday", html:sea.greet ? esc(sea.greet) : "", emoji:true},
      {id:"bday", label:"Birthdays", html:STATE.bday.length ? "🎂 " + STATE.bday.map(e => esc(e.summary)).join(", ") : "", emoji:true},
      {id:"count", label:"Countdowns", html:esc(this.countdowns(d))}];
  },
  timeParts(d){
    const s = this.s;
    const P = new Intl.DateTimeFormat([], Object.assign({hour:"numeric", minute:"2-digit"}, s.seconds ? {second:"2-digit"} : {}, LOOK.h24 ? {hourCycle:"h23"} : {hour12:true})).formatToParts(d);
    const v = t => (P.find(x => x.type === t) || {}).value || "";
    return {h:v("hour"), m:v("minute"), s:s.seconds ? v("second") : "", ap:s.ampm !== false ? v("dayPeriod") : ""};
  },
  timeHtml(d){
    const p = this.timeParts(d);
    return '<span class="hh">' + p.h + '</span><span class="sep">:</span><span class="mm">' + p.m + '</span>' +
      (p.s ? '<span class="ss">:' + p.s + '</span>' : "") + (p.ap ? '<span class="ap">' + p.ap + '</span>' : "");
  },
  countdowns(d){
    const s = this.s, hol = s.countdowns || designed(this);      // in a design, the Countdowns part's switch decides
    if (!hol && !(s.extra || []).length) return "";
    const t0 = startOfDay(d), all = [];
    for (const raw of (s.extra || [])){
      const m = String(raw).split(",");
      if (m.length >= 2){ const dd = new Date(m[m.length - 1].trim() + "T00:00:00"); if (!isNaN(dd)) all.push({t:m.slice(0, -1).join(",").trim(), d:dd}); }
    }
    if (hol) for (const y of [d.getFullYear(), d.getFullYear() + 1]) holidaysIn(y).forEach(h => all.push({t:h.t.replace(/^\S+\s/, ""), d:h.d}));
    const soon = all.map(x => ({t:x.t, n:Math.round((startOfDay(x.d) - t0) / 86400e3)})).filter(x => x.n > 0)
      .sort((a, b) => a.n - b.n).filter((x, i, a) => a.findIndex(y => y.t === x.t) === i).slice(0, 2);
    return soon.map((x, i) => tr(x.n === 1 ? "{name} tomorrow" : i ? "{name} in {n}" : "{name} in {n} days", {name:x.t, n:x.n})).join("  ·  ");
  },

  // 5x7 dot-matrix glyphs, one string of 7 rows of 5 columns per character
  dotGlyph(ch){
    const G = {
      "0":"01110 10001 10011 10101 11001 10001 01110", "1":"00100 01100 00100 00100 00100 00100 01110", "2":"01110 10001 00001 00110 01000 10000 11111",
      "3":"01110 10001 00001 00110 00001 10001 01110", "4":"00010 00110 01010 10010 11111 00010 00010", "5":"11111 10000 11110 00001 00001 10001 01110",
      "6":"00110 01000 10000 11110 10001 10001 01110", "7":"11111 00001 00010 00100 01000 01000 01000", "8":"01110 10001 10001 01110 10001 10001 01110",
      "9":"01110 10001 10001 01111 00001 00010 01100", ":":"0 0 1 0 1 0 0".replace(/ /g, " "), "A":"01110 10001 10001 11111 10001 10001 10001",
      "P":"11110 10001 10001 11110 10000 10000 10000", "M":"10001 11011 10101 10101 10001 10001 10001", " ":"00 00 00 00 00 00 00"};
    return (G[ch] || G[" "]).split(" ");
  },
  // one line of text as dots: the dots to light and the dots left dark, as SVG path data in cell units, and the line's width in cells
  dotLine(str){
    let on = "", off = "", x = 0;
    for (const ch of str){
      const g = this.dotGlyph(ch), w = g[0].length;
      g.forEach((row, r) => { for (let c = 0; c < w; c++) { const m = "M" + (x + c + .5) + " " + (r + .5) + "h0"; if (row[c] === "1") on += m; else off += m; } });
      x += w + 1;
    }
    return {on, off, w:x - 1};
  },
  // Dot matrix: the time as an LED grid, the date and the rest as text under it. One line, or hours over minutes in a tall box, whichever gives bigger dots.
  // Returns false when the box is too small for dots to read; the tile then draws the plain Classic look.
  dots(el, d){
    const s = this.s, x = this.extras(d), P = this.timeParts(d), col = s.color && s.color.toLowerCase() !== "#ffffff" && !THEMEV.themeWins ? s.color : "var(--big,var(--fg))";
    const ap = P.ap ? P.ap.replace(/\./g, "").toUpperCase() : "";
    const key = ["dm", col, s.size, x.date, x.more, x.count, P.h, P.m, P.s, ap, LOOK.h24].join("|");
    el._k = null;
    return this.sized(el, "dm", key, null, (W, H) => {
      if (W < 80 || H < 50) return false;
      const one = [P.h + ":" + P.m + (P.s ? ":" + P.s : "")];      // AM/PM is set as text under the dots: an A, P or M drawn in 5x7 dots is hard to read
      const two = [P.h, P.m].concat(P.s ? [P.s] : []);
      const arr = {one, two};
      const label = (P.h + ":" + P.m + (P.s ? ":" + P.s : "") + (ap ? " " + ap : ""));
      const build = (lines, p, extraAp) => {
        const L = lines.map(l => this.dotLine(l)), cols = Math.max(...L.map(l => l.w));
        let y = 0, on = "", off = "";
        L.forEach(l => { const dy = y, sh = (cols - l.w) / 2, mv = pth => pth.replace(/M([\d.]+) ([\d.]+)/g, (_, a, b) => "M" + (+a + sh) + " " + (+b + dy)); on += mv(l.on); off += mv(l.off); y += 8; });
        const rows = y - 1, w = cols * p, h = rows * p, dia = .8;
        const svg = '<svg class="mx" role="img" aria-label="' + esc(label) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" viewBox="0 0 ' + cols + " " + rows + '">' +
          '<path d="' + off + '" fill="none" stroke="' + col + '" stroke-opacity=".08" stroke-width="' + (dia - .2) + '" stroke-linecap="round"/>' +
          '<path d="' + on + '" fill="none" stroke="' + col + '" stroke-width="' + dia + '" stroke-linecap="round"/></svg>';
        return {svg, cols, rows};
      };
      const draw = (lines, p, S, apLine) => {      // W and H: the box in pixels (the tile has no height of its own to fill)
        const m = build(lines, p);
        el.innerHTML = '<div class="m-clock cs-dots"><div class="dm" style="--S:' + S.toFixed(1) + 'px">' + m.svg +
          (apLine ? '<div class="dt" data-part="ampm">' + esc(apLine) + '</div>' : "") +
          '<div class="dt" data-part="date">' + esc(x.date) + '</div><div class="gr">' + x.more + '</div><div class="c" data-part="count">' + esc(x.count) + '</div></div></div>';
        el.firstChild.style.cssText = "width:" + W + "px;height:" + H + "px";
        const dm = el.querySelector(".dm");
        return !this.sticksOut(dm) && dm.scrollHeight <= dm.clientHeight;      // sticksOut allows 1px; the dots' top row must not touch the edge
      };
      const Sof = p => Math.max(12, Math.min(p * 1.5, 36));
      const best = [], tallish = W < H * 1.05;      // a box taller than wide stacks hours over minutes; otherwise one line of dots
      for (const [name, lines, apLine] of tallish ? [["two", two, ap], ["one", one, ap]] : [["one", one, ap], ["two", two, ap]]) {
        const cols = Math.max(...lines.map(l => this.dotLine(l).w));
        let lo = 0, up = Math.min(W * .94 / cols, 44);
        if (up < 2) continue;
        for (let i = 0; i < 10; i++) { const m = (lo + up) / 2; if (draw(lines, m, Sof(m), apLine)) lo = m; else up = m; }
        best.push({lines, apLine, p:lo});
      }
      const pick = best.find(b => b.p >= 2.5);
      if (!pick) return false;
      const k = Math.min(1, Math.max(.6, (+s.size || 100) / 100)), p = pick.p * k;
      draw(pick.lines, p, Sof(p), pick.apLine);
      return true;
    });
  },
  // the lines under the time: the date, then greeting, holiday and birthdays, then countdowns (each has its own switch)
  extras(d){
    const s = this.s, sea = season(d), bits = [];
    if (s.greeting) bits.push(esc(hello(d)));
    if (sea.greet && s.holiday !== false) bits.push('<b data-part="holiday">' + esc(sea.greet) + '</b>');
    if (STATE.bday.length) bits.push('<b data-part="bday">🎂 ' + STATE.bday.map(e => esc(e.summary)).join(", ") + '</b>');
    return {date:s.date !== false ? d.toLocaleDateString([], {weekday:"long", month:"long", day:"numeric", year:"numeric"}).replace(/^([^,]+),\s*/, "$1 · ") : "", more:bits.join("  ·  "), count:this.countdowns(d)};
  },
  // Edition and Dot matrix build their own markup and size themselves to the box (the box's shape picks the arrangement).
  // They redraw only when their text or the box changed. `fits(x)` is true when the layout at size x fits the box without cutting anything.
  // true when something drawn in `root` sticks out of it, or the time sticks out of the space it was given (overflow that scrolling can't see, like text pushed past the top)
  sticksOut(root){
    const R = root.getBoundingClientRect();
    const out = (e, B) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.top < B.top - 1 || r.bottom > B.bottom + 1 || r.left < B.left - 1 || r.right > B.right + 1); };
    const t = root.querySelector(".t"), mid = root.querySelector(".mid");
    return root.scrollHeight > root.clientHeight + 1 || root.scrollWidth > root.clientWidth + 1 || [...root.querySelectorAll(".t, .mx, .dt, .gr, .c")].some(e => getComputedStyle(e).display !== "none" && out(e, R)) || !!(t && mid && out(t, mid.getBoundingClientRect()));
  },
  sized(el, cls, key, build, fit){
    if (el.style.zoom){ el.style.zoom = ""; el._fit = null; }      // these styles fit the box themselves; a zoom left from another style would size them wrongly
    const W = el.clientWidth, H = el.clientHeight, sig = key + "|" + W + "x" + H + "|" + FITGEN;      // FITGEN: a theme's font arrived, so the text is wider or taller now
    if (document.fonts && document.fonts.status === "loading" && el._fw !== sig){      // a font still on its way changes the text's width: draw again once it is here (once for each size and text)
      el._fw = sig; document.fonts.ready.then(() => setTimeout(() => { el._sig = null; render(this.id); }, 50));
    }
    const root = el.querySelector("." + cls);
    if (el._sig === sig && root && !this.sticksOut(root)) return true;      // looked at again each tick: a font or emoji arriving late can change how tall the text is
    const ok = fit(W, H, build);
    if (ok){
      el._sig = sig;
      clearTimeout(el._re);      // an emoji or font that arrives just after the first draw: look again shortly, and draw again only if something sticks out
      el._re = setTimeout(() => { const r = el.querySelector("." + cls); if (r && this.sticksOut(r)){ el._sig = null; render(this.id); } }, 400);
    }
    return ok;
  },
  edition(el, d){
    const s = this.s, x = this.extras(d), P = this.timeParts(d), col = s.color && s.color.toLowerCase() !== "#ffffff" && !THEMEV.themeWins ? s.color : "";
    const f = !s.font || s.font === "Style default" ? "Fraunces" : s.font, tint = col ? ' style="color:' + esc(col) + '"' : "";
    const key = ["ed", f, s.size, col, x.date, x.more, x.count, this.timeHtml(d), LOOK.h24].join("|");
    el._k = null;
    this.sized(el, "ed", key, null, (W, H) => {
      const html = mode => {
        const time = '<div class="t" data-part="time" data-keep' + tint + ' style="font-family:' + esc(FONTS[f] || "inherit") + '">' + this.timeHtml(d) + '</div>';
        const dt = '<div class="dt" data-part="date">' + esc(x.date) + '</div>', gr = '<div class="gr">' + x.more + '</div>', c = '<div class="c" data-part="count">' + esc(x.count) + '</div>';
        if (mode === "wide") return '<div class="m-clock cs-edition"><div class="ed wide"><div class="mid">' + time + '</div><div class="side">' + dt + gr + c + '</div></div></div>';
        return '<div class="m-clock cs-edition"><div class="ed ' + mode + '"><div class="rl"></div><div class="main">' + dt + '<div class="mid">' + time + '</div><div class="rl"></div>' + gr + c + '</div></div></div>';
      };
      const mode = W >= H * 2.6 ? "wide" : W < H * 0.7 ? "tall" : "col";
      el.innerHTML = html(mode);
      el.firstChild.style.cssText = "width:" + W + "px;height:" + H + "px";
      const ed = el.querySelector(".ed"), t = ed.querySelector(".t"), set = (T, S) => { ed.style.setProperty("--T", T.toFixed(1) + "px"); ed.style.setProperty("--S", S.toFixed(1) + "px"); };
      const over = () => this.sticksOut(ed);
      const Sof = T => mode === "wide" ? Math.max(12, Math.min(H * .125, T * .24, 28)) : Math.max(12, Math.min(T * .18, 28));
      set(100, 16); const tw = t.offsetWidth / 100 || 3.5;
      const hi = Math.min((mode === "wide" ? W * .55 : W) / tw, H * 2, 520);
      const hide = () => { for (const q of [".c", ".gr", ".dt"]) { if (!over()) return; const n = ed.querySelector(q); if (n) n.style.display = "none"; } };
      let lo = 14, up = hi;
      set(lo, Sof(lo)); if (over()) hide();
      for (let i = 0; i < 12; i++) { const m = (lo + up) / 2; set(m, Sof(m)); if (over()) up = m; else lo = m; }
      const k = Math.min(1, Math.max(.6, (+s.size || 100) / 100)); set(lo * k, Sof(lo * k));
      return true;
    });
  },
  render(el){
    if (designed(this)) return designRender(el, this);
    const d = new Date(), s = this.s;
    let st = slug(styleOf(this));
    if (st === "edition") return this.edition(el, d);
    if (st === "dot-matrix") { if (this.dots(el, d)) return; st = "classic"; }
    const key = [st, s.font, s.size, s.align, s.color, s.date].join("|");
    if (!el.querySelector(":scope > .m-clock") || el._k !== key){
      el._k = key; el._c = false; el._sig = null;
      el.innerHTML = '<div class="m-clock cs-' + st + '"><div class="t" data-part="time" data-keep></div><div class="d"></div><div class="c" data-part="count"></div></div>';
      styleBox(el.firstChild, s, st, "Left");
      el.querySelector(".t").style.color = s.color && s.color.toLowerCase() !== "#ffffff" && !THEMEV.themeWins ? s.color : "";      // the theme can win over this
    }
    const th = this.timeHtml(d);
    const te = el.querySelector(".t"); if (te.innerHTML !== th) te.innerHTML = th;
    const sea = season(d);
    const bits = [];
    if (s.date !== false) bits.push('<span data-part="date">' + esc(fmtLongDate(d)) + '</span>');
    if (s.greeting) bits.push('<span data-part="greet">' + esc(hello(d)) + '</span>');
    if (sea.greet && s.holiday !== false) bits.push('<b data-part="holiday">' + esc(sea.greet) + '</b>');
    if (STATE.bday.length) bits.push('<b data-part="bday">🎂 ' + STATE.bday.map(e => esc(e.summary)).join(", ") + '</b>');
    const html = bits.join("  ·  ");      // the date, greeting, holiday and birthdays each have their own switch (or none)
    const de = el.querySelector(".d"); if (de.innerHTML !== html) de.innerHTML = html;
    if (d.getSeconds() === 0 || !el._c){ el._c = true; el.querySelector(".c").textContent = this.countdowns(d); }
  }
});
