/* Night clock: a big, quiet clock for the night page. Styles: Soft gray (the usual look) and Red StandBy (explicit opt-in) */
Tile("nightclock", {
  title:"Night clock", cat:"Time", card:false, cls:"m-nightw", every:1, size:[24, 16, 10, 6], feeds:["wx", "events"], noFit:true,
  desc:"A big, quiet clock in soft gray, with the moon, the temperature and your next event underneath. Made for the night page.",
  settings:{
    style:{look:true, type:"choice", label:"Style", choices:["Follow theme", "Soft gray", "Red StandBy"], default:"Follow theme", fam:{standard:"Soft gray"}, help:"Soft gray: the usual quiet gray clock. Red StandBy: very large dim red time with only the next event underneath, for a dark room."},
    color:{look:true, type:"color", label:"Clock color", default:"#7c828c"},
    ampm:{type:"bool", label:"Show AM/PM", default:false},
    cals:{type:"source", kind:"calendars", multi:true, label:"Next event from", default:[]},
    moon:{part:"info", type:"bool", label:"Moon, temperature and rain", default:true},
    next:{part:"next", type:"bool", label:"Next event (today or tomorrow)", default:true}
  },
  css:`.m-nightw{height:100%}
    .m-night{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#7c828c;overflow:hidden}
    .m-night .t{font-weight:200;line-height:.9;letter-spacing:-.03em;white-space:nowrap}
    .m-night .s{color:#5b616b;margin-top:.45em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
    .m-night .s:empty{display:none}
    .m-night.ns-red{color:#e64545}
    .m-night.ns-red .t{color:#e64545;font-weight:200}
    .m-night.ns-red .s{color:#d94444;margin-top:.35em}
    .m-night.ns-red .a{display:none}`,
  parts(){
    const d = new Date(), [a, b] = this.lines(d), txt = this.timeText(d);
    return [{id:"time", label:"Time", html:esc(this.s.ampm || LOOK.h24 ? txt : txt.replace(/\s?[AP]M$/i, ""))}, {id:"info", label:"Moon, temperature and rain", html:esc(a), emoji:true}, {id:"next", label:"Next event", html:esc(b)}];
  },
  timeText(d){ return d.toLocaleTimeString([], Object.assign({hour:"numeric", minute:"2-digit"}, LOOK.h24 ? {hourCycle:"h23"} : {hour12:true})); },
  lines(d){
    const s = this.s, dz = designed(this); let a = "", b = "";
    if (dz || s.moon !== false){
      const rain = /class="pill dry"/.test(STATE.rain || "") ? "" : (STATE.rain || "").replace(/<[^>]+>/g, "");
      a = moon(d)[0] + "  " + (STATE.tempNow != null ? STATE.tempNow + "°" : "") + (rain ? "  ·  " + rain : "");
    }
    if (dz || s.next !== false){
      const t1 = startOfDay(d).getTime() + 86400e3, t2 = t1 + 86400e3;
      const L = calEvents(s.cals).filter(e => { const x = evDate(e).getTime(); return x > Date.now() && x < t2; }), e = L.find(e => !e.cont) || L[0];      // a trip already under way doesn't hide tomorrow's appointment
      if (e){ const x = evDate(e); b = tr(x.getTime() >= t1 ? "Tomorrow" : "Today") + " " + (e.allDay ? "" : fmtTime(x) + " · ") + (e.summary || ""); }
    }
    return [a, b];
  },
  render(el){
    if (designed(this)) return designRender(el, this);
    const d = new Date(), s = this.s, red = slug(styleOf(this)) === "red-standby";
    if (!el.querySelector(":scope > .m-night")){ el.innerHTML = '<div class="m-night"><div class="t" data-part="time" data-keep></div><div class="s a" data-part="info"></div><div class="s b" data-part="next"></div></div>'; el._k = ""; }
    const box = el.firstChild;
    box.classList.toggle("ns-red", red);
    const h = el.clientHeight || 400, w = el.clientWidth || 600;
    const txt = this.timeText(d), shown = s.ampm || LOOK.h24 ? txt : txt.replace(/\s?[AP]M$/i, "");
    const big = red ? Math.round(Math.min(h * .62, w / (shown.length > 5 ? 4.1 : 3.0))) : Math.round(Math.min(h * .5, w / 3.3));
    const key = w + "x" + h + (red ? "r" : "g") + shown.length;
    const t = el.querySelector(".t");
    if (el._k !== key){ el._k = key; t.style.fontSize = big + "px"; el.querySelectorAll(".s").forEach(x => { x.style.fontSize = Math.max(14, Math.round(big * (red ? .11 : .12))) + "px"; }); }
    if (red){
      t.style.color = "";
    } else {
      const own = s.color || "#7c828c";
      t.style.color = THEMEV.themeWins ? "var(--big," + own + ")" : own;      // the theme's big-number color can win over this one
    }
    t.textContent = shown;
    const [a, b] = this.lines(d);
    const A = el.querySelector(".a"), B = el.querySelector(".b");
    const aTxt = red ? "" : a;
    if (A.textContent !== aTxt) A.textContent = aTxt;
    if (B.textContent !== b) B.textContent = b;
  }
});
