/* Month: a calendar of the whole month with events, holidays, matches and weather. Styles: Classic (the usual boxed days) and Clean grid (one panel with hairline rules,
   Today washed in the theme's accent, events marked with their calendar's color and written out in full, or counted when they don't fit) */
Tile("month", {
  title:"Month", cat:"Calendar", card:false, cls:"m-month", every:300, size:[48, 32, 24, 16], feeds:["events", "wx", "team"], noFit:true,
  css:`.m-month.cs-clean .grid{gap:0;background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden}
    .m-month.cs-clean .grid .hd{font-size:max(15px,17px);padding:0 10px;align-self:center;color:var(--fg2)}
    .m-month.cs-clean.short .mh h1{font-size:30px}
    .m-month.cs-clean.short .mh h1 small{font-size:16px;margin-left:8px}
    .m-month.cs-clean.short .cell{padding:2px 6px}
    .m-month.cs-clean.short .cell .n{font-size:15px}
    .m-month.cs-clean .cell{position:relative;background:none;border:0;border-radius:0;box-shadow:inset 1px 0 0 var(--line),inset 0 1px 0 var(--line);padding:6px 10px;gap:3px;opacity:1}
    .m-month.cs-clean .cell > *{position:relative}
    .m-month.cs-clean .cell .n{font-size:max(15px,20px);color:var(--fg2);line-height:1.15}
    .m-month.cs-clean .cell.out{background:var(--inset)}
    .m-month.cs-clean .cell.out .n,.m-month.cs-clean .cell.past .n{color:var(--fg2)}
    .m-month.cs-clean .cell.today{box-shadow:inset 0 0 0 2px var(--accent)}
    .m-month.cs-clean .cell.today::before{content:"";position:absolute;inset:0;background:var(--accent);opacity:.17;pointer-events:none}
    .m-month.cs-clean .cell.today .n{color:var(--fg);font-weight:700}
    .m-month.cs-clean .cell .e{background:none;border-radius:0;box-shadow:inset 3px 0 0 var(--ec,var(--accent));padding:1px 4px 1px 9px;font-size:max(15px,16px);line-height:1.22;white-space:normal;overflow:hidden;overflow-wrap:anywhere;text-overflow:clip;color:var(--fg)}
    .m-month.cs-clean .cell .e .tm{color:var(--fg2);font-variant-numeric:tabular-nums}
    .m-month.cs-clean .cell .e.team{--ec:var(--team)}
    .m-month.cs-clean .cell .e.hol{--ec:#2f9e63;font-style:italic}
    .m-month.cs-clean .cell .more{font-size:15px;color:var(--fg2);padding-left:9px}
    .m-month.cs-clean .cell .cw{font-size:15px;color:var(--fg2)}
    html.light .m-month.cs-clean .cell.today{background:none}
    html.light .m-month.cs-clean .cell .e,html.light .m-month.cs-clean .cell .e.allday{background:none}
    body.portrait .m-month.cs-clean .cell .e{font-size:15px}
    body.portrait .m-month.cs-clean .cell{padding:5px clamp(3px,.75vw,10px)}`,
  desc:"The whole month as a calendar: events, holidays, your teams' matches and the forecast. Best as a page of its own.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Classic", "Clean grid"], default:"Follow theme", fam:{standard:"Classic"}, help:"Classic: the usual boxed days. Clean grid: one calm panel with thin rules, Today tinted in the theme's accent, each event marked with its calendar's color and shown in full. What does not fit is counted (+N)."},
    cals:{type:"source", kind:"calendars", multi:true, label:"Calendars", default:[]},
    teams:{type:"source", kind:"teams", multi:true, label:"Teams' matches", default:[]},
    holidays:{type:"bool", label:"Holidays", default:true},
    weather:{type:"bool", label:"Show weather", default:true}
  },
  render(el){
    // the theme's font arrives after the first draw and changes the lines' heights: draw again, so what fits is measured with it
    if (!this._fonts && document.fonts && document.fonts.addEventListener){ this._fonts = 1; document.fonts.addEventListener("loadingdone", () => this.render(el)); }
    const now = new Date(), y = now.getFullYear(), m = now.getMonth();
    const s = this.s, clean = slug(styleOf(this)) === "clean-grid";
    el.classList.toggle("cs-clean", clean);
    const first = new Date(y, m, 1), startDow = (first.getDay() - (THEMEV.weekStart === "Monday" ? 1 : 0) + 7) % 7, days = new Date(y, m + 1, 0).getDate();
    const weeks = Math.ceil((startDow + days) / 7);
    if (!el.firstChild) el.innerHTML = '<div class="mh"><h1></h1></div><div class="grid" data-keep></div>';
    el.querySelector("h1").innerHTML = esc(now.toLocaleDateString([], {month:"long"})) + '<small>' + y + '</small>';
    const g = el.querySelector(".grid");
    const short = clean && (el.clientHeight || 0) < 420;      // a short box: a small title, tighter days
    el.classList.toggle("short", short);
    g.style.gridTemplateRows = (short ? "22px" : "30px") + " repeat(" + weeks + ",1fr)";
    const wk = [0, 1, 2, 3, 4, 5, 6].map(i => new Date(2023, 0, 1 + i).toLocaleDateString([], {weekday:"short"})); if (THEMEV.weekStart === "Monday") wk.push(wk.shift());
    let h = wk.map(d => '<div class="hd">' + d + '</div>').join("");
    const t0 = startOfDay(now).getTime(), j = s.weather === false ? null : STATE.wx;
    for (let i = 0; i < weeks * 7; i++){
      const d = new Date(y, m, 1 - startDow + i), out = d.getMonth() !== m, k = dayKey(d);
      const cls = "cell" + (out ? " out" : "") + (d.getTime() < t0 ? " past" : "") + (k === dayKey(now) ? " today" : "");
      const chips = [], tmH = t => clean ? '<span class="tm">' + esc(t) + '</span> ' : esc(t) + " ";
      const hol = s.holidays === false ? "" : holidayOn(d); if (hol) chips.push('<div class="e hol">' + esc(hol) + '</div>');
      for (const {g:match, team, league} of teamMatchesOn(d, s.teams)) chips.push('<div class="e team">' + sportIcon(league) + ' ' + (match.done ? "" : tmH(shortTime(new Date(match.date)))) + esc(teamShort(team)) + (match.home ? " vs " : " @ ") + esc(match.opp) + '</div>');
      const evs = eventsOn(d, s.cals);
      evs.slice(0, 3).forEach(e => chips.push('<div class="e' + (e.allDay ? " allday" : "") + (e.color ? ' ec" style="--ec:' + esc(e.color) : "") + '">' + (e.allDay ? "" : tmH(shortTime(evDate(e)))) + esc(e.summary) + '</div>'));
      if (evs.length > 3) chips.push('<div class="more">+' + (evs.length - 3) + (clean ? "" : ' more') + '</div>');
      let cw = "";
      if (j && j.daily){ const x = j.daily.time.findIndex(t => dayKey(new Date(t + "T00:00:00")) === k); if (x >= 0 && !out) cw = '<div class="cw">' + wx(j.daily.weather_code[x], false).g + " " + Math.round(j.daily.temperature_2m_max[x]) + "°</div>"; }
      h += '<div class="' + cls + '"><div class="n">' + d.getDate() + '</div>' + chips.join("") + cw + '</div>';
    }
    g.innerHTML = h;
    monthFit(g, clean); requestAnimationFrame(() => monthFit(g, clean));
  }
});
// a short day cell shows fewer events: drop the last ones that don't fit and say how many are hidden
function monthFit(g, clean){
  for (const c of g.querySelectorAll(".cell")){
    if (!c.clientHeight) continue;
    const m0 = c.querySelector(".more"), base = m0 ? +m0.textContent.replace(/\D/g, "") : 0;
    let hid = 0;
    const cw = c.querySelector(".cw"); if (cw && c.scrollHeight > c.clientHeight + 1) cw.remove();      // a short cell gives up its weather before any event
    if (clean && c.scrollHeight > c.clientHeight + 1) for (const t of c.querySelectorAll(".e:not(.team):not(.hol) .tm")) t.remove();      // a narrow day gives up the times before it gives up a whole event
    const over = () => c.scrollHeight > c.clientHeight + 1 || (clean && [...c.querySelectorAll(".e")].some(e => e.scrollWidth > e.clientWidth + 1));      // too tall, or (Clean grid) a word wider than the day
    while (over()){
      const last = [...c.querySelectorAll(".e:not(.hol):not(.team)")].pop() || [...c.querySelectorAll(".e")].pop();
      if (!last) break;
      last.remove(); hid++;
      let m = c.querySelector(".more");
      if (!m){ m = document.createElement("div"); m.className = "more"; c.insertBefore(m, c.querySelector(".cw")); }
      m.textContent = "+" + (base + hid) + (clean ? "" : " more");
    }
    for (const x of [".more", ".e:not(.hol):not(.team)", ".e"])      // still too tall (a very small box): the count goes, then the rest
      while (c.scrollHeight > c.clientHeight + 1 && c.querySelector(x)) c.querySelector(x).remove();
  }
}
