// Lists on the phone: tick, add, edit, assign, and keep working offline. Edits are applied here at once, queued with an opId,
// and sent when the phone can reach Countertop again; the server ignores an opId it has already applied, so a retry is safe.
const Q_KEY = "queue";
const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
let flushing = false, editing = null;
const newId = () => "op" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const readQueue = () => { try{ const q = JSON.parse(store.get(Q_KEY, "[]")); return Array.isArray(q) ? q : []; }catch(e){ return []; } };
const writeQueue = q => { store.set(Q_KEY, JSON.stringify(q.slice(-300))); renderWaiting(); };
const todayDow = () => (new Date().getDay() + 6) % 7;                // 0 = Monday, as the server counts
const dueToday = i => !i.dueDays || !i.dueDays.length || i.dueDays.includes(todayDow());
const memberOf = id => S.members.find(m => m.id === id) || null;

// the same rules the server applies, so the page can show a change before the server has heard of it
function applyOp(d, b){
  const items = d.items, it = items.find(i => i.id === b.id), clean = (v, n) => String(v == null ? "" : v).split(/\s+/).filter(Boolean).join(" ").slice(0, n);
  const setDone = (i, v) => { i.done = !!v; if (i.done && b.actor) i.doneBy = b.actor; else delete i.doneBy; };
  const fields = i => {
    ["qty","unit"].forEach(k => { if (k in b){ const v = clean(b[k], k === "qty" ? 12 : 16); if (v) i[k] = v; else delete i[k]; } });
    if ("assignee" in b){ if (b.assignee && memberOf(b.assignee)) i.assignee = b.assignee; else delete i.assignee; }
    if ("dueDays" in b){ const x = (b.dueDays || []).filter(n => Number.isInteger(n) && n >= 0 && n <= 6); if (x.length) i.dueDays = [...new Set(x)].sort(); else delete i.dueDays; }
  };
  switch (b.op){
    case "add": { const t = clean(b.text, 80);
      if (t && items.length < 80 && !items.some(i => i.id === b.clientItemId) && !items.some(i => i.text.toLowerCase() === t.toLowerCase() && !i.done)){
        const n = {id: b.clientItemId || newId(), text: t, done: false}; fields(n); items.push(n); } break; }
    case "toggle": if (it) setDone(it, !it.done); break;
    case "set_done": if (it) setDone(it, b.done === true); break;
    case "edit": if (it){ const t = clean(b.text, 80); if (t) it.text = t; fields(it); } break;
    case "set_assignee": if (it) fields(it); break;
    case "remove": d.items = items.filter(i => i.id !== b.id); break;
    case "reset": items.forEach(i => setDone(i, false)); break;
    case "clear_done": d.items = items.filter(i => !i.done); break;
    case "clear": d.items = []; break;
    case "note": d.note = String(b.text || "").trim().slice(0, 240); break;
  }
}

// ---------- the queue ----------
function renderWaiting(){
  const n = readQueue().length, b = $("waiting");
  b.hidden = !n;
  b.textContent = n + " waiting";
  $("discard").hidden = !n; $("discard").textContent = "Discard " + n + " unsent change" + (n === 1 ? "" : "s");
  b.setAttribute("aria-label", n + " change" + (n === 1 ? "" : "s") + " waiting to be sent. Tap to send them now");
}
const withQueued = (id, d) => { readQueue().filter(q => q.list === id).forEach(q => applyOp(d, q.body)); return d; };      // changes not sent yet stay visible
const edits = {};                                                    // list id -> how many changes were made here, to spot an answer that is already out of date
async function loadList(id){
  const n = edits[id];
  const d = await load("/notes?list=" + encodeURIComponent(id), "list-" + id);
  if (!d) return null;
  if (edits[id] !== n && S.listItems[id]) return S.listItems[id];    // changed while this was on its way; the answer to that change is newer
  S.listItems[id] = withQueued(id, d);
  return d;
}
async function flushQueue(){
  if (flushing) return;
  flushing = true;
  const fresh = {};
  try{
    for (;;){
      const q = readQueue(); if (!q.length) break;
      const first = q[0];
      let r;
      try{ r = await fetchFor(10000, "/notes", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(Object.assign({list: first.list}, first.body))}); }
      catch(e){ setOnline(false); break; }
      if (r.status >= 500){ setOnline(false); break; }
      setOnline(true);
      writeQueue(readQueue().filter(x => x.body.opId !== first.body.opId));
      if (r.ok){ try{ fresh[first.list] = await r.json(); }catch(e){} }
    }
  } finally { flushing = false; }
  Object.keys(fresh).forEach(id => {
    const d = fresh[id]; store.set("cache:list-" + id, JSON.stringify(d));
    S.listItems[id] = withQueued(id, d);
  });
  if (Object.keys(fresh).length && route()[0] === "lists") renderListBody();
  renderWaiting();
}
function send(listId, body){
  const d = S.listItems[listId]; if (!d || d.readonly) return;
  body = Object.assign({opId: newId()}, body);
  if (me()) body.actor = me().id;
  edits[listId] = (edits[listId] || 0) + 1;
  applyOp(d, body);
  store.set("cache:list-" + listId, JSON.stringify(d));
  writeQueue(readQueue().concat([{list: listId, body}]));
  renderListBody();
  flushQueue();
}
$("waiting").addEventListener("click", () => flushQueue());
$("discard").addEventListener("click", () => { writeQueue([]); $("sheet").close ? $("sheet").close() : $("sheet").removeAttribute("open"); refresh(); });

// ---------- the list page ----------
S.filter = "all";
function curListId(){ const [, arg] = route(); const ls = (S.lists && S.lists.lists) || []; return (ls.find(l => l.id === arg) || ls.find(l => l.id === (S.lists && S.lists.default)) || ls[0] || {}).id; }
function viewLists(){
  const ls = (S.lists && S.lists.lists) || [], id = curListId();
  if (!id) return {title:"Lists", sub:"", html:'<div class="card"><div class="empty">' + (S.loaded || S.lists ? "No lists yet. Add one in Controls → Setup → Lists." : "Loading…") + '</div></div>'};
  let h = '<div class="bar" role="tablist" aria-label="Lists">' + ls.map(l => '<a class="chip" data-lid="' + esc(l.id) + '" role="tab" href="#lists/' + esc(l.id) + '" aria-selected="' + (l.id === id) + '" aria-pressed="' + (l.id === id) + '" style="text-decoration:none;color:inherit">' + esc(l.name) +
    (l.total ? ' <span class="n">' + (l.daily ? (l.total - l.count) + "/" + l.total : l.count) + '</span>' : '') + '</a>').join("") + '</div>';
  h += '<form class="add" id="addform" autocomplete="off"><input id="additem" placeholder="Add an item" maxlength="80" enterkeyhint="done" aria-label="Add an item"><button class="btn">Add</button></form>';
  h += '<div id="lbody"></div><div id="lnote"></div>';
  const cur = ls.find(l => l.id === id);
  return {title:"Lists", sub:cur ? cur.name : "", html:h, after:async () => { if (!S.listItems[id]) await loadList(id); renderListBody(); }};
}
function itemRow(i, ro){
  const a = memberOf(i.assignee), by = i.doneBy && memberOf(i.doneBy);
  const q = [i.qty, i.unit].filter(Boolean).join(" ");
  return '<div class="li' + (i.done ? " done" : "") + '" data-id="' + esc(i.id) + '"><button type="button" class="tick" data-act="tick"' + (ro ? " disabled" : "") + ' aria-pressed="' + !!i.done + '"><span class="box" aria-hidden="true">' + (i.done ? "✓" : "") + '</span><span class="tx">' + esc(i.text) +
    (q ? '<span class="qty">' + esc(q) + '</span>' : '') + (i.done && by ? '<div class="sub">Done by ' + esc(by.name) + '</div>' : '') + '</span>' + (a ? badge(a) : '') + '</button>' +
    (ro ? '' : '<button type="button" class="edit" data-act="edit" aria-label="Edit ' + esc(i.text) + '">⋯</button>') + '</div>';
}
function renderListBody(){
  const box = $("lbody"); if (!box) return;
  const id = curListId(), d = S.listItems[id]; if (!d){ box.innerHTML = '<div class="card"><div class="empty">Loading…</div></div>'; return; }
  const ro = !!d.readonly;
  let items = d.items.slice().sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
  const f = ro || d.source === "reminders" ? "all" : S.filter === "me" ? (me() ? me().id : "all") : S.filter;      // a list kept elsewhere has no names to filter by
  if (f !== "all") items = items.filter(i => i.assignee === f);
  let h = "";
  if (S.members.length && !ro && d.source !== "reminders") h += '<div class="bar" role="group" aria-label="Show">' + [["all","Everyone"]].concat(S.members.map(m => [m.id, m.name])).map(([k, n]) =>
    '<button type="button" class="chip" data-act="filter" data-f="' + esc(k) + '" aria-pressed="' + (f === k) + '">' + esc(n) + '</button>').join("") + '</div>';
  const due = d.daily ? items.filter(dueToday) : items, later = d.daily ? items.filter(i => !dueToday(i)) : [];
  const done = d.items.filter(i => i.done).length;
  h += '<div class="sub" style="margin:4px 2px 8px">' + (d.daily ? done + " of " + d.items.length + " done · resets at midnight" : (d.items.length - done) + " left") + '</div>';
  h += '<div class="card">' + (due.length ? due.map(i => itemRow(i, ro)).join("") : '<div class="empty">' + (f !== "all" ? "Nothing here for them." : "Nothing on this list.") + '</div>') + '</div>';
  if (later.length) h += '<h2>Not today</h2><div class="card">' + later.map(i => itemRow(i, ro)).join("") + '</div>';
  if (ro) h += '<p class="reason">' + (d.source === "pushed" ? "This list is kept in another app, so it can only be changed there." : d.source === "url" ? "This list is read from the web, so it can only be changed where it's published." : "This list can't be changed from here.") + '</p>';
  else h += '<div class="tools"><button type="button" class="btn ghost" data-act="' + (d.daily ? "reset" : "clear_done") + '">' + (d.daily ? "Untick all" : "Clear checked") + '</button></div>';
  box.innerHTML = h;
  $("addform").hidden = ro;
  const lc = (S.lists.lists || []).find(x => x.id === id), chipEl = document.querySelector('.bar a[data-lid="' + id + '"]');
  if (lc && chipEl && d.items && !d.daily){ const left = d.items.filter(i => !i.done).length; let nn = chipEl.querySelector(".n"); if (!nn){ nn = document.createElement("span"); nn.className = "n"; chipEl.append(" ", nn); } nn.textContent = left; lc.count = left; }
  const n = $("lnote");
  if (!n.dataset.for || n.dataset.for !== id){
    n.dataset.for = id;
    n.innerHTML = ro ? "" : '<h2>Note on the dashboard</h2><textarea id="notetx" maxlength="240" aria-label="Note on the dashboard" placeholder="e.g. Dog has been fed"></textarea><div class="tools"><button type="button" class="btn ghost" data-act="clrnote">Remove</button><button type="button" class="btn" data-act="savenote">Show on dashboard</button></div>';
  }
  const tx = $("notetx"); if (tx && !tx.dataset.dirty && document.activeElement !== tx) tx.value = d.note || "";
}

// ---------- taps ----------
document.addEventListener("submit", e => {
  if (e.target.id !== "addform") return;
  e.preventDefault();
  const id = curListId(), inp = $("additem"), v = inp.value.trim(); if (!v || !id) return;
  const who = S.filter !== "all" && S.filter !== "me" ? S.filter : (S.filter === "me" && me() ? me().id : "");
  v.split(/\s*,\s*/).filter(Boolean).forEach(t => send(id, Object.assign({op:"add", text:t, clientItemId:newId()}, who ? {assignee:who} : {})));
  inp.value = ""; inp.focus();
});
$("main").addEventListener("input", e => { if (e.target.id === "notetx") e.target.dataset.dirty = "1"; });
$("main").addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const id = curListId(), d = S.listItems[id], act = b.dataset.act, row = b.closest(".li"), item = row && d && d.items.find(i => i.id === row.dataset.id);
  if (act === "tick" && item) send(id, {op:"set_done", id:item.id, done:!item.done});
  else if (act === "edit" && item) openEditor(id, item);
  else if (act === "filter"){ S.filter = b.dataset.f; renderListBody(); }
  else if (act === "reset" || act === "clear_done") send(id, {op:act});
  else if (act === "savenote"){ delete $("notetx").dataset.dirty; send(id, {op:"note", text:$("notetx").value}); }
  else if (act === "clrnote"){ delete $("notetx").dataset.dirty; $("notetx").value = ""; send(id, {op:"note", text:""}); }
});

// ---------- the editor ----------
function openEditor(listId, item){
  const d = S.listItems[listId];
  editing = {listId, id:item.id, assignee:item.assignee || "", days:(item.dueDays || []).slice()};
  $("edtext").value = item.text; $("edqty").value = item.qty || ""; $("edunit").value = item.unit || "";
  const rem = d.source === "reminders";                                // Apple Reminders keeps only the words and the tick, so offer just Remove
  $("edwho").hidden = rem || !S.members.length; $("eddays").hidden = !d.daily;
  $("edtext").readOnly = rem; $("edamount").hidden = rem; $("edsave").hidden = rem; $("edrem").hidden = !rem;
  drawEditorChips();
  const dlg = $("editor"); dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
  if (!rem) $("edtext").focus();
}
function drawEditorChips(){
  $("edpeople").innerHTML = [["", "No one"]].concat(S.members.map(m => [m.id, m.name])).map(([k, n]) => '<button type="button" class="chip" data-who="' + esc(k) + '" aria-pressed="' + (editing.assignee === k) + '">' + esc(n) + '</button>').join("");
  $("eddaychips").innerHTML = DAYS.map((n, i) => '<button type="button" class="chip" data-day="' + i + '" aria-pressed="' + editing.days.includes(i) + '">' + n + '</button>').join("");
}
const closeEditor = () => { const d = $("editor"); d.close ? d.close() : d.removeAttribute("open"); editing = null; };
$("editor").addEventListener("click", e => {
  if (!editing) return;
  const w = e.target.closest("[data-who]"), dy = e.target.closest("[data-day]");
  if (w){ editing.assignee = w.dataset.who; drawEditorChips(); }
  if (dy){ const n = +dy.dataset.day; editing.days = editing.days.includes(n) ? editing.days.filter(x => x !== n) : editing.days.concat([n]); drawEditorChips(); }
});
$("edcancel").addEventListener("click", closeEditor);
$("eddel").addEventListener("click", () => { const x = editing; closeEditor(); if (x) send(x.listId, {op:"remove", id:x.id}); });
$("edform").addEventListener("submit", e => {
  e.preventDefault(); const x = editing; if (!x || $("edsave").hidden) return;
  const body = {op:"edit", id:x.id, text:$("edtext").value, qty:$("edqty").value, unit:$("edunit").value, assignee:x.assignee};
  if (!$("eddays").hidden) body.dueDays = x.days;
  closeEditor(); send(x.listId, body);
});
