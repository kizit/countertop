/* Week ahead: a row of days with the weather, your events, holidays and matches. Styles: Classic (the usual day cards) and Today wash (Today tinted in the
   theme's accent with a 2 px accent border; events marked with their calendar's color and written out in full, or counted when they don't fit) */
Tile("week", {
  title:"Week ahead", cat:"Calendar", card:false, every:300, size:[48, 8, 24, 6], feeds:["wx", "events", "team"],
  css:`.m-week .day > *{flex:none}
    .m-week.cs-wash .day{position:relative;min-height:0}
    .m-week.cs-wash .day > *{position:relative}
    .m-week.cs-wash .dh,.m-week.cs-wash .de{display:contents}
    .m-week.cs-wash .dh > *,.m-week.cs-wash .de > *{flex:none}
    .slot > .m-week.cs-wash.rows,.m-week.cs-wash.rows{grid-auto-flow:row;gap:8px}
    .m-week.cs-wash.rows .day{flex-direction:row;gap:14px;padding:8px 12px;align-items:flex-start}
    .m-week.cs-wash.rows .dh{display:flex;flex-direction:column;gap:2px;flex:0 0 6.2em;min-width:0}
    .m-week.cs-wash.rows .de{display:flex;flex-direction:column;gap:4px;flex:1 1 auto;min-width:0}
    .m-week.cs-wash.rows .day .w{font-size:22px}
    .m-week.cs-wash.rows .day .w span{font-size:24px}
    .m-week.cs-wash.rows .day .w small{display:none}
    .m-week.cs-wash.rows .day .dn{flex-direction:row;justify-content:flex-start;gap:.45em;align-items:baseline}
    .m-week.cs-wash.rows .day .dn span{font-size:15px}
    .m-week.cs-wash .day.today{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);background:var(--card)}
    .m-week.cs-wash .day.today::before{content:"";position:absolute;inset:0;background:var(--accent);opacity:.17;pointer-events:none}
    .m-week.cs-wash .day .dn{color:var(--fg2)}
    .m-week.cs-wash .day.today .dn b{font-weight:700}
    .m-week.cs-wash .day .ev{background:none;border-radius:0;border-left-width:4px;padding:2px 4px 2px 9px;font-size:max(15px,18px);line-height:1.22;white-space:normal;overflow:hidden;overflow-wrap:normal;text-overflow:clip;color:var(--fg)}
    .m-week.cs-wash .day.today .ev{font-size:max(15px,21px);padding:3px 4px 3px 11px}
    .m-week.cs-wash .day .ev em{color:var(--fg2)}
    .m-week.cs-wash .day.today .ev em{color:var(--fg2);font-weight:600}
    .m-week.cs-wash .day .ev.hol{border-left-color:#2f9e63;font-style:italic}
    .m-week.cs-wash.tight .day{padding:9px 9px}
    .m-week.cs-wash.tight .day .ev,.m-week.cs-wash.tight .day.today .ev{font-size:15px;padding:2px 3px 2px 7px;border-left-width:3px}
    .m-week.cs-wash.tight .day .w{font-size:17px;line-height:1.15;flex-wrap:wrap;gap:0 6px}
    .m-week.cs-wash.tight .day .w small{flex-basis:100%;font-size:15px}
    .m-week.cs-wash.tight .day.today .w small{flex-basis:auto}      /* Today is wide enough for both temperatures on one line, which leaves a line for an event */
    .m-week.cs-wash .day .more{font-size:15px;color:var(--fg2)}
    .m-week.cs-wash .day .pp{font-size:15px;color:var(--fg2)}
    .m-week.cs-wash .day .w small{color:var(--fg)}
    .col .m-week.cs-wash .day .ev,.m-week.cs-wash.col .day .ev{font-size:15px}
    html.light .m-week.cs-wash .day.today,html.light .m-week.cs-wash .day .ev{background:none}
    html.light .m-week.cs-wash .day.today{background:var(--card)}
    body.portrait .m-week.cs-wash .day .ev{font-size:clamp(15px,1.75vw,19px)}`,
  desc:"The next few days side by side: each day's weather, your events, holidays and your teams' matches. Today gets the most room.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Classic", "Today wash"], default:"Follow theme", fam:{standard:"Classic"}, help:"Classic: the usual day cards. Today wash: Today is tinted in the theme's accent with an accent outline, and each event is marked with its calendar's color and shown in full. What does not fit is counted (+N)."},
    days:{type:"int", label:"Days to show", default:7, min:3, max:7},
    perDay:{type:"int", label:"Events per day (more in a tall box)", default:2, min:0, max:4},
    cals:{type:"source", kind:"calendars", multi:true, label:"Calendars", default:[]},
    teams:{type:"source", kind:"teams", multi:true, label:"Teams' matches", default:[]},
    holidays:{type:"bool", label:"Holidays", default:true},
    weather:{type:"bool", label:"Show weather", default:true}
  },

  render(el){
    // the theme's font arrives after the first draw and changes the lines' heights: draw again, so what fits is measured with it
    if (!this._fonts && document.fonts && document.fonts.addEventListener){ this._fonts = 1; document.fonts.addEventListener("loadingdone", () => this.render(el)); }
    const s = this.s, j = s.weather === false ? null : STATE.wx, set = s.perDay == null ? 2 : s.perDay;
    const today = startOfDay(new Date()), wash = slug(styleOf(this)) === "today-wash";
    let n = Math.max(3, Math.min(7, s.days || 7));
    el.className = "m-week" + (slug(styleOf(this)) === "today-wash" ? " cs-wash" : "");
    const wrap = !EDIT.on && matchMedia("(orientation:portrait)").matches;
    let dayH = (el.clientHeight || 0) / (wrap ? 2 : 1), per = set > 0 && dayH > 380 ? Math.max(set, Math.floor((dayH - 150) / 36)) : set;      // a tall box shows more events; weekFit drops what doesn't fit
    const columns = Math.ceil((n + 1) / 2), rows = wash && (el.clientWidth || 0) / (wrap ? columns : n) < 170 && (el.clientHeight || 0) >= 4 * 72;      // days too narrow side by side, in a box tall enough: stack them, one row each (fewer days when there is not room for all)
    el.classList.toggle("rows", rows);
    el.classList.toggle("tight", wash && !rows && (el.clientWidth || 0) / (wrap ? columns : n + 1.1) < 165);
    if (rows) n = Math.max(3, Math.min(n, Math.floor((el.clientHeight || 0) / 72)));
    if (rows && set > 0) per = Math.max(set, Math.floor((el.clientHeight || 0) / (n + .5) / 34));
    if (rows){ el.style.gridTemplateColumns = "minmax(0,1fr)"; el.style.gridTemplateRows = "minmax(0,1.5fr) repeat(" + (n - 1) + ",minmax(0,1fr))"; }
    else el.style.gridTemplateColumns = wrap ? "repeat(" + columns + ",minmax(0,1fr))" : "2.1fr repeat(" + (n - 1) + ",1fr)";
    if (!rows) el.style.gridTemplateRows = wrap ? "repeat(2,minmax(0,1fr))" : "";
    let html = "";
    for (let i = 0; i < n; i++){
      const day = new Date(today.getTime() + i * 86400e3 + 3600e3 * 2); day.setHours(0,0,0,0);
      const dn = i === 0 ? tr("Today") : day.toLocaleDateString([], {weekday:"short"});
      let w = "", pp = "";
      if (j && j.daily && j.daily.time){
        const k = j.daily.time.findIndex(t => dayKey(new Date(t + "T00:00:00")) === dayKey(day));
        if (k >= 0){
          w = '<span>' + wx(j.daily.weather_code[k], false).g + '</span>' + Math.round(j.daily.temperature_2m_max[k]) + '° <small>/ ' + Math.round(j.daily.temperature_2m_min[k]) + '°</small>';
          const p = j.daily.precipitation_probability_max ? j.daily.precipitation_probability_max[k] : null;
          if (p != null && p >= 30) pp = "💧 " + p + "%";
        }
      }
      const hol = this.s.holidays === false ? "" : holidayOn(day), matches = teamMatchesOn(day, this.s.teams);
      let evs = eventsOn(day, this.s.cals);
      if (i === 0) evs = evs.filter(e => e.allDay || evDate(e).getTime() > Date.now() - 1800e3);
      const chips = [];
      if (hol) chips.push('<div class="ev hol">' + esc(hol) + '</div>');
      for (const {g:match, team, league} of matches) chips.push('<div class="ev team">' + (match.done ? "" : shortTime(new Date(match.date)) + " ") + sportIcon(league) + ' ' + esc(teamShort(team)) + (match.home ? " vs " : " @ ") + esc(match.opp) + '</div>');
      if (i === 0){
        evs.slice(0, 3).forEach(e => chips.push('<div class="ev"' + (e.color ? ' style="--ec:' + esc(e.color) + '"' : '') + '><em>' + (e.allDay ? tr("All day") : esc(fmtTime(evDate(e)))) + '</em>' + esc(e.summary) + '</div>'));
        if (!evs.length && !hol && !matches.length){
          const tm = eventsOn(new Date(today.getTime() + 86400e3 + 7200e3), this.s.cals)[0];
          chips.push('<div class="ev">' + tr("Nothing else today") + ' 🎉</div>');
          if (tm) chips.push('<div class="ev"><em>' + tr("Tomorrow") + '</em>' + esc(tm.summary) + (tm.allDay ? "" : " · " + esc(fmtTime(evDate(tm)))) + '</div>');
        }
      } else {
        evs.slice(0, per).forEach(e => chips.push('<div class="ev"' + (e.color ? ' style="--ec:' + esc(e.color) + '"' : '') + '>' + (e.allDay ? "" : esc(shortTime(evDate(e))) + " ") + esc(e.summary) + '</div>'));
        if (evs.length > per) chips.push('<div class="more">+' + (evs.length - per) + (wash ? "" : " more") + '</div>');
      }
      const head = '<div class="dn"><b' + (i === 0 ? " data-keep" : "") + '>' + dn + '</b><span>' +
        (i === 0 ? day.toLocaleDateString([], {weekday:"short", day:"numeric"}) : day.getDate()) + '</span></div>' +
        (j ? '<div class="w">' + w + '</div>' : "") + (i && j ? '<div class="pp">' + (pp || "&nbsp;") + '</div>' : "");
      html += '<div class="day' + (i === 0 ? " today" : "") + '">' + (wash ? '<div class="dh">' + head + '</div><div class="de">' + chips.join("") + '</div>' : head + chips.join("")) + '</div>';
    }
    el.innerHTML = html;
    if (wrap && !rows){
      el.firstElementChild.style.gridColumn = "span 2";
      el.lastElementChild.style.gridColumn = "span " + (columns * 2 - n);
    }
    weekFit(el, wash); requestAnimationFrame(() => weekFit(el, wash));
  }
});
// a short day box shows fewer events: drop the last ones that don't fit and say how many are hidden
function weekFit(el, wash){
  for (const d of el.querySelectorAll(".day")){
    if (!d.clientHeight) continue;
    const m0 = d.querySelector(".more"), base = m0 ? +m0.textContent.replace(/\D/g, "") : 0;
    let hid = 0;
    const pp = d.querySelector(".pp");
    if (pp && d.scrollHeight > d.clientHeight + 1 && !pp.textContent.trim()) pp.remove();     // no rain line: give its room to an event
    const over = () => d.scrollHeight > d.clientHeight + 1 || (wash && [...d.querySelectorAll(".ev")].some(e => e.scrollWidth > e.clientWidth + 1));      // too tall, or (Today wash) a word wider than the day
    while (over()){
      const last = [...d.querySelectorAll(".ev:not(.hol):not(.team)")].pop() || [...d.querySelectorAll(".ev")].pop();
      if (!last) break;
      last.remove(); hid++;
      let m = d.querySelector(".more");
      if (!m){ m = document.createElement("div"); m.className = "more"; (d.querySelector(".de") || d).appendChild(m); }
      m.textContent = "+" + (base + hid) + (wash ? "" : " more");
    }
    for (const x of [".more", ".pp"]) if (d.scrollHeight > d.clientHeight + 1 && d.querySelector(x)) d.querySelector(x).remove();      // a very small box: no room even for the count
  }
}
