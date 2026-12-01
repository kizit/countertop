/* Agenda: your next events as a list. Styles: List (the usual look), Day periods, Timetable (Editorial) and Timeline (Instrument). The three newer
   styles fill the box: every event that fits is shown, and "+N more" appears only when something had to be left out */
Tile("agenda", {
  api:1, uses:["events"],
  title:"Agenda", cat:"Calendar", cls:"m-today", every:300, size:[12, 12, 8, 6], feeds:["events"],
  desc:"Your next events as a list, with the day and time. Repeating events show once, marked \"every Tue\". Uses the calendars you set up in Setup.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "List", "Day periods", "Timetable", "Timeline"], default:"Follow theme", fam:{standard:"List", editorial:"Timetable", instrument:"Timeline"}, help:"List: the usual list. Day periods: today split into morning, afternoon and evening. Timetable: times in a column with rules. Timeline: a line with the events along it and a marker for now. All but List fill the box with as many events as fit."},
    cals:{type:"source", kind:"calendars", multi:true, label:"Calendars", default:[]},
    count:{type:"int", label:"How many events", default:5, min:1, max:12, help:"For the List style. The other styles show every event that fits."},
    repeats:{type:"bool", label:"Show repeating events once", default:true}
  },
  css:`.m-today .ag{position:absolute;left:var(--pad-x);right:var(--pad-x);top:calc(var(--pad-y) + 1.9em);bottom:var(--pad-y);overflow:hidden;min-height:0;font-size:var(--au,24px);line-height:1.2;column-gap:2em;column-fill:auto;columns:var(--ac,1)}
    html.notitles .m-today .ag{top:var(--pad-y)}
    .m-today .ag .ev{display:grid;grid-template-columns:var(--tw,5.6em) minmax(0,1fr);column-gap:.7em;break-inside:avoid;padding:.28em 0;align-items:baseline}
    .m-today .ag .tm{color:var(--dim);font-size:.9em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
    .m-today .ag .tt{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .m-today .ag .rep{font-size:.7em;color:var(--dim);border:1px solid var(--line);border-radius:1em;padding:.1em .6em;margin-left:.6em}
    .m-today .ag .gh{break-after:avoid;break-inside:avoid;font-size:.78em;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);padding:.6em 0 .2em}
    .m-today .ag .more{break-inside:avoid;font-size:.85em;color:var(--dim);padding:.4em 0 0}
    .m-today.as-per .ag .ev{border-left:.18em solid var(--ec,transparent);padding-left:.5em;grid-template-columns:var(--tw,5.6em) minmax(0,1fr)}
    .m-today.as-per .ag .gh{letter-spacing:.1em}
    .m-today.as-tt .ag .gh{border-bottom:1px solid var(--line);padding:.7em 0 .3em;margin-bottom:.1em}
    .m-today.as-tt .ag .ev{border-bottom:1px solid var(--line);padding:.36em 0}
    .m-today.as-tt .ag .tm{color:var(--fg);font-size:1.05em;font-weight:300}
    .m-today.as-tt .ag .ev .tt{font-weight:500}
    .m-today.as-tt .ag .ev[style] .tt{box-shadow:inset .16em 0 0 var(--ec);padding-left:.5em}
    .m-today.as-tl .ag .ev,.m-today.as-tl .ag .gh{display:grid;grid-template-columns:var(--tw,5.6em) 1.5em minmax(0,1fr);column-gap:.35em;padding:0;align-items:stretch;letter-spacing:0;text-transform:none}
    .m-today.as-tl .ag .ev>*,.m-today.as-tl .ag .gh>*{padding:.3em 0}
    .m-today.as-tl .ag .tm{color:var(--fg);text-align:right}
    .m-today.as-tl .ag .gh .gl{font-size:.8em;letter-spacing:.1em;text-transform:uppercase;color:var(--dim)}
    .m-today.as-tl .ag .dt{position:relative;display:block;padding:0}
    .m-today.as-tl .ag .dt::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--track)}
    .m-today.as-tl .ag .ev .dt::before{content:"";position:absolute;z-index:1;left:50%;top:.62em;width:.62em;height:.62em;margin-left:-.31em;border-radius:50%;box-sizing:border-box;border:2px solid var(--fg);background:var(--ec,var(--accent))}
    .m-today.as-tl .ag .now .dt::before{background:var(--accent);border-color:var(--accent);width:.9em;height:.9em;margin-left:-.45em;top:.5em}
    .m-today.as-tl .ag .now .tm,.m-today.as-tl .ag .now .tt{color:var(--accent);font-weight:600}
    .m-today.as-tl .ag .now .tt{position:relative;overflow:visible}
    .m-today.as-tl .ag .now .tt::after{content:"";position:absolute;left:0;right:0;top:50%;height:2px;background:var(--accent);opacity:.85}
    .m-today.as-tl .ag .now .tt span{position:relative;z-index:1;background:transparent}`,
  render(el){
    if (["Day periods", "Timetable", "Timeline"].includes(this.styleName)) return this.styled(el);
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
  }
  ,
  // the three newer styles: one pass over every coming event, then drop what doesn't fit and say how many
  styled(el){
    const s = this.s, esc = x => this.esc(x), tr = (x, v) => this.t(x, v), st = this.styleName, per = st === "Day periods", tl = st === "Timeline";
    el.classList.toggle("as-per", per); el.classList.toggle("as-tt", st === "Timetable"); el.classList.toggle("as-tl", tl);
    const all = this.events({cals:s.cals, once:s.repeats !== false}), none = !this.sources("calendars").length;
    if (!all.length){ el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="empty">' + tr(none ? "Connect a calendar in Setup → Calendars" : "Nothing coming up") + '</div>'; return; }
    const list = all.slice(0, 40), W = el.clientWidth || 600, H = el.clientHeight || 400, now = Date.now();
    const today = new Date().toDateString(), tmr = new Date(now + 86400e3).toDateString();
    const tmOf = e => e.allDay ? tr("All day") : e.date.toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});
    const dayOf = d => { const ds = d.toDateString(); return ds === today ? tr("Today") : ds === tmr ? tr("Tomorrow") : d.toLocaleDateString([], d - now > 6 * 86400e3 ? {month:"short", day:"numeric"} : {weekday:"long"}); };
    const gh = t => tl ? '<div class="gh"><span></span><i class="dt"></i><span class="gl">' + esc(t) + '</span></div>' : '<div class="gh">' + esc(t) + '</div>';
    const nowRow = '<div class="ev now"><span class="tm">' + esc(tr("Now")) + '</span><i class="dt"></i><span class="tt"><span></span></span></div>';
    let h = '<h3>' + esc(this.name) + '</h3><div class="ag" data-keep>', key = "", marked = false;
    for (const e of list){
      const d = e.date, ds = d.toDateString(), isT = ds === today;
      if (tl && !marked && d.getTime() > now){ h += nowRow; marked = true; }
      const k = per && isT ? (e.allDay ? "all" : d.getHours() < 12 ? "am" : d.getHours() < 17 ? "pm" : "eve") : ds;
      if (k !== key){
        key = k;
        if (per && isT) h += gh(k === "all" ? tr("All day") : k === "am" ? tr("Morning") : k === "pm" ? tr("Afternoon") : tr("Evening"));
        else if (!(tl && isT)) h += gh(dayOf(d));
      }
      h += '<div class="ev"' + (e.color ? ' style="--ec:' + esc(e.color) + '"' : "") + '><span class="tm">' + esc(tmOf(e)) + '</span>' + (tl ? '<i class="dt"></i>' : "") +
        '<span class="tt">' + esc(e.summary) + (e.rep ? '<span class="rep">' + esc(e.rep) + '</span>' : "") + '</span></div>';
    }
    if (tl && !marked) h += nowRow;
    el.innerHTML = h + '</div>';
    // a size from the box (never below a readable one), the time column from the longest time, columns when the box is wide enough
    const au = Math.max(20, Math.min(30, W / 20, H / 11)), tw = Math.min(9, Math.max(5, ...list.map(e => tmOf(e).length))) * .66 + .4;
    el.style.setProperty("--au", au.toFixed(1) + "px"); el.style.setProperty("--tw", tw.toFixed(1) + "em"); el.style.setProperty("--ac", W >= 1500 ? 3 : W >= 880 ? 2 : 1);
    const total = all.length, fit = () => this.fitAg(el, total);
    fit(); if (typeof requestAnimationFrame === "function") requestAnimationFrame(fit);
  },
  // leave out the last events until the rest fits, and say how many are left out. The first event always stays.
  fitAg(el, total){
    const ag = el.querySelector && el.querySelector(".ag"); if (!ag || !ag.clientHeight) return;
    const over = () => ag.scrollHeight > ag.clientHeight + 1 || ag.scrollWidth > ag.clientWidth + 1;
    const evs = () => [...ag.querySelectorAll(".ev:not(.now)")], more = () => ag.querySelector(".more");
    const say = n => { let m = more(); if (!m){ ag.insertAdjacentHTML("beforeend", '<div class="more"></div>'); m = more(); } m.textContent = this.t("+{n} more", {n}); };
    let hid = total - evs().length; if (hid > 0) say(hid);
    while (over()){
      const L = evs(); if (L.length <= 1) break;
      L[L.length - 1].remove(); hid++;
      for (let x = ag.querySelector(".more"); ; ){      // a heading left with no event under it goes too
        const prev = x ? x.previousElementSibling : ag.lastElementChild;
        if (prev && prev.classList.contains("gh")) prev.remove(); else break;
      }
      say(hid);
    }
    if (over() && more()) more().remove();      // a very small box: no room even for the count
  }
});
