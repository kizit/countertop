// Countertop on your phone: Today, Calendar and Lists. Names are labels, not accounts (see Setup → People).
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const store = {
  get(k, d){ try{ const v = localStorage.getItem("ct." + k); return v == null ? d : v; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem("ct." + k, v); }catch(e){} }
};
const THEMES = [["warm","Warm"],["light","Light"],["dark","Dark"],["system","Automatic"]];
const TABS = {today:"Today", calendar:"Calendar", lists:"Lists"};
const S = {members:[], events:null, lists:null, listItems:{}, online:navigator.onLine};

// ---------- loading, with the last good copy kept for when the connection drops ----------
async function load(url, key){
  try{
    const r = await fetch(url, {cache:"no-store"});
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    store.set("cache:" + key, JSON.stringify(j));
    setOnline(true);
    return j;
  }catch(e){
    setOnline(false);
    try{ return JSON.parse(store.get("cache:" + key, "null")); }catch(x){ return null; }
  }
}
function setOnline(on){ S.online = on; $("offline").hidden = on; }
addEventListener("online", () => refresh());
addEventListener("offline", () => setOnline(false));

// ---------- who and look ----------
const me = () => S.members.find(m => m.id === store.get("me", "")) || null;
function applyTheme(){
  const t = store.get("theme", "system");
  document.documentElement.setAttribute("data-theme", THEMES.some(x => x[0] === t) ? t : "system");
  const bar = getComputedStyle(document.documentElement).getPropertyValue("--bar").trim();
  if (bar) $("themecolor").setAttribute("content", bar);
}
function badge(m){ return '<span class="av" style="' + (m && m.color ? "background:" + esc(m.color) : "") + '" aria-hidden="true">' + esc(m ? m.initial : "◐") + '</span>'; }
function renderMe(){
  const b = $("me"), m = me();
  b.hidden = false;
  b.innerHTML = badge(m) + '<span>' + esc(m ? m.name : "Appearance") + '</span>';
  b.setAttribute("aria-label", m ? "Using this phone as " + m.name + ". Change who or appearance" : "Appearance and who is using this phone");
}
function renderSheet(){
  $("people").innerHTML = S.members.length ? S.members.map(m =>
    '<button type="button" class="chip" data-me="' + esc(m.id) + '" aria-pressed="' + (store.get("me", "") === m.id) + '">' + badge(m) + esc(m.name) + '</button>').join("")
    : '<p class="hint">No one is set up yet. Add people in Controls → Setup → People.</p>';
  $("themes").innerHTML = THEMES.map(t => '<button type="button" class="chip" data-theme="' + t[0] + '" aria-pressed="' + (store.get("theme", "system") === t[0]) + '">' + t[1] + '</button>').join("");
}
$("me").addEventListener("click", () => { renderSheet(); $("sheet").showModal ? $("sheet").showModal() : $("sheet").setAttribute("open", ""); });
$("closesheet").addEventListener("click", () => $("sheet").close ? $("sheet").close() : $("sheet").removeAttribute("open"));
$("sheet").addEventListener("click", e => {
  const p = e.target.closest("[data-me]"), t = e.target.closest("[data-theme]");
  if (p){ store.set("me", store.get("me", "") === p.dataset.me ? "" : p.dataset.me); renderMe(); renderSheet(); }
  if (t){ store.set("theme", t.dataset.theme); applyTheme(); renderSheet(); }
});

// ---------- dates ----------
const pad = n => String(n).padStart(2, "0");
const dayKey = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parse = s => { const [d, t] = String(s).split("T"); const [y, m, dd] = d.split("-").map(Number); const [h, mi] = (t || "0:0").split(":").map(Number); return new Date(y, m - 1, dd, h || 0, mi || 0); };
const clock = d => d.toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});
function dayLabel(key){
  const t = new Date(), k0 = dayKey(t), k1 = dayKey(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1));
  if (key === k0) return "Today"; if (key === k1) return "Tomorrow";
  return parse(key).toLocaleDateString([], {weekday:"long", month:"short", day:"numeric"});
}
function eventsByDay(evs, days){
  const out = {}, now = new Date(), end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  (evs || []).forEach(e => {
    const s = parse(e.start); if (s >= end) return;
    const e2 = e.end ? parse(e.end) : null;
    if (!e.allDay && e2 && e2 < now) return;
    (out[dayKey(s)] = out[dayKey(s)] || []).push(e);
  });
  return out;
}
const evRow = e => '<div class="item"><span class="dot" style="' + (e.color ? "background:" + esc(e.color) : "") + '"></span><div class="t">' + esc(e.summary) +
  (e.location ? '<div class="s">' + esc(e.location) + '</div>' : "") + '</div><span class="when">' + (e.allDay ? "All day" : clock(parse(e.start))) + '</span></div>';

// ---------- the three tabs ----------
function greeting(){ const h = new Date().getHours(); const m = me(); return (h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening") + (m ? ", " + m.name : ""); }
function viewToday(){
  const days = eventsByDay(S.events && S.events.events, 1), today = days[dayKey(new Date())] || [];
  let h = '<h2>On the calendar today</h2><div class="card">' + (today.length ? today.map(evRow).join("") : '<div class="empty">' + (S.events ? "Nothing else on today." : "Calendar not available.") + '</div>') + '</div>';
  const ls = (S.lists && S.lists.lists) || [];
  h += '<h2>Lists</h2><div class="card">' + (ls.length ? ls.map(l => '<a class="item" href="#lists/' + esc(l.id) + '"><span class="t">' + esc(l.name) +
    '</span>' + (l.total ? '<span class="badge">' + (l.daily ? (l.total - l.count) + "/" + l.total : l.count) + '</span>' : '') + '</a>').join("") : '<div class="empty">No lists yet.</div>') + '</div>';
  return {title:greeting(), sub:new Date().toLocaleDateString([], {weekday:"long", month:"long", day:"numeric"}), html:h};
}
function viewCalendar(){
  const days = eventsByDay(S.events && S.events.events, 14), keys = Object.keys(days).sort();
  const errs = (S.events && S.events.errors) || [];
  let h = keys.length ? keys.map(k => '<h2>' + esc(dayLabel(k)) + '</h2><div class="card">' + days[k].map(evRow).join("") + '</div>').join("")
    : '<div class="card"><div class="empty">' + (S.events ? "Nothing coming up in the next two weeks." : "Calendar not available.") + '</div></div>';
  if (errs.length) h += '<p class="note">' + esc(errs.join(" · ")) + '</p>';
  return {title:"Calendar", sub:"Next two weeks", html:h};
}
function viewLists(id){
  const ls = (S.lists && S.lists.lists) || [], cur = ls.find(l => l.id === id) || ls.find(l => l.id === (S.lists && S.lists.default)) || ls[0];
  if (!cur) return {title:"Lists", sub:"", html:'<div class="card"><div class="empty">No lists yet.</div></div>'};
  const d = S.listItems[cur.id], items = d ? d.items : [];
  let h = '<div class="card">' + ls.map(l => '<a class="item" href="#lists/' + esc(l.id) + '"' + (l.id === cur.id ? ' aria-current="true"' : '') + '><span class="t">' +
    esc(l.name) + '</span>' + (l.id === cur.id ? '<span class="s">open</span>' : '') + '</a>').join("") + '</div>';
  h += '<h2>' + esc(cur.name) + '</h2><div class="card">' + (items.length ? items.map(i => '<div class="item"><span class="t"' + (i.done ? ' style="text-decoration:line-through;color:var(--faint)"' : '') + '>' + esc(i.text) + '</span></div>').join("") : '<div class="empty">Nothing on this list.</div>') + '</div>';
  h += '<p class="note">Editing lists from this page is coming in the next update. For now, use the List tile or Controls.</p>';
  return {title:"Lists", sub:cur.name, html:h, want:cur.id};
}

// ---------- routing ----------
function route(){ const [t, arg] = (location.hash || "#today").slice(1).split("/"); return [TABS[t] ? t : "today", decodeURIComponent(arg || "")]; }
async function draw(){
  const [tab, arg] = route();
  let v = tab === "calendar" ? viewCalendar() : tab === "lists" ? viewLists(arg) : viewToday();
  $("title").textContent = v.title; $("sub").textContent = v.sub || ""; $("main").innerHTML = v.html;
  document.title = v.title + " · Countertop";
  document.querySelectorAll("nav button").forEach(b => b.toggleAttribute("aria-current", false) || (b.dataset.tab === tab && b.setAttribute("aria-current", "page")));
  if (tab === "lists" && v.want && !S.listItems[v.want]){
    const d = await load("/notes?list=" + encodeURIComponent(v.want), "list-" + v.want);
    if (d){ S.listItems[v.want] = d; if (route()[0] === "lists") draw(); }
  }
}
document.querySelector("nav").addEventListener("click", e => { const b = e.target.closest("button[data-tab]"); if (b){ location.hash = "#" + b.dataset.tab; $("main").focus(); } });
addEventListener("hashchange", () => { draw(); scrollTo(0, 0); });
async function refresh(){
  const [m, ev, ls] = await Promise.all([load("/members", "members"), load("/events?month=1", "events"), load("/lists", "lists")]);
  S.members = (m && m.members) || []; S.events = ev; S.lists = ls; S.listItems = {};
  if (store.get("me", "") && !me()) store.set("me", "");
  renderMe(); draw();
}
applyTheme(); renderMe(); draw(); refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 60e3);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
