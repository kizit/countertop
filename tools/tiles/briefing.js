/* Daily briefing: the day at a glance, from what the dashboard already knows: the weather, today's events, what is left on a list and, if you type it, dinner.
   Styles: Rows (the usual look), Edition (Editorial), Glance (Instrument) and Sentence (the day in a few plain sentences, built from the same facts). Every style sizes itself to the box; the lowest-priority lines (dinner, then the list,
   then the small print) go before any text is cut or made smaller than 15px. */
Tile("briefing", {
  title:"Daily briefing", cat:"Time", card:false, noFit:true, every:60, size:[14, 12, 8, 5], feeds:["wx", "events", "notes"],
  desc:"The day at a glance: the weather, how many events are left today and what is next, what is left on a list and, if you type it in, what is for dinner. Rows reads like a short list, Edition like a newspaper front page, Glance shows one big number per part, Sentence reads like a short note.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Rows", "Edition", "Glance", "Sentence"], default:"Follow theme", fam:{standard:"Rows", editorial:"Edition", instrument:"Glance"}, help:"Rows: an icon and a line for each part of the day. Edition: a masthead with the parts set in a serif between fine rules. Glance: a grid with one big number for each part. Sentence: a greeting and the day told in a few sentences. All four fill the box and follow the theme by default."},
    weather:{type:"bool", label:"Weather", default:true},
    events:{type:"bool", label:"Events today", default:true},
    cals:{type:"source", kind:"calendars", multi:true, label:"Calendars", default:[], when:{events:true}},
    todo:{type:"bool", label:"What is left on a list", default:true},
    list:{type:"source", kind:"lists", label:"List", default:"", when:{todo:true}, auto:"Automatic (first list)"},
    dinner:{type:"text", label:"Dinner tonight (optional)", default:"", share:false, help:"Type what is for dinner and it shows here. Leave it empty to leave dinner out."}
  },
  css:`.m-brief{width:100%;height:100%;box-sizing:border-box;padding:10px 12px;display:flex;flex-direction:column;justify-content:center;gap:calc(var(--U,24px) * .5);min-width:0;min-height:0;overflow:hidden;font-family:Outfit,system-ui,sans-serif;color:var(--fg)}
    .m-brief .bf-h{flex:0 0 auto;display:flex;flex-direction:column;gap:calc(var(--U,24px) * .12);min-width:0}
    .m-brief .bf-g{font-size:calc(var(--U,24px) * 1.25);font-weight:300;line-height:1.1;letter-spacing:-.01em;color:var(--big,var(--fg))}
    .m-brief .bf-dt{font-size:max(15px,calc(var(--U,24px) * .62));line-height:1.2;color:var(--fg2)}
    .m-brief .bf-ss{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;justify-content:space-evenly;gap:calc(var(--U,24px) * .3);min-width:0}
    .m-brief .bf-s{display:flex;align-items:flex-start;gap:calc(var(--U,24px) * .5);min-width:0}
    .m-brief .bf-ic{flex:0 0 auto;font-size:calc(var(--U,24px) * 1.1);line-height:1.1;width:1.3em;text-align:center}
    .m-brief .bf-t{min-width:0;display:flex;flex-direction:column;gap:calc(var(--U,24px) * .04)}
    .m-brief .bf-l{font-size:max(15px,calc(var(--U,24px) * .5));line-height:1.15;letter-spacing:.1em;text-transform:uppercase;color:var(--fg2);font-weight:500}
    .m-brief .bf-v{font-size:var(--U,24px);line-height:1.15;color:var(--fg);overflow-wrap:break-word}
    .m-brief .bf-v b{font-weight:500}
    .m-brief .bf-d{font-size:max(15px,calc(var(--U,24px) * .62));line-height:1.2;color:var(--fg2);overflow-wrap:break-word}
    .m-brief.bf-row .bf-ss{flex-direction:row;justify-content:space-between;align-items:stretch;gap:calc(var(--U,24px) * .8)}
    .m-brief.bf-row .bf-s{flex:1 1 0}
    .m-brief.bs-edition{font-family:Fraunces,Georgia,serif;justify-content:space-between;gap:calc(var(--U,24px) * .3)}
    .m-brief.bs-edition .bf-h{align-items:stretch;border-top:3px double var(--fg2);border-bottom:1px solid var(--fg3);padding:calc(var(--U,24px) * .3) 0;text-align:center}
    .m-brief.bs-edition .bf-g{font-size:max(15px,calc(var(--U,24px) * .55));font-weight:600;letter-spacing:.16em;text-transform:uppercase;line-height:1.15}
    .m-brief.bs-edition .bf-dt{font-size:calc(var(--U,24px) * 1.1);font-style:italic;color:var(--fg);line-height:1.1}
    .m-brief.bs-edition .bf-ss{justify-content:space-evenly;gap:0}
    .m-brief.bs-edition .bf-s{display:block;padding:calc(var(--U,24px) * .25) 0;border-bottom:1px solid var(--fg3)}
    .m-brief.bs-edition .bf-s:last-child{border-bottom:0}
    .m-brief.bs-edition .bf-ic{display:none}
    .m-brief.bs-edition .bf-t{display:grid;grid-template-columns:minmax(0,max(5.5em,26%)) minmax(0,1fr);column-gap:calc(var(--U,24px) * .6);row-gap:calc(var(--U,24px) * .04);align-items:baseline}
    .m-brief.bs-edition .bf-l{grid-row:1/3;font-family:Outfit,system-ui,sans-serif;font-size:max(15px,calc(var(--U,24px) * .42))}
    .m-brief.bs-edition .bf-d{font-style:italic}
    .m-brief.bs-edition.bf-row .bf-ss{align-items:stretch;gap:0}
    .m-brief.bs-edition.bf-row .bf-s{border-bottom:0;border-left:1px solid var(--fg3);padding:0 calc(var(--U,24px) * .6)}
    .m-brief.bs-edition.bf-row .bf-s:first-child{border-left:0;padding-left:0}
    .m-brief.bs-edition.bf-row .bf-t{display:flex;flex-direction:column}
    .m-brief.bs-sentence{gap:calc(var(--U,24px) * .45);justify-content:center}
    .m-brief.bs-sentence .bf-g{font-size:calc(var(--U,24px) * 1.5);font-weight:300}
    .m-brief.bs-sentence .bf-ss{flex:0 1 auto;justify-content:flex-start}
    .m-brief.bs-sentence .bf-p{font-size:var(--U,24px);line-height:1.32;color:var(--fg);overflow-wrap:break-word;font-weight:300}
    .m-brief.bs-glance{gap:calc(var(--U,24px) * .35)}
    .m-brief.bs-glance .bf-h{flex-direction:row;align-items:baseline;justify-content:space-between;gap:calc(var(--U,24px) * .6);flex-wrap:wrap}
    .m-brief.bs-glance .bf-g{font-size:max(15px,calc(var(--U,24px) * .8));font-weight:500}
    .m-brief.bs-glance .bf-ss{display:grid;grid-template-columns:repeat(var(--cols,2),minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:calc(var(--U,24px) * .3)}
    .m-brief.bs-glance .bf-s{flex-direction:column;align-items:stretch;justify-content:space-between;gap:calc(var(--U,24px) * .1);padding:calc(var(--U,24px) * .3) calc(var(--U,24px) * .4);border-radius:10px;background:var(--inset,var(--line));min-width:0;min-height:0;overflow:hidden}
    .m-brief.bs-glance .bf-ic{display:none}
    .m-brief.bs-glance .bf-t{display:contents}
    .m-brief.bs-glance .bf-v{font-size:calc(var(--U,24px) * 2);font-weight:200;line-height:1;font-variant-numeric:tabular-nums;color:var(--big,var(--fg))}
    .m-brief.bs-glance .bf-v.sm{font-size:var(--U,24px);font-weight:400;line-height:1.15;color:var(--fg)}`,

  // the day in pieces: what each part would say
  info(){
    const s = this.s, now = new Date(), h = now.getHours(), out = {};
    out.greet = tr(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
    out.date = now.toLocaleDateString([], {weekday:"long", month:"long", day:"numeric"});
    out.dateShort = now.toLocaleDateString([], {weekday:"short", month:"short", day:"numeric"});
    const j = STATE.wx;
    if (s.weather !== false && j && j.current && j.daily){
      const c = j.current, d = j.daily, w = wx(c.weather_code, c.is_day === 0);
      out.weather = {code:c.weather_code, temp:Math.round(c.temperature_2m), g:w.g, t:w.t, hi:Math.round(d.temperature_2m_max[0]), lo:Math.round(d.temperature_2m_min[0]), rain:String(STATE.rain || "").replace(/<[^>]+>/g, "")};
    }
    if (s.events !== false){
      const t = now.getTime(), all = calEvents(s.cals).filter(e => { const d = evDate(e); return !isNaN(d) && dayKey(d) === dayKey(now); });
      const left = all.filter(e => e.allDay || evDate(e).getTime() >= t - 5 * 60e3).sort((a, b) => evDate(a) - evDate(b));
      const nx = left.find(e => !e.allDay && evDate(e).getTime() >= t - 5 * 60e3);
      out.events = {n:left.length, any:all.length, next:nx ? {title:nx.summary || "", time:fmtTime(evDate(nx))} : null};
    }
    if (s.todo !== false){
      const src = (SOURCES.lists || []).find(x => x.id === s.list), localSrc = !!(src && (!src.kind || src.kind === "This dashboard"));
      const d = s.list ? tileData(this, "/notes?list=" + encodeURIComponent(s.list), localSrc ? 5 : 30) : STATE.notes;
      if (d && d.items && d.items.length) out.todo = {left:d.items.filter(i => !i.done).length, total:d.items.length, name:d.list || (src && src.name) || ""};
    }
    const dn = String(s.dinner || "").trim();
    if (dn) out.dinner = dn;
    return out;
  },
  // the words for each part: a big line and a small one
  words(x){
    const W = {}, nb = t => esc(t).split(" · ").map(p => '<span style="white-space:nowrap">' + p + '</span>').join(" · ");      // "H 66° · L 47°" breaks between its halves, never inside one
    if (x.weather){
      const w = x.weather, noun = w.code >= 45, unk = w.t === "—";      // "and clear" reads right, "and rain" does not: rain, fog, snow and storms are "with ..."; an unknown sky is left out
      W.weather = {ic:w.g, l:tr("Weather"), big:String(w.temp), unit:"°", v:'<b>' + w.temp + '°</b> ' + esc(w.t), d:nb(tr("H {high} · L {low}", {high:w.hi + "°", low:w.lo + "°"})) + (w.rain ? " · " + esc(w.rain) : ""),
        cap:esc(w.t) + " · " + nb(tr("H {high} · L {low}", {high:w.hi + "°", low:w.lo + "°"})),
        sf:esc(tr(unk ? "It's {temp}°, with a high of {high}° and a low of {low}°." : noun ? "It's {temp}° with {cond}, a high of {high}° and a low of {low}°." : "It's {temp}° and {cond}, with a high of {high}° and a low of {low}°.", {temp:w.temp, cond:w.t.toLowerCase(), high:w.hi, low:w.lo})), ss:esc(tr(unk ? "It's {temp}°." : noun ? "It's {temp}° with {cond}." : "It's {temp}° and {cond}.", {temp:w.temp, cond:w.t.toLowerCase()}))};
    }
    if (x.events){
      const e = x.events, nx = e.next;
      const v = !e.n ? tr(e.any ? "No more events today" : "Nothing on today") : tr(e.n === 1 ? "{n} event left today" : "{n} events left today", {n:e.n});
      W.events = {ic:"🔔", l:tr("Today"), big:String(e.n), v:esc(v), vs:!e.n, d:nx ? esc(tr("Next: {title} at {time}", {title:nx.title, time:nx.time})) : "",
        cap:nx ? esc(tr("Next: {title} at {time}", {title:nx.title, time:nx.time})) : esc(tr(e.any ? "left today" : "Nothing on today"))};
      const cnt = !e.n ? tr(e.any ? "Nothing more is on today." : "Nothing is on today.") : tr(e.n === 1 ? "You have {n} event left today." : "You have {n} events left today.", {n:e.n});
      W.events.ss = esc(cnt); W.events.sf = nx ? esc(cnt) + " " + esc(tr("Next is {title} at {time}.", {title:nx.title, time:nx.time})) : esc(cnt);
    }
    if (x.todo){
      const t = x.todo, v = t.left ? tr(t.left === 1 ? "{n} thing left" : "{n} things left", {n:t.left}) : tr("All done");
      W.todo = {ic:t.left ? "✅" : "🎉", l:tr("To do"), big:String(t.left), v:esc(v), d:t.name ? esc(t.name) : "", cap:esc(t.name ? tr("left on {list}", {list:t.name}) : tr("left to do"))};
      W.todo.ss = W.todo.sf = esc(t.left ? (t.name ? tr(t.left === 1 ? "{n} thing is left on {list}." : "{n} things are left on {list}.", {n:t.left, list:t.name}) : tr(t.left === 1 ? "{n} thing is left to do." : "{n} things are left to do.", {n:t.left})) : tr("Everything on your list is done."));
    }
    if (x.dinner) W.dinner = {ic:"🍽️", l:tr("Dinner"), big:"", v:esc(x.dinner), d:"", cap:"", sm:true, ss:esc(tr("Dinner tonight: {meal}.", {meal:x.dinner})), sf:esc(tr("Dinner tonight: {meal}.", {meal:x.dinner}))};
    return W;
  },
  // true when something drawn in `root` sticks out of it
  over(root){
    const R = root.getBoundingClientRect();
    if (root.scrollHeight > root.clientHeight + 1 || root.scrollWidth > root.clientWidth + 1) return true;
    return [...root.querySelectorAll(".bf-g, .bf-dt, .bf-s, .bf-l, .bf-v, .bf-d, .bf-ic, .bf-p")].some(e => {
      const r = e.getBoundingClientRect();
      if (!(r.width > 0)) return false;
      const p = e.closest(".bf-s");      // inside a cell, text may not leave the cell either
      if (p && p !== e){ const q = p.getBoundingClientRect(); if (r.bottom > q.bottom + 1 || r.right > q.right + 1 || e.scrollHeight > e.clientHeight + 1 && getComputedStyle(e).overflow === "hidden") return true; }
      return r.top < R.top - 1 || r.bottom > R.bottom + 1 || r.left < R.left - 1 || r.right > R.right + 1;
    });
  },
  // From most to least wanted. Dinner goes first, then the list, then the small lines under each part, then the date; the weather and the events stay as long as there is room for anything.
  levels(x){
    const have = ["weather", "events", "todo", "dinner"].filter(k => x[k]), L = [], seen = new Set();
    const add = (secs, sub, date) => { const k = secs.join() + "|" + sub + "|" + date; if (secs.length && !seen.has(k)){ seen.add(k); L.push({secs, sub, date}); } };
    for (const drop of [0, 1, 2]){
      const secs = drop === 0 ? have : drop === 1 ? have.filter(k => k !== "dinner") : have.filter(k => k !== "dinner" && k !== "todo");
      add(secs, true, true); add(secs, false, true); add(secs, false, false);
    }
    add(have.filter(k => k === "events" || k === "weather").slice(0, 1), false, false);
    return L;
  },
  markup(st, x, W, lv, mode){
    if (st === "sentence"){      // the day told as a short note: one sentence per part, the weather and events first
      const body = lv.secs.map(k => '<span data-sec="' + k + '">' + (lv.sub ? W[k].sf : W[k].ss) + '</span>').join(" ");
      const g = '<div class="bf-h"><div class="bf-g">' + esc(x.greet) + '.</div>' + (lv.date ? '<div class="bf-dt">' + esc(mode === "row" ? x.dateShort : x.date) + '</div>' : "") + '</div>';
      return '<div class="m-brief bs-sentence">' + g + '<div class="bf-ss"><div class="bf-p" data-keep>' + body + '</div></div></div>';
    }
    const P = (id, h) => '<span data-part="' + id + '">' + h + '</span>';
    const secs = lv.secs.map(k => {
      const w = W[k], glance = st === "glance";
      const big = glance && w.big !== "" ? '<div class="bf-v" data-keep>' + w.big + (w.unit || "") + '</div>' : '<div class="bf-v' + (glance ? " sm" : "") + '" data-keep>' + w.v + '</div>';
      const cap = lv.sub ? (glance ? w.cap : w.d) : "";
      return '<div class="bf-s" data-sec="' + k + '"><div class="bf-ic">' + w.ic + '</div><div class="bf-t"><div class="bf-l">' + esc(w.l) + '</div>' + big + (cap ? '<div class="bf-d">' + cap + '</div>' : "") + '</div></div>';
    }).join("");
    const head = '<div class="bf-h"><div class="bf-g">' + esc(x.greet) + '</div>' + (lv.date ? '<div class="bf-dt">' + esc(mode === "row" || st === "glance" ? x.dateShort : x.date) + '</div>' : "") + '</div>';
    return '<div class="m-brief bs-' + st + (mode === "row" ? " bf-row" : "") + '">' + head + '<div class="bf-ss">' + secs + '</div></div>';
  },
  render(el){
    const x = this.info(), W = this.words(x), st = slug(styleOf(this));
    const cs = getComputedStyle(el), px = k => parseFloat(cs[k]) || 0;      // a box frame's padding is not room for the text
    const w = el.clientWidth - px("paddingLeft") - px("paddingRight") || 520, h = el.clientHeight - px("paddingTop") - px("paddingBottom") || 260;
    const key = [st, JSON.stringify(x), w, h, FITGEN].join("|");
    if (el._bk === key && el.querySelector(".m-brief")) return;
    if (document.fonts && document.fonts.addEventListener && !el._bfl){      // a font arriving changes the text's width: draw again when it is here
      el._bfl = true; document.fonts.addEventListener("loadingdone", () => { const r = el.querySelector(".m-brief"); if (r && this.over(r)){ el._bk = null; render(this.id); } });      // only when something now sticks out, so this cannot loop
    }
    if (!Object.keys(W).length){
      el.innerHTML = '<div class="m-brief bs-' + st + '"><div class="bf-h"><div class="bf-g">' + esc(x.greet) + '</div><div class="bf-dt">' + esc(x.date) + '</div></div>' +
        '<div class="bf-d">' + esc(tr(STATE.noLoc ? "Set your location and connect a calendar in Setup" : "Loading…")) + '</div></div>';
      el._bk = key; return;
    }
    const lvls = this.levels(x);
    const tries = lvls.map(lv => {
      // the box's shape picks the arrangement before anything is fitted: a wide strip puts the parts side by side
      const n = lv.secs.length, row = n > 1 && w >= h * 1.9 && st !== "glance" && st !== "sentence";
      const cols = st !== "glance" ? 1 : n === 1 ? 1 : w >= h * 1.9 ? n : h >= w * 1.3 ? 1 : 2;
      el.innerHTML = this.markup(st, x, W, lv, row ? "row" : "col");
      const root = el.firstChild;
      root.style.width = w + "px"; root.style.height = h + "px"; root.style.setProperty("--cols", cols);
      const set = U => root.style.setProperty("--U", U.toFixed(1) + "px");
      let lo = 15, up = Math.min(h / 2.2, w / 6, 36);
      if (up < lo) up = lo;
      set(lo); if (this.over(root)) return {lv, U:0, row, cols};
      for (let i = 0; i < 10; i++){ const m = (lo + up) / 2; set(m); if (this.over(root)) up = m; else lo = m; }
      return {lv, U:lo, row, cols};
    });
    const top = Math.max(...tries.map(t => t.U));
    // the first level (the one with the most in it) whose type is comfortable to read: a briefing is worth more with more in it than with bigger letters
    const pick = tries.find(t => t.U > 0 && t.U >= Math.min(top * .8, 22)) || tries.find(t => t.U > 0) || tries[tries.length - 1];
    el.innerHTML = this.markup(st, x, W, pick.lv, pick.row ? "row" : "col");
    const root = el.firstChild;
    root.style.width = w + "px"; root.style.height = h + "px"; root.style.setProperty("--cols", pick.cols);
    root.style.setProperty("--U", Math.max(15, pick.U * .96).toFixed(1) + "px");      // a little slack, so a font that is a pixel taller on another machine still fits
    el._bk = key;
    clearTimeout(el._bre);      // an emoji or font that arrives just after the first draw: look again shortly, and draw again only if something sticks out
    el._bre = setTimeout(() => { const r = el.querySelector(".m-brief"); if (r && this.over(r)){ el._bk = null; render(this.id); } }, 150);
  }
});
