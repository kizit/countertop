// Household calendar on the phone: add, change and delete events, with repeats and single days changed or skipped.
// Events from calendar links stay read-only; only the ones made here can be changed.
const REPEATS = [["", "Doesn't repeat"], ["daily", "Every day"], ["weekly", "Every week"], ["monthly", "Every month"], ["yearly", "Every year"]];
const hcalEvent = id => ((S.hcal && S.hcal.events) || []).find(e => e.id === id);
const addDays = (iso, n) => { const d = parse(iso); d.setDate(d.getDate() + n); return dayKey(d); };
const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
let evForm = null;

function openEventEditor(base, inst){
  // base: the stored event (or null for a new one); inst: the occurrence tapped (or null)
  const today = dayKey(new Date());
  // an all-day event over several days is listed once per day; first and last are the whole of it
  if (inst && inst.first) inst = Object.assign({}, inst, {start:inst.first, end:inst.last});
  const s = inst ? inst.start : (base ? base.start : today + "T09:00"), e = inst ? inst.end : (base ? base.end : null);
  const allDay = inst ? !!inst.allDay : (base ? !!base.allDay : false);
  const sd = s.slice(0, 10), st = allDay ? "09:00" : s.slice(11, 16), ed = e ? e.slice(0, 10) : sd, et = e && !allDay ? e.slice(11, 16) : (allDay ? "10:00" : addHour(st));
  const rep = (base && base.repeat) || {};
  evForm = {base, inst, days:(rep.byDay || []).slice()};
  openPicker(base ? "Edit event" : "New event",
    '<form id="evform"><label class="fld">Title<input name="title" maxlength="120" required value="' + esc(inst ? inst.summary : "") + '"></label>' +
    '<label class="fld chk"><input type="checkbox" name="allDay"' + (allDay ? " checked" : "") + '> All day</label>' +
    '<div class="two"><label class="fld">Starts<input type="date" name="sd" required value="' + sd + '"></label><label class="fld tm-f">Time<input type="time" name="st" value="' + st + '"></label></div>' +
    '<div class="two"><label class="fld">Ends<input type="date" name="ed" value="' + ed + '"></label><label class="fld tm-f">Time<input type="time" name="et" value="' + et + '"></label></div>' +
    '<label class="fld">Repeats<select name="freq">' + REPEATS.map(([k, n]) => '<option value="' + k + '"' + ((rep.freq || "") === k ? " selected" : "") + '>' + n + '</option>').join("") + '</select></label>' +
    '<div class="fld" id="evdays" hidden><span>On</span><div class="chips" id="evdaychips"></div></div>' +
    '<label class="fld" id="evuntil" hidden>Until (optional)<input type="date" name="until" value="' + esc(rep.until || "") + '"></label>' +
    '<label class="fld">Where<input name="location" maxlength="120" value="' + esc(inst ? inst.location || "" : "") + '"></label>' +
    '<div class="row split">' + (base ? '<button type="button" class="ghost danger" data-act="ev-delete">Delete</button>' : '<span></span>') + '<span><button type="button" class="ghost" data-act="close-picker">Cancel</button><button type="submit">Save</button></span></div></form>');
  evForm.start = evStart();
  evFormSync(); drawEvDays();
}
const evStart = () => { const f = $("evform").elements; return f.sd.value ? parse(f.sd.value + "T" + (f.allDay.checked ? "00:00" : f.st.value || "09:00")) : null; };
function moveEnd(){                       // a new start takes the end along with it, so an event keeps its length
  const f = $("evform").elements, was = evForm.start, now = evStart(); if (!was || !now) return;
  const e = f.ed.value ? parse(f.ed.value + "T" + (f.allDay.checked ? "00:00" : f.et.value || "10:00")) : now;
  if (f.allDay.checked) f.ed.value = addDays(f.ed.value || f.sd.value, Math.round((now - was) / 864e5));
  else { const n = new Date(e.getTime() + (now - was)); f.ed.value = dayKey(n); f.et.value = pad(n.getHours()) + ":" + pad(n.getMinutes()); }
  evForm.start = now;
}
function addHour(t){ const [h, m] = t.split(":").map(Number); return String((h + 1) % 24).padStart(2, "0") + ":" + String(m).padStart(2, "0"); }
function drawEvDays(){ const box = $("evdaychips"); if (box) box.innerHTML = DAYS.map((n, i) => '<button type="button" class="chip" data-evday="' + i + '" aria-pressed="' + evForm.days.includes(i) + '">' + n + '</button>').join(""); }
function evFormSync(){
  const f = $("evform"); if (!f) return;
  const ad = f.elements.allDay.checked, fr = f.elements.freq.value;
  f.querySelectorAll(".tm-f").forEach(el => { el.hidden = ad; });
  $("evdays").hidden = fr !== "weekly"; $("evuntil").hidden = !fr;
}
function readEvForm(){
  const f = $("evform").elements, ad = f.allDay.checked, fr = f.freq.value;
  const sd = f.sd.value, ed = f.ed.value || sd;
  return {title:f.title.value, allDay:ad, start:ad ? sd : sd + "T" + (f.st.value || "09:00"), end:ad ? (ed !== sd ? ed : null) : ed + "T" + (f.et.value || f.st.value || "10:00"),
    location:f.location.value, repeat:fr ? Object.assign({freq:fr}, evForm.base && evForm.base.repeat && evForm.base.repeat.freq === fr && evForm.base.repeat.interval > 1 ? {interval:evForm.base.repeat.interval} : {}, fr === "weekly" && evForm.days.length ? {byDay:evForm.days} : {}, f.until.value ? {until:f.until.value} : {}) : null, sd};
}
function askScope(title, choices){
  return new Promise(res => {
    openPicker(title, '<div class="card">' + choices.map(([k, n]) => '<button type="button" class="item rowbtn" data-scope="' + k + '"><span class="t">' + esc(n) + '</span></button>').join("") + '</div><div class="row"><button type="button" class="ghost" data-scope="">Cancel</button></div>');
    $("pickerbody").onclick = e => { const b = e.target.closest("[data-scope]"); if (!b) return; $("pickerbody").onclick = null; res(b.dataset.scope || null); };
  });
}
async function saveEvent(){
  const x = evForm, ev = readEvForm(), form = $("evform"), title = $("pickertitle").textContent, body = {title:ev.title, allDay:ev.allDay, start:ev.start, end:ev.end, location:ev.location, repeat:ev.repeat};
  if (ev.end && ev.end < ev.start) return toast("The end can't be before the start.");
  if (!x.base){ if (await post("/household-calendar", {op:"add", event:body})) done("Added."); return; }
  let scope = "series";
  if (x.base.repeat){ scope = await askScope("Change which events?", [["this", "Only this day"], ["series", "All of them"]]); if (!scope){ closePicker(); return; } }
  if (scope === "this") body.repeat = null;
  else if (x.inst){                                      // the form shows this day; the series moves by the same amount
    const shift = dayDiff(x.inst.start.slice(0, 10), ev.sd), len = ev.end && !ev.allDay ? dayDiff(ev.sd, ev.end.slice(0, 10)) : 0;
    const bd = addDays(x.base.start.slice(0, 10), shift);
    body.start = ev.allDay ? bd : bd + "T" + ev.start.slice(11);
    body.end = ev.allDay ? (ev.end ? addDays(bd, dayDiff(ev.sd, ev.end)) : null) : (ev.end ? addDays(bd, len) + "T" + ev.end.slice(11) : null);
  }
  if (await post("/household-calendar", {op:"update", id:x.base.id, scope, occ:x.inst ? x.inst.occ : undefined, event:body})) done("Saved.");
  else backToForm(form, title);
}
async function deleteEvent(){
  const x = evForm, form = $("evform"), title = $("pickertitle").textContent; let scope = "series";
  if (x.base.repeat){ scope = await askScope("Delete which events?", [["this", "Only this day"], ["series", "All of them"]]); if (!scope){ closePicker(); return; } }
  if (await post("/household-calendar", {op:"delete", id:x.base.id, scope, occ:x.inst ? x.inst.occ : undefined})) done("Deleted.");
  else backToForm(form, title);
}
// it didn't save: show the form again with what was typed, instead of a question that was already answered
function backToForm(form, title){ if (!form.isConnected){ $("pickertitle").textContent = title; $("pickerbody").replaceChildren(form); } }
async function done(msg){ closePicker(); S.hcal = await load("/household-calendar", "hcal"); await refreshEvents(); toast(msg); }
async function refreshEvents(){ S.events = await load("/events?month=1", "events", 45000); draw(); }

document.addEventListener("submit", e => { if (e.target.id === "evform"){ e.preventDefault(); saveEvent(); } });
document.addEventListener("change", e => { if (!e.target.closest("#evform")) return; if (e.target.name === "sd" || e.target.name === "st") moveEnd(); if (e.target.name === "allDay") evForm.start = evStart(); evFormSync(); });
document.addEventListener("click", e => {
  const dy = e.target.closest("[data-evday]");
  if (dy && evForm){ const n = +dy.dataset.evday; evForm.days = evForm.days.includes(n) ? evForm.days.filter(x => x !== n) : evForm.days.concat([n]); drawEvDays(); return; }
  const b = e.target.closest("[data-act]"); if (!b || !(b.closest("#main") || b.closest("#picker"))) return;
  if (b.dataset.act === "ev-new") openEventEditor(null, null);
  else if (b.dataset.act === "ev-edit"){
    const base = hcalEvent(b.dataset.eid); if (!base) return toast("That event is no longer here.");
    const inst = ((S.events && S.events.events) || []).find(x => x.eid === b.dataset.eid && x.occ === b.dataset.occ && (x.start === b.dataset.start || !b.dataset.start));
    openEventEditor(base, inst || null);
  }
  else if (b.dataset.act === "ev-delete") deleteEvent();
});
