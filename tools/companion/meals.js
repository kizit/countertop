// Meals on the phone: this week's plan, saved recipes (scaled to how many are eating), ideas to save, and adding what's missing to a list.
const GLYPHS = [[.125,"⅛"],[.25,"¼"],[1/3,"⅓"],[.375,"⅜"],[.5,"½"],[.625,"⅝"],[2/3,"⅔"],[.75,"¾"],[.875,"⅞"]];
function fmtQty(n){
  if (n == null || !isFinite(n)) return "";
  let w = Math.floor(n + 1e-6), f = n - w;
  if (f < .06) return String(w || (n > 0 ? "" : 0)) || "";
  if (f > .94) return String(w + 1);
  const g = GLYPHS.reduce((a, b) => Math.abs(b[0] - f) < Math.abs(a[0] - f) ? b : a);
  if (Math.abs(g[0] - f) > .04) return String(Math.round(n * 10) / 10);
  return (w ? String(w) : "") + g[1];
}
const PLURAL = ["cup","clove","can","slice","stick","bunch","pint","quart","package","jar","head"];
const unitFor = (u, q) => u && q != null && q > 1.001 && PLURAL.includes(u) ? u + "s" : u;
const ingLine = (i, k) => [i.qty != null ? fmtQty(i.qty * k) : "", unitFor(i.unit, i.qty != null ? i.qty * k : null), i.name].filter(Boolean).join(" ") + (i.note ? ", " + i.note : "");
const recipeById = id => ((S.recipes && S.recipes.recipes) || []).find(r => r.id === id);
const planFor = d => (S.plan && S.plan.plan && S.plan.plan[d]) || null;
const planName = p => p ? (p.recipeId ? ((recipeById(p.recipeId) || {}).title || "A saved recipe") : p.title) : "";
// an open dialog covers the rest of the page, so the message goes inside it
function toast(t){ const el = $("toast"); (document.querySelector("dialog[open]") || document.body).append(el); el.textContent = t; el.hidden = !t; clearTimeout(toast.t); if (t) toast.t = setTimeout(() => { el.hidden = true; }, 5000); }
async function post(url, body){
  try{
    const r = await fetchFor(15000, url, {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(body)});
    const j = await r.json().catch(() => ({}));
    if (!r.ok){ toast(j.error || "That didn't save."); return null; }
    setOnline(true); return j;
  }catch(e){ setOnline(false); toast("You're offline. This can be saved once you're back."); return null; }
}
async function loadMeals(){
  const [r, p] = await Promise.all([load("/recipes", "recipes"), load("/mealplan", "plan")]);
  S.recipes = r; S.plan = p;
}

// ---------- views ----------
function subTabs(sub){
  return '<div class="bar" role="group" aria-label="Meals">' + [["plan","Plan"],["recipes","Recipes"],["ideas","Ideas"]].map(([k, n]) =>
    '<a class="chip" href="#meals/' + k + '" aria-pressed="' + (sub === k) + '" style="text-decoration:none;color:inherit">' + n + '</a>').join("") + '</div>';
}
function viewMeals(){
  const [, sub, id] = route();
  if (sub === "recipe") return viewRecipe(id);
  if (sub === "cook") return viewCook(id);
  const s = ["plan","recipes","ideas"].includes(sub) ? sub : "plan";
  let h = subTabs(s), after = null;
  if (s === "plan"){
    const rows = [];
    for (let i = 0; i < 7; i++){
      const d = new Date(); d.setDate(d.getDate() + i); const k = dayKey(d), p = planFor(k);
      rows.push('<button type="button" class="item rowbtn" data-act="plan-day" data-d="' + k + '"><span class="when">' + esc(i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString([], {weekday:"short"})) + '</span><span class="t">' +
        (p ? esc(planName(p)) : '<span class="s">Not planned</span>') + '</span><span class="s">' + (p ? "Change" : "Plan") + '</span></button>');
    }
    h += '<div class="card">' + rows.join("") + '</div>';
  } else if (s === "recipes"){
    const rs = ((S.recipes && S.recipes.recipes) || []).slice().sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0) || a.title.localeCompare(b.title));
    h += '<div class="tools" style="margin-top:0"><button type="button" class="btn" data-act="new-recipe">New recipe</button></div>';
    if (rs.length > 6) h += '<input id="rsearch" type="search" placeholder="Search recipes" aria-label="Search recipes" style="margin-top:10px">';
    h += '<h2>Saved recipes</h2><div class="card" id="rlist"></div>';
    after = () => drawRecipeList(rs);
    if (rs.length > 6) setTimeout(() => { const el = $("rsearch"); if (el) el.addEventListener("input", () => drawRecipeList(rs)); }, 0);
  } else {
    h += '<div id="ideas"><div class="card"><div class="empty">Loading ideas…</div></div></div>';
    after = loadIdeas;
  }
  return {title:"Meals", sub:s === "plan" ? "This week" : s === "recipes" ? "Your recipes" : "Ideas for tonight", html:h, after};
}
function drawRecipeList(rs){
  const q = ($("rsearch") ? $("rsearch").value : "").trim().toLowerCase(), box = $("rlist"); if (!box) return;
  const list = q ? rs.filter(r => (r.title + " " + r.tags.join(" ")).toLowerCase().includes(q)) : rs;
  box.innerHTML = list.length ? list.map(r => '<a class="item" href="#meals/recipe/' + esc(r.id) + '"><span class="t">' + (r.favorite ? "★ " : "") + esc(r.title) +
    '<div class="s">' + esc([r.servings + " servings", (r.prepMinutes + r.cookMinutes) ? (r.prepMinutes + r.cookMinutes) + " min" : ""].filter(Boolean).join(" · ")) + '</div></span></a>').join("")
    : '<div class="empty">' + (rs.length ? "No recipe matches that." : "No saved recipes yet. Make one, or save one from Ideas.") + '</div>';
}
async function loadIdeas(){
  const j = await load("/meals?meal=dinner", "ideas"), box = $("ideas"); if (!box || route()[1] !== "ideas") return;
  const ideas = (j && j.ideas) || [];
  box.innerHTML = ideas.length ? '<div class="card">' + ideas.map((x, n) => '<div class="item"><span class="t">' + esc(x.title) + '<div class="s">' + esc([x.cat, x.area, x.why].filter(Boolean).join(" · ")) +
    '</div></span><button type="button" class="btn ghost" data-act="save-idea" data-n="' + n + '">Save</button></div>').join("") + '</div>'
    : '<div class="card"><div class="empty">' + esc((j && j.error) || (S.online ? "No ideas right now." : "Ideas need a connection.")) + '</div></div>';
  S.ideas = ideas;
}
function viewRecipe(id){
  const r = recipeById(id);
  if (!r) return {title:"Recipe", sub:"", html:'<div class="card"><div class="empty">That recipe isn\'t here any more. <a href="#meals/recipes">Back to recipes</a></div></div>'};
  const k = (S.serv || {})[id] || r.servings;
  const f = k / (r.servings || 1);
  let h = '<div class="tools" style="margin-top:0"><a class="btn ghost" href="#meals/recipes" style="display:inline-flex;align-items:center;text-decoration:none">‹ Recipes</a></div>';
  h += '<div class="serv"><span>Servings</span><button type="button" class="chip" data-act="serv" data-by="-1" aria-label="Fewer servings">−</button><b aria-live="polite">' + k + '</b><button type="button" class="chip" data-act="serv" data-by="1" aria-label="More servings">+</button></div>';
  h += '<h2>Ingredients</h2><div class="card">' + (r.ingredients.length ? r.ingredients.map(i => '<div class="item"><span class="t">' + esc(ingLine(i, f)) + '</span></div>').join("") : '<div class="empty">No ingredients yet.</div>') + '</div>';
  h += '<h2>Steps</h2><div class="card">' + (r.steps.length ? r.steps.map((s, n) => '<div class="item" style="align-items:flex-start"><b style="min-width:24px">' + (n + 1) + '</b><span class="t">' + esc(s.text) + (s.timerMinutes ? '<div class="s">⏲ ' + s.timerMinutes + ' min</div>' : '') + '</span></div>').join("") : '<div class="empty">No steps yet.</div>') + '</div>';
  h += '<div class="tools"><a class="btn" href="#meals/cook/' + esc(id) + '" style="text-decoration:none;display:inline-flex;align-items:center">Start cooking</a><button type="button" class="btn ghost" data-act="add-missing" data-id="' + esc(id) + '">Add to a list</button><button type="button" class="btn ghost" data-act="plan-it" data-id="' + esc(id) + '">Plan it</button></div>';
  h += '<div class="tools"><button type="button" class="btn ghost" data-act="fav" data-id="' + esc(id) + '">' + (r.favorite ? "★ Favorite" : "☆ Favorite") + '</button><button type="button" class="btn ghost" data-act="edit-recipe" data-id="' + esc(id) + '">Edit</button>' +
    '<button type="button" class="btn ghost danger" data-act="del-recipe" data-id="' + esc(id) + '">Delete</button></div>';
  if (r.link || r.source) h += '<p class="reason">' + (r.source ? "From " + esc(r.source) + ". " : "") + (r.link ? '<a href="' + esc(r.link) + '" target="_blank" rel="noopener noreferrer">Original recipe</a>' : "") + '</p>';
  const meta = [r.prepMinutes ? "Prep " + r.prepMinutes + " min" : "", r.cookMinutes ? "Cook " + r.cookMinutes + " min" : "", r.tags.join(", ")].filter(Boolean).join(" · ");
  return {title:r.title, sub:meta, html:h};
}

// ---------- dialogs ----------
const picker = () => $("picker");
function openPicker(title, html){ $("pickertitle").textContent = title; $("pickerbody").innerHTML = html; const d = picker(); if (!d.open) d.showModal ? d.showModal() : d.setAttribute("open", ""); }
const closePicker = () => { const d = picker(); d.close ? d.close() : d.removeAttribute("open"); };
function dayChoices(act, extra){
  let h = '<div class="card">';
  for (let i = 0; i < 7; i++){ const d = new Date(); d.setDate(d.getDate() + i); const k = dayKey(d);
    h += '<button type="button" class="item rowbtn" data-act="' + act + '" data-d="' + k + '" ' + (extra || "") + '><span class="when">' + esc(i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString([], {weekday:"short"})) + '</span><span class="t">' + (planFor(k) ? esc(planName(planFor(k))) : '<span class="s">Not planned</span>') + '</span></button>'; }
  return h + '</div>';
}
function openPlanDay(day){
  const rs = (S.recipes && S.recipes.recipes) || [];
  openPicker(dayLabel(day), '<div class="fld">Write what\'s planned<input id="plantitle" maxlength="120" autocomplete="off" value="' + esc((planFor(day) && planFor(day).title) || "") + '"></div><div class="row split"><button type="button" class="ghost danger" data-act="plan-clear" data-d="' + day + '">Clear day</button><button type="button" data-act="plan-text" data-d="' + day + '">Save</button></div>' +
    (rs.length ? '<h2>Or pick a recipe</h2><div class="card">' + rs.map(r => '<button type="button" class="item rowbtn" data-act="plan-pick" data-d="' + day + '" data-id="' + esc(r.id) + '"><span class="t">' + esc(r.title) + '</span></button>').join("") + '</div>' : ''));
}
function openRecipeEditor(r){
  r = r || {servings:4, ingredients:[], steps:[], tags:[]};
  openPicker(r.id ? "Edit recipe" : "New recipe", '<form id="rform" data-id="' + esc(r.id || "") + '"><label class="fld">Title<input name="title" maxlength="120" required value="' + esc(r.title || "") + '"></label>' +
    '<div class="two"><label class="fld">Servings<input name="servings" inputmode="numeric" value="' + esc(r.servings || 4) + '"></label><label class="fld">Tags (commas)<input name="tags" value="' + esc((r.tags || []).join(", ")) + '"></label></div>' +
    '<div class="two"><label class="fld">Prep minutes<input name="prepMinutes" inputmode="numeric" value="' + esc(r.prepMinutes || "") + '"></label><label class="fld">Cook minutes<input name="cookMinutes" inputmode="numeric" value="' + esc(r.cookMinutes || "") + '"></label></div>' +
    '<label class="fld">Ingredients, one per line<textarea name="ingredients" rows="6" placeholder="2 lb chicken thighs, bone-in">' + esc((r.ingredients || []).map(i => i.originalText).join("\n")) + '</textarea></label>' +
    '<label class="fld">Steps, one per line<textarea name="steps" rows="6">' + esc((r.steps || []).map(s => s.text).join("\n")) + '</textarea></label>' +
    '<div class="row split"><button type="button" class="ghost" data-act="close-picker">Cancel</button><button type="submit">Save</button></div></form>');
}
function listChoices(rid){
  const ls = ((S.lists && S.lists.lists) || []).filter(l => !l.readonly && !l.daily);
  if (!ls.length) return toast("There's no list here that can be added to.");
  if (ls.length === 1) return addMissing(rid, ls[0].id);
  openPicker("Add to which list?", '<div class="card">' + ls.map(l => '<button type="button" class="item rowbtn" data-act="add-to" data-l="' + esc(l.id) + '" data-id="' + esc(rid) + '"><span class="t">' + esc(l.name) + '</span></button>').join("") + '</div>');
}
const words = s => String(s).toLowerCase().match(/[a-z0-9\u00c0-\uffff]+/g) || [];
function sameFood(a, b){            // whole words only: "salt" is not "unsalted butter"
  const x = words(a), y = words(b); if (!x.length || !y.length) return false;
  const has = (big, small) => { for (let i = 0; i + small.length <= big.length; i++) if (small.every((w, j) => big[i + j] === w)) return true; return false; };
  return has(x, y) || has(y, x);
}
async function addMissing(rid, listId){
  closePicker();
  const r = recipeById(rid); if (!r) return;
  const d = S.listItems[listId] || await loadList(listId);
  if (!d || d.readonly) return toast("That list can't be changed from here.");
  const f = ((S.serv || {})[rid] || r.servings) / (r.servings || 1);
  let added = 0, raised = 0, have = 0;
  r.ingredients.forEach(i => {
    const name = i.name.toLowerCase(), need = i.qty != null ? Math.round(i.qty * f * 100) / 100 : null;
    const rem = d.source === "reminders";                 // Reminders has no amounts, so they go in the words
    const hit = d.items.find(x => !x.done && sameFood(x.text, name));
    if (hit){
      const hq = parseFloat(hit.qty);
      if (!rem && need != null && isFinite(hq) && (hit.unit || "") === (i.unit || "") && hq < need){ send(listId, {op:"edit", id:hit.id, qty:String(need)}); raised++; }
      else have++;
    } else { send(listId, Object.assign({op:"add", text:rem ? ingLine(Object.assign({}, i, {note:""}), f) : i.name, clientItemId:newId()}, !rem && need != null ? {qty:String(need)} : {}, !rem && i.unit ? {unit:i.unit} : {})); added++; }
  });
  toast([added ? "Added " + added : "", raised ? "raised " + raised : "", have ? have + " already on your list" : ""].filter(Boolean).join(", ").replace(/^./, c => c.toUpperCase()) + ".");
}

// ---------- taps ----------
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b || !(b.closest("#main") || b.closest("#picker"))) return;
  const a = b.dataset.act, id = b.dataset.id, day = b.dataset.d;
  if (a === "plan-day") openPlanDay(day);
  else if (a === "plan-pick"){ if (await post("/mealplan", {op:"set", date:day, recipeId:id})){ closePicker(); await loadMeals(); draw(); } }
  else if (a === "plan-text"){ const t = $("plantitle").value.trim(); if (t && await post("/mealplan", {op:"set", date:day, title:t})){ closePicker(); await loadMeals(); draw(); } }
  else if (a === "plan-clear"){ if (await post("/mealplan", {op:"clear", date:day})){ closePicker(); await loadMeals(); draw(); } }
  else if (a === "plan-it") openPicker("Plan it for", dayChoices("plan-set", 'data-id="' + esc(id) + '"'));
  else if (a === "plan-set"){ if (await post("/mealplan", {op:"set", date:day, recipeId:id})){ closePicker(); await loadMeals(); toast("Planned for " + dayLabel(day).toLowerCase() + "."); draw(); } }
  else if (a === "new-recipe") openRecipeEditor();
  else if (a === "edit-recipe") openRecipeEditor(recipeById(id));
  else if (a === "close-picker") closePicker();
  else if (a === "serv"){ const r = recipeById(route()[2]); if (r){ S.serv = S.serv || {}; S.serv[r.id] = Math.max(1, Math.min(200, ((S.serv[r.id] || r.servings) + (+b.dataset.by)))); draw(); } }
  else if (a === "fav"){ const r = recipeById(id); if (r && await post("/recipes", {op:"favorite", id, favorite:!r.favorite})){ await loadMeals(); draw(); } }
  else if (a === "del-recipe"){
    if (b.dataset.sure){ if (await post("/recipes", {op:"delete", id})){ await loadMeals(); location.hash = "#meals/recipes"; } }
    else { b.dataset.sure = "1"; b.textContent = "Really delete?"; }
  }
  else if (a === "add-missing") listChoices(id);
  else if (a === "add-to") addMissing(id, b.dataset.l);
  else if (a === "save-idea"){
    const x = (S.ideas || [])[+b.dataset.n]; if (!x) return;
    const j = await post("/recipes", {op:"save", recipe:{title:x.title, servings:4, ingredients:(x.ingredients || []).map(p => [p[0], p[1]].filter(Boolean).join(" ")), steps:x.steps, link:x.link, source:x.credit}});
    if (j){ S.recipes = j; b.textContent = "Saved ✓"; b.disabled = true; }
  }
});
document.addEventListener("submit", async e => {
  if (e.target.id !== "rform") return;
  e.preventDefault();
  const f = new FormData(e.target), id = e.target.dataset.id;
  const rec = {}; f.forEach((v, k) => { rec[k] = v; });
  const j = await post("/recipes", id ? {op:"save", id, recipe:rec} : {op:"save", recipe:rec});
  if (j){ S.recipes = j; closePicker(); const mine = id || j.recipes.slice().sort((a, b) => b.updated - a.updated)[0].id; location.hash = "#meals/recipe/" + mine; draw(); }
});
