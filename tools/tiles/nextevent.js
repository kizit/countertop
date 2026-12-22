/* Next event: the next thing on your calendar, big, with a countdown. Styles: Plain (the usual look), Banner (Editorial) and Ring (Instrument); the last two stand out a little while the event is close */
Tile("nextevent", {
  title:"Next event", cat:"Calendar", every:30, size:[12, 8, 8, 5], feeds:["events"],
  takeover:"Take over the box shortly before an event",
  desc:"The next thing on your calendar in big type, with how long until it starts. Can stay hidden until something is coming up, and take over its box in the half hour before.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Plain", "Banner", "Ring"], default:"Follow theme", fam:{standard:"Plain", editorial:"Banner", instrument:"Ring"}, help:"Plain: the usual big type. Banner: the start time large beside the title. Ring: a ring that fills as the start comes near. Banner and Ring stand out a little while the event is close."},
    cals:{type:"source", kind:"calendars", multi:true, label:"Calendars", default:[]},
    allday:{type:"bool", label:"Include all-day events", default:false},
    within:{type:"int", label:"Only show when it's within (hours, 0 = always)", default:0, min:0, max:168},
    soon:{type:"int", label:"Take over this many minutes before", default:30, min:5, max:180}
  },
  css:`.m-next .when{font-size:24px;color:var(--accent);margin-bottom:6px}
    .m-next .what{font-size:46px;font-weight:500;line-height:1.15;margin-bottom:8px}
    .m-next.tight .what.long{font-size:32px}      /* a long title in a small box: smaller type that shows more of it, not one big line cut with "…" */
    .m-next .sub{font-size:22px;color:var(--dim)}
    .m-next.ns-banner .nv,.m-next.ns-ring .nv{position:absolute;left:var(--pad-x);right:var(--pad-x);top:calc(var(--pad-y) + 1.9em);bottom:var(--pad-y);display:flex;flex-direction:column;justify-content:space-evenly;gap:calc(var(--nu,40px) * .22);min-height:0;min-width:0}
    html.notitles .m-next.ns-banner .nv,html.notitles .m-next.ns-ring .nv{top:var(--pad-y)}
    .m-next .nv .when{font-size:calc(var(--nu,40px) * .55);margin:0;line-height:1.1;letter-spacing:.04em}
    .m-next .nv .what{font-size:calc(var(--nu,40px) * 1.1);margin:0;line-height:1.12;overflow-wrap:break-word;overflow:hidden;min-height:0;flex:0 1 auto}
    .m-next .nv .sub{font-size:calc(var(--nu,40px) * .5);line-height:1.2;overflow-wrap:break-word}
    .m-next .nv .tm{font-size:calc(var(--nu,40px) * 2.1);font-weight:200;line-height:1;white-space:nowrap}
    .m-next .nv .ru{flex:0 0 auto;width:calc(var(--nu,40px) * 1.6);height:4px;border-radius:2px;background:var(--ev,var(--accent))}
    .m-next .nv.row{flex-direction:row;align-items:center;gap:calc(var(--nu,40px) * .9)}
    .m-next .nv.row .ru{width:4px;height:70%;align-self:center}
    .m-next .nv.row .ln,.m-next .nv .ln{min-width:0;min-height:0;display:flex;flex-direction:column;gap:calc(var(--nu,40px) * .2)}
    .m-next .nv.row .ln{flex:1 1 0}
    .m-next .nv.row .tmb{flex:0 0 auto;display:flex;flex-direction:column;gap:calc(var(--nu,40px) * .15)}
    .m-next.ns-banner.em .nv .when{font-weight:700;color:var(--accent)} .m-next.ns-banner.em .nv .ru{height:8px;width:calc(var(--nu,40px) * 2.4)} .m-next.ns-banner.em .nv.row .ru{width:8px;height:70%}
    .m-next.ns-ring .nv .rg{flex:0 1 auto;position:relative;min-height:80px;width:100%;aspect-ratio:1;max-height:100%} .m-next.ns-ring .nv .rg svg{position:absolute;inset:0;width:100%;height:100%} .m-next.ns-ring .nv .rg text{font-family:inherit;font-weight:200;fill:var(--fg);text-anchor:middle}
    .m-next.ns-ring.em .nv .rg text{fill:var(--accent);font-weight:400}
    .m-next.ns-ring .nv.row .rg{flex:0 0 auto;height:100%;width:auto;aspect-ratio:1;min-height:0;max-width:46%}
    .m-next.ad-tall .nv:not(.row) .what{font-size:calc(var(--nu,40px) * 1.2)} .m-next.ad-tall .nv:not(.row) .when{font-size:calc(var(--nu,40px) * .8)} .m-next.ad-tall .nv:not(.row) .sub{font-size:calc(var(--nu,40px) * .6)}
    .m-next.ns-ring .nv .ln{text-align:center;align-items:center;flex:0 0 auto} .m-next.ns-ring .nv.row .ln{text-align:left;align-items:flex-start;flex:1 1 0}`,
  cls:"m-next",
  next(){
    const now = Date.now();
    const L = calEvents(this.s.cals).filter(e => (this.s.allday || !e.allDay) && evDate(e).getTime() > now - (e.allDay ? 0 : 5 * 60e3));
    return L.find(e => !e.cont) || L[0] || null;      // a trip already under way doesn't hide what comes next
  },
  has(){ const e = this.next(); return !!e && (!this.s.within || evDate(e) - Date.now() < this.s.within * 3600e3); },
  urgent(){ const e = this.next(); if (!e || e.allDay) return false; const d = evDate(e) - Date.now(); return d < (this.s.soon || 30) * 60e3 && d > -5 * 60e3; },
  render(el){
    const e = this.next();
    if (!e){ el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="empty">' + tr((SOURCES.calendars || []).length ? "Nothing coming up" : "Connect a calendar in Setup → Calendars") + '</div>'; return; }
    const d = evDate(e), mins = Math.round((d - Date.now()) / 60e3), days = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400e3);
    const rel = mins <= 0 ? tr("Now") : mins < 60 ? tr("In {min} min", {min:mins}) : days === 0 ? (mins % 60 ? tr("In {h} h {min} min", {h:Math.floor(mins / 60), min:mins % 60}) : tr("In {h} h", {h:mins / 60})) :
      days === 1 ? tr("Tomorrow") : d.toLocaleDateString([], {weekday:"long"});
    const st = slug(styleOf(this)), ban = st === "banner", ring = st === "ring", em = (ban || ring) && !!this.urgent();      // em: the start is close; it clears on the next redraw once it isn't
    const tm = e.allDay ? tr("All day") : fmtTime(d), when = (days > 1 ? d.toLocaleDateString([], {month:"short", day:"numeric"}) : ""), where = e.location ? esc(e.location) : "";
    el.classList.toggle("ns-banner", ban); el.classList.toggle("ns-ring", ring); el.classList.toggle("em", em);
    if (ban || ring){
      const W = el.clientWidth || 600, H = el.clientHeight || 400, iw = W - 56, ih = H - 56 - 44, row = W >= H * 1.4;
      const nu = Math.max(16, Math.min(row ? ih / 2.6 : ih / (ring ? 6.5 : 7.2), iw / (row ? Math.max(14, (ban ? tm.length : 0) * 2) : Math.max(7.5, (ban ? tm.length : 0) * 1.3)), 110));
      el.style.setProperty("--nu", nu.toFixed(1) + "px"); el.style.setProperty("--ev", e.color ? e.color : "var(--accent)");
      const sub = esc(when ? when + (where ? " · " : "") : "") + where, rows = row ? " row" : "";
      if (ban){
        el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="nv' + rows + '"><div class="tmb"><div class="when">' + esc(rel) + '</div><div class="tm" data-keep>' + esc(tm) + '</div></div><div class="ru"></div>' +
          '<div class="ln"><div class="what" data-keep>' + esc(e.summary || "") + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : "") + '</div></div>';
        return;
      }
      // the ring fills over the last three hours before the start; the number of minutes (or the start time) sits inside it
      const near = !e.allDay && mins < 60 && mins > 0, k = String(near ? mins : tm).length;
      const val = mins <= 0 && !e.allDay ? tr("Now") : near ? String(mins) : tm, sz = near ? (k > 2 ? 30 : 40) : mins <= 0 && !e.allDay ? 26 : k > 6 ? 17 : 21;
      const svg = this.draw.ring(e.allDay ? 0 : 1 - Math.min(Math.max(mins, 0), 180) / 180, {color:"var(--accent)", width:em ? 11 : 8});
      el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="nv' + rows + '"><div class="rg" data-keep>' + svg.replace("</svg>", '<text x="50" y="' + (near ? 55 : 56) + '" font-size="' + sz + '">' + esc(val) + '</text>' +
        (near ? '<text x="50" y="72" font-size="11" style="font-weight:400">' + esc(tr("min")) + '</text>' : "") + '</svg>') + '</div>' +
        '<div class="ln"><div class="when">' + esc(near ? tm : rel) + '</div><div class="what" data-keep>' + esc(e.summary || "") + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : "") + '</div></div>';
      return;
    }
    el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="when">' + esc(rel) + '</div><div class="what' + (String(e.summary || "").length > 22 ? " long" : "") + '" data-keep' + (e.color ? ' style="border-left:6px solid ' + esc(e.color) + ';padding-left:12px"' : "") + '>' + esc(e.summary || "") + '</div>' +
      '<div class="sub">' + (e.allDay ? tr("All day") : fmtTime(d)) + (days > 1 ? " · " + d.toLocaleDateString([], {month:"short", day:"numeric"}) : "") + (e.location ? " · " + esc(e.location) : "") + '</div>';
  }
});
