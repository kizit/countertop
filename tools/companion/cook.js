// Cook mode: one step at a time in big type, the amounts for how many are eating, timers that keep running if the phone
// sleeps or the page is reloaded, and the screen kept awake while cooking.
let wake = null;
const readTimers = () => { try{ const t = JSON.parse(store.get("timers", "[]")); return Array.isArray(t) ? t : []; }catch(e){ return []; } };
const writeTimers = t => { store.set("timers", JSON.stringify(t.slice(-12))); renderTimers(); };
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0"); };
const cookStep = id => Math.max(0, parseInt(store.get("cook:" + id, "0"), 10) || 0);

function startTimer(label, minutes, recipeId){
  const t = readTimers().filter(x => !(x.recipeId === recipeId && x.label === label && !x.done));
  t.push({id:newId(), label, recipeId, endsAt:Date.now() + minutes * 60000, done:false});
  writeTimers(t);
}
// phones only allow sound that a tap has unlocked, so the sound is made ready when a timer is started
let audio = null;
function readySound(){ try{ audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== "running") audio.resume(); }catch(e){} }
let ringing = false;
function ring(){
  if (ringing) return; ringing = true;
  try{ navigator.vibrate && navigator.vibrate([300, 150, 300, 150, 300]); }catch(e){}
  try{
    readySound(); const c = audio;
    [0, .35, .7].forEach(d => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = .2; o.connect(g); g.connect(c.destination); o.start(c.currentTime + d); o.stop(c.currentTime + d + .2); });
  }catch(e){}
  setTimeout(() => { ringing = false; }, 4000);
}
function renderTimers(){
  const box = $("timers"), now = Date.now(), t = readTimers();
  let rang = false;
  t.forEach(x => { if (!x.done && x.endsAt <= now){ x.done = true; x.fired = true; rang = true; } });
  if (rang){ store.set("timers", JSON.stringify(t)); ring(); }
  box.hidden = !t.length;
  box.innerHTML = t.map(x => x.done
    ? '<div class="tm done" role="alert"><span>⏲ ' + esc(x.label) + ': time\'s up</span><button type="button" data-tm="' + esc(x.id) + '">Dismiss</button></div>'
    : '<div class="tm"><span>⏲ ' + esc(x.label) + '</span><b>' + mmss(x.endsAt - now) + '</b><button type="button" data-tm="' + esc(x.id) + '" aria-label="Cancel timer ' + esc(x.label) + '">✕</button></div>').join("");
  document.body.classList.toggle("hastimers", !!t.length);
}
$("timers").addEventListener("click", e => { const b = e.target.closest("[data-tm]"); if (b) writeTimers(readTimers().filter(x => x.id !== b.dataset.tm)); });
setInterval(() => { if (readTimers().length) renderTimers(); }, 1000);
addEventListener("storage", renderTimers);

async function keepAwake(on){
  try{
    if (on && navigator.wakeLock && !wake){ wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); }
    else if (!on && wake){ await wake.release(); wake = null; }
  }catch(e){ wake = null; }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && route()[1] === "cook") keepAwake(true); });

function viewCook(id){
  const r = recipeById(id);
  if (!r){ keepAwake(false); return {title:"Recipe", sub:"", html:'<div class="card"><div class="empty">That recipe isn\'t here any more.</div></div>'}; }
  const n = r.steps.length, i = Math.min(cookStep(id), Math.max(0, n - 1)), s = r.steps[i];
  const k = ((S.serv || {})[id] || r.servings) / (r.servings || 1);
  keepAwake(true);
  let h = '<div class="cook"><div class="cookbar"><a class="btn ghost" href="#meals/recipe/' + esc(id) + '" data-exit="1" style="text-decoration:none;display:inline-flex;align-items:center">Done cooking</a>' +
    '<button type="button" class="btn ghost" data-act="cook-ings">Ingredients</button></div>';
  if (!n) h += '<div class="card"><div class="empty">This recipe has no steps yet. Add some by editing it.</div></div>';
  else {
    h += '<div class="sub" aria-live="polite">Step ' + (i + 1) + ' of ' + n + '</div><div class="dots" aria-hidden="true">' + r.steps.map((_, j) => '<i class="' + (j === i ? "on" : j < i ? "past" : "") + '"></i>').join("") + '</div>';
    h += '<p class="bigstep">' + esc(s.text) + '</p>';
    if (s.timerMinutes) h += '<button type="button" class="btn big" data-act="cook-timer" data-m="' + s.timerMinutes + '" data-l="' + esc("Step " + (i + 1)) + '">Start ' + s.timerMinutes + ' minute timer</button>';
    h += '<div class="cookbtns"><button type="button" class="btn ghost" data-act="cook-go" data-by="-1"' + (i === 0 ? " disabled" : "") + '>‹ Back</button>' +
      (i < n - 1 ? '<button type="button" class="btn" data-act="cook-go" data-by="1">Next ›</button>' : '<a class="btn" href="#meals/recipe/' + esc(id) + '" data-exit="1" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center">All done</a>') + '</div>';
  }
  h += '</div>';
  return {title:r.title, sub:"Cooking · " + ((S.serv || {})[id] || r.servings) + " servings", html:h, k};
}
document.addEventListener("click", e => {
  const x = e.target.closest("[data-exit]"); if (x) keepAwake(false);
  const b = e.target.closest("[data-act]"); if (!b || !b.closest("#main")) return;
  const id = route()[2];
  if (b.dataset.act === "cook-go"){ const r = recipeById(id); store.set("cook:" + id, String(Math.max(0, Math.min(r.steps.length - 1, cookStep(id) + (+b.dataset.by))))); draw(); scrollTo(0, 0); }
  else if (b.dataset.act === "cook-timer"){ readySound(); startTimer(b.dataset.l + " · " + (recipeById(id) || {}).title, +b.dataset.m, id); }
  else if (b.dataset.act === "cook-ings"){
    const r = recipeById(id), f = ((S.serv || {})[id] || r.servings) / (r.servings || 1);
    openPicker("Ingredients", '<div class="card">' + r.ingredients.map(i => '<div class="item"><span class="t">' + esc(ingLine(i, f)) + '</span></div>').join("") + '</div><div class="row"><button type="button" data-act="close-picker">Close</button></div>');
  }
});
