/* ---------- pages: every page is boxes on a 48x32 grid; a box holds one tile, or several that take turns ----------
   A page has one set of boxes with two arrangements. Landscape is the box's x, y, w, h on 48x32. Portrait is s.p on a
   32x48 grid (the same cells turned on their side) once someone arranges the page for portrait; until then portrait is
   worked out from landscape. A box with no room in one of them is left off that screen (s.loff, s.p.off). */
const U = 2, LC = 24 * U, LR = 16 * U;     // sizes below are written in 24x16 units and scaled by U
// the gap between boxes follows the theme's Spacing (Compact, Normal, Roomy); the editor places boxes with it so it matches the screen
/* The gaps and page margins are written in pixels at 1920x1080. On a smaller screen (an Echo Show 5 is 960x480) they shrink with it,
   so the 32 rows (48 in portrait) still have room: --gs is 1 up to a 1920x1080 screen and smaller below it. */
function screenScale(){
  const w = innerWidth, h = innerHeight, s = Math.min(1, Math.max(w, h) / 1920, Math.min(w, h) / 1080);
  document.documentElement.style.setProperty("--gs", s < 1 ? s.toFixed(4) : "1");
}
screenScale(); addEventListener("resize", screenScale);
// the gap between boxes as drawn (the grid's own computed gap, so the editor agrees with the screen whatever the theme and screen size)
function gapPx(){
  const g = document.querySelector(".cgrid"), v = g && parseFloat(getComputedStyle(g).rowGap);
  return v >= 0 ? v : THEMELIB.spacing(typeof THEMEV === "undefined" ? null : THEMEV).gap * (parseFloat(document.documentElement.style.getPropertyValue("--gs")) || 1);
}
const PC = LR, PR = LC;
let GC = LC, GR = LR;                                // the grid being edited (32x48 while the editor shows portrait)
const dims = o => o === "p" ? [PC, PR] : [LC, LR];
// which arrangement is showing: the screen's shape, which Screen orientation in Settings sets on a turned Echo
function ori(){ return EDIT.on ? EDIT.ori : PORTQ.matches ? "p" : "l"; }
const portOwn = pg => (pg.slots || []).some(s => s.p);
function slotPage(s){ return pgItems().find(p => (p.slots || []).includes(s)); }
// where box s sits in arrangement o ("l" or "p"), or null when it isn't on that screen
function geo(s, o, pg){
  if (o !== "p") return s.loff ? null : s;
  if (s.p) return s.p.off ? null : s.p;
  pg = pg || slotPage(s);
  return pg && portSeed(pg)[s.id] || null;
}
// portrait places for boxes that have none yet: the whole page from landscape (in rows, like a portrait screen
// arranges it), or, on a page arranged for portrait, a free spot for a box added since
function portSeed(pg){
  const S = pg.slots || [];
  const sig = JSON.stringify(S.map(s => [s.id, s.x, s.y, s.w, s.h, s.loff ? 1 : 0, s.p || 0, smods(s)]));
  if (pg._seed && pg._seed.sig === sig) return pg._seed.m;
  const m = {};
  if (!portOwn(pg)){
    const rows = portraitRows(S.filter(s => !s.loff), () => true, true), tot = rows.reduce((a, r) => a + r.height, 0);
    let acc = 0, y = 0;
    for (const r of rows){
      acc += r.height; const y1 = Math.round(acc / tot * PR), n = r.boxes.length;
      if (y1 > y) r.boxes.forEach((b, i) => { m[b.id] = {x:i * PC / n, y, w:PC / n, h:y1 - y}; });
      y = y1;
    }
  } else {
    const taken = S.filter(s => s.p && !s.p.off).map(s => s.p);
    for (const t of S) if (!t.p){ const R = spotFree(taken, [t.w, t.h].concat(bmin(t)), "p"); if (R){ m[t.id] = R; taken.push(R); } }
  }
  Object.defineProperty(pg, "_seed", {value:{sig, m}, writable:true, configurable:true});
  return m;
}
// the first free place, top-left first, for a box of this size [w, h, minW, minH], shrinking down to its smallest
function spotFree(taken, size, o){
  const [C, R] = dims(o), [dw, dh, mw, mh] = size, sizes = [];
  for (let w = Math.min(dw, C); w >= Math.min(mw, C); w -= U) for (let h = Math.min(dh, R); h >= Math.min(mh, R); h -= U) sizes.push([w, h]);
  sizes.push([Math.min(mw, C), Math.min(mh, R)]);
  sizes.sort((a, b) => b[0] * b[1] - a[0] * a[1]);
  for (const [w, h] of sizes) for (let y = 0; y + h <= R; y++) for (let x = 0; x + w <= C; x++){ const r = {x, y, w, h}; if (!taken.some(t => hits(t, r))) return r; }
  return null;
}
const xU = o => { for (const k in o) o[k] = o[k].map(v => Array.isArray(v) ? v.map(n => n * U) : v * U); return o; };
const PAGE_TEMPLATES = xU({
  "Top row + two columns": [[0, 0, 24, 4], [0, 4, 14, 12], [14, 4, 10, 12]],
  "Big + side stack": [[0, 0, 16, 16], [16, 0, 8, 8], [16, 8, 8, 8]],
  "Four squares": [[0, 0, 12, 8], [12, 0, 12, 8], [0, 8, 12, 8], [12, 8, 12, 8]],
  "Blank": []
});

function pgItems(){
  const P = CFG && CFG.pages; if (!P) return [];
  P.settings = P.settings || {};
  const items = P.settings.items = P.settings.items || [];
  for (const p of items) if (p.cols !== LC){        // pages made on an older, coarser grid (12x8, then 24x16)
    const f = LC / (p.cols || 12);
    (p.slots || []).forEach(s => { s.x *= f; s.y *= f; s.w *= f; s.h *= f; });
    p.cols = LC;
  }
  return items;
}
function mainGrid(){
  const L = pgItems(); let m = L.find(p => p.id === "main");
  if (!m && CFG && CFG.pages){ m = {id:"main", name:"Main", on:true, cols:LC, slots:[]}; L.unshift(m); }
  return m || null;
}
// the night page is built in like Main: it takes over the screen between the night hours
function nightGrid(){
  const L = pgItems(); let n = L.find(p => p.id === "night");
  if (!n && CFG && CFG.pages && !SOLO){ n = {id:"night", name:"Night", on:true, cols:LC, slots:[]}; L.push(n); }
  return n || null;
}
function cpages(){ return pgItems().filter(p => p.id !== "main" && p.id !== "night"); }
function cpage(id){ return pgItems().find(p => p.id === id); }
function gridOf(name){ return name === "main" ? mainGrid() : name === "night" ? nightGrid() : name && name.startsWith("c:") ? cpage(name.slice(2)) : null; }
function pgKey(p){ return p.id === "main" || p.id === "night" ? p.id : "c:" + p.id; }
function pageName(p){ return p.id === "main" ? "Main" : p.id === "night" ? "Night" : p.name; }
function boxOf(id){ for (const p of pgItems()) for (const s of p.slots || []) if (smods(s).includes(id)) return {p, s}; return null; }
// a box holds a list of tiles: s.mod is the first, s.more the rest
function smods(s){ return [s.mod].concat(s.more || []).filter(Boolean); }
function setSmods(s, L){ s.mod = L[0] || null; if (L.length > 1) s.more = L.slice(1); else delete s.more; }
const live = s => smods(s).filter(id => MODULES[id]);
function bmin(s){ const L = live(s); return L.length ? [Math.max(...L.map(id => tsize(id)[2])), Math.max(...L.map(id => tsize(id)[3]))] : [1, 1]; }
function boxName(s){ const L = live(s); return !L.length ? "Empty box" : L.length === 1 ? titleOf(L[0]) : L.map(titleOf).join(" / "); }
function newPage(tpl){
  const items = pgItems(), id = "p" + Date.now().toString(36);
  const pg = {id, name:"Page " + (cpages().length + 2), on:true, back:0, cols:LC,
    slots:(PAGE_TEMPLATES[tpl] || PAGE_TEMPLATES["Top row + two columns"]).map((r, i) => ({id:"s" + i + id, x:r[0], y:r[1], w:r[2], h:r[3], mod:null}))};
  items.push(pg);
  return pg;
}
// tiles without a card (clock, weather now) keep their big type, and shrink as a whole only when they don't fit
// their box: a box can lose its empty space without the text changing. The zoom is the largest that fits; it is
// searched for, not worked out from one measurement, because text that wraps at full size unwraps when zoomed out.
// The answer is kept until the box, the text or the fonts change (the clock redraws every second).
let FITGEN = 0;
const FITMIN = 0.55;       // the smallest a tile without a card shrinks to (it was 0.3, too small to read from across a room)
// A tile marks its main content data-keep (a number, a value, the times): the fitter shrinks and drops everything else
// first. A tile marks a decoration data-deco (a blurred backdrop that bleeds past the card): it never counts when fitting.
// A tile's own CSS can use .mini (a box too small for its normal layout) and data-room (see cardFit).
const KEEP = "[data-keep]";
const isKeep = c => c.matches(KEEP) || !!c.querySelector(KEEP);
function decoOff(el){
  const D = [...el.querySelectorAll("[data-deco]")];
  D.forEach(d => { d._dd = d.style.display; d.style.display = "none"; });
  return () => D.forEach(d => { d.style.display = d._dd || ""; });
}
// a box inside the tile that hides its own overflow (a sensor's body, a note's text) can hold text that is cut while the
// tile as a whole looks fitted: the first such box with something cut, or null
function clippedInside(el){
  for (const c of el.querySelectorAll("*")){
    if (c.scrollHeight <= c.clientHeight + 1 || !c.clientHeight || c.dataset.clamp || c.closest("[data-deco]") || c instanceof SVGElement) continue;
    const o = getComputedStyle(c).overflowY;
    if (o === "hidden" || o === "clip") return c;
  }
  return null;
}
// a theme's font arrives after the first draw and changes how tall lines are: fit every tile again with it
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => {
  FITGEN++;
  requestAnimationFrame(() => {
    document.querySelectorAll(".slot > .card").forEach(el => { if (!el.hidden && !(MODULES[el.dataset.mod] || {}).noFit) cardFit(el); });
    document.querySelectorAll(".slot > .dzhost").forEach(el => { const m = MODULES[el.dataset.mod]; if (m && !el.hidden && designed(m)) designRender(el, m); });
  });
});
function slotFit(el, m){
  if (m.card) return;
  if (el.querySelector(":scope > .dz")){ el.style.zoom = ""; el._fit = null; return; }      // a design fits itself (designRender)
  const box = el.parentNode, bw = box.clientWidth, bh = box.clientHeight;
  const sig = bw + "x" + bh + "|" + FITGEN + "|" + el.textContent + "|" + el.firstElementChild?.className + "|" + el.firstElementChild?.style.cssText;
  if (el._fit && el._fit.sig === sig){ el.style.zoom = el._fit.z; return; }
  const back = decoOff(el);
  el.classList.remove("mini");
  const fits = z => { el.style.zoom = z === 1 ? "" : z.toFixed(3); return el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1; };      // same units, zoomed or not
  let z = 1;
  if (!fits(1)){
    // shrinking is for a few percent, not a stand-in for a small layout: a box that needs less than FITMIN of the size
    // gets the tile's own .mini look (its CSS decides what that means) before it shrinks any further
    let lo = FITMIN, hi = 1;
    if (!fits(lo)){ el.classList.add("mini"); if (fits(1)) lo = hi = 1; }
    if (lo < hi && fits(lo)) for (let i = 0; i < 7; i++){ const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
    z = lo;
  }
  back();
  el.style.zoom = z === 1 ? "" : z.toFixed(3);
  el._fit = {sig, z:el.style.zoom};
}
// card tiles never show a half-cut line or row: whatever doesn't fit is dropped whole, and a paragraph is cut at its
// last full line with "…" (no scrolling on a wall display). Runs after each render and whenever the box changes size.
// Text size: the box's own setting (s.ts, 1 = normal) is the start; if the tile doesn't fit, its text shrinks in
// steps to 70% of that before anything is dropped. Narrow tiles (.tight) stack two-column rows.
const TSZ = [["Small", 0.85], ["Normal", 1], ["Large", 1.2], ["Huge", 1.45]];
function cardFit(el){
  el.querySelectorAll(".cut").forEach(e => e.classList.remove("cut"));
  el.querySelectorAll("[data-clamp]").forEach(e => { e.style.webkitLineClamp = ""; e.style.display = ""; e.removeAttribute("data-clamp"); });
  el.querySelectorAll(KEEP).forEach(e => { e.style.zoom = ""; });
  const restore = decoOff(el);
  roomFor(el);      // first: a tile's CSS reacts to data-room, so the fit below must see the box's current room, not the last fit's
  try{ cardFit1(el); }finally{ restore(); }
  growValue(el);
}
// what extra space a tile has, for its own CSS: data-room holds "wide" (twice as wide as tall), "tall" and/or "big"
// (twice its usual area), and the classes ad-wide, ad-tall and ad-big say the same; --room is the area as a multiple of its usual area. A tile with grow:"value" also gets its
// main value (data-keep) enlarged while everything still fits. Blank space is fine where there is nothing more to show.
function roomFor(el){
  const m = MODULES[el.dataset.mod] || {}, d = m.size || [12, 8], W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
  const r = (W * H) / (innerWidth * innerHeight) / (d[0] * d[1] / (LC * LR)), room = DRAWLIB.shape(W, H, r);
  el.dataset.room = room.join(" ");
  ["wide", "tall", "big"].forEach(k => el.classList.toggle("ad-" + k, room.includes(k)));      // the same marks as classes, so a style's CSS can use either (docs/tile-api.md)
  el.style.setProperty("--room", r.toFixed(2));
}
// a tile with grow:"value" gets its main value enlarged while everything still fits (after the fit, which decides what stays)
function growValue(el){
  const m = MODULES[el.dataset.mod] || {}, d = m.size || [12, 8], W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
  const r = (W * H) / (innerWidth * innerHeight) / (d[0] * d[1] / (LC * LR));
  if (m.grow !== "value" || r < 1.3 || el.querySelector(".cut")) return;
  const K = el.querySelector(KEEP); if (!K) return;
  const ok = () => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1 && !clippedInside(el);
  const back = decoOff(el);
  let lo = 1, hi = Math.min(2.4, Math.sqrt(r));
  K.style.zoom = hi.toFixed(3);
  if (ok()) lo = hi; else for (let i = 0; i < 6; i++){ const mid = (lo + hi) / 2; K.style.zoom = mid.toFixed(3); if (ok()) lo = mid; else hi = mid; }
  K.style.zoom = lo === 1 ? "" : lo.toFixed(3);
  back();
}
function cardFit1(el){
  const m = MODULES[el.dataset.mod] || {};
  const sl = el.parentNode && el.parentNode.dataset && slotById(el.parentNode.dataset.slot), base = (sl && +sl.ts) || 1;
  el.classList.toggle("tight", el.clientWidth / base < (m.tight || 460));
  const K0 = [...el.children], zoom = z => K0.forEach(c => { c.style.zoom = z === 1 ? "" : z.toFixed(3); });
  const trunc = () => [...el.querySelectorAll(".li .s, .g .o")].some(c => c.scrollWidth > c.clientWidth + 1 && getComputedStyle(c).textOverflow === "ellipsis");
  const over = () => el.scrollHeight > el.clientHeight + 1 || !!clippedInside(el);
  let z = base; zoom(z);
  while (z > base * 0.72 && (over() || z > base * 0.86 && el.classList.contains("tight") && trunc())){ z -= base * 0.07; zoom(z); }
  const hasKeep = !!el.querySelector(KEEP);
  // what may not be dropped: the main content (data-keep) and what holds it; without a marker, the first thing in the tile
  const prot = (c, i, first) => hasKeep ? isKeep(c) : first && i === 0;
  const R = el.getBoundingClientRect(), k = R.height / el.offsetHeight || 1;
  const limit = R.bottom - parseFloat(getComputedStyle(el).paddingBottom) * k + 1;
  const kids = n => [...n.children].filter(c => { const st = getComputedStyle(c); return st.position !== "absolute" && st.position !== "fixed" && st.display !== "none" && c.getBoundingClientRect().height > 0; });
  const rows = (n, K) => K.length > 1 && K.some(c => c.getBoundingClientRect().top >= K[0].getBoundingClientRect().bottom - 1);
  const clamp = (c, lines) => { c.dataset.clamp = 1; c.style.display = "-webkit-box"; c.style.webkitBoxOrient = "vertical"; c.style.overflow = "hidden"; c.style.webkitLineClamp = lines; };
  const walk = (n, first) => {
    const K = kids(n);
    K.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      if (r.bottom <= limit) return;
      if (r.top >= limit - 4 && !prot(c, i, first)){ c.classList.add("cut"); return; }
      const CK = kids(c);
      if (rows(c, CK)){         // a list or section: drop what doesn't fit; a heading left with nothing under it goes too
        walk(c, false);
        const left = CK.filter(x => !x.classList.contains("cut"));
        if (!prot(c, i, first) && (!left.length || left.length === 1 && !left[0].children.length && left[0].textContent.length < 40)) c.classList.add("cut");
        return;
      }
      const st = getComputedStyle(c), lh = parseFloat(st.lineHeight) * k || parseFloat(st.fontSize) * 1.3 * k;
      const lines = Math.floor((limit - r.top) / lh);
      if (!CK.length || c.textContent.length > 60 && lines >= 1){
        if (lines >= 1){ clamp(c, lines); return; }
      }
      if (!prot(c, i, first)) c.classList.add("cut");
    });
    const vis = K.filter(x => !x.classList.contains("cut")), last = vis[vis.length - 1];      // a label whose content was all dropped
    if (last && vis.length < K.length && K.indexOf(last) < K.length - 1 && !prot(last, K.indexOf(last), first) && !last.children.length && last.textContent.length < 40) last.classList.add("cut");
  };
  if (el.scrollHeight > el.clientHeight + 1) walk(el, true);
  // the main content pushed past the bottom by things above it: they go too, from the top (the title first), whole
  for (let n = 0; hasKeep && n < 12; n++){
    const K = [...el.querySelectorAll(KEEP)].filter(x => getComputedStyle(x).display !== "none"), low = K.find(x => x.getBoundingClientRect().bottom > limit + 1);
    const before = low && kids(el).find(c => !isKeep(c) && !c.classList.contains("cut") && c.compareDocumentPosition(low) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (!before) break;
    before.classList.add("cut");
  }
  // text cut inside a box that hides its own overflow: show whole lines with "…" instead; a box of other things that
  // doesn't hold the main content goes whole. The main content itself is never taken out.
  for (let n = 0, c; n < 8 && (c = clippedInside(el)); n++){
    if (!c.children.length){
      const st = getComputedStyle(c), lh = parseFloat(st.lineHeight) * k || parseFloat(st.fontSize) * 1.3 * k, lines = Math.floor(c.clientHeight * k / lh);
      if (lines >= 1) clamp(c, lines); else if (!c.matches(KEEP)) c.classList.add("cut"); else break;
    } else if (!isKeep(c)) c.classList.add("cut");
    else break;
  }
}
const FITOBS = typeof ResizeObserver === "function" ? new ResizeObserver(E => E.forEach(e => { for (const el of e.target.children) if (el.classList.contains("card") && !el.hidden && !(MODULES[el.dataset.mod] || {}).noFit) cardFit(el); })) : null;
const NARROW = 7 * U * 40;    // a box this narrow (in pixels on a 1920x1080 screen, or 1080x1920) or narrower gets the compact look
// a tile type can say where its own compact look starts (narrow:px in the same units); a box holding several tiles
// gets the compact look when any of them wants it
const narrowAt = s => Math.max(...live(s).map(id => (MODULES[id] || {}).narrow || NARROW), live(s).length ? 0 : NARROW);
function placeSlot(d, s, pg){
  const o = ori(), r = geo(s, o, pg);
  d.classList.toggle("off", !r);
  if (!r) return;
  d.style.setProperty("--slot-col", (r.x + 1) + " / span " + r.w); d.style.setProperty("--slot-row", (r.y + 1) + " / span " + r.h);
  const n = r.w * (o === "p" ? Math.min(innerWidth, innerHeight) / PC : Math.max(innerWidth, innerHeight) / LC) <= narrowAt(s);
  if (d.classList.contains("narrow") !== n){ d.classList.toggle("narrow", n); if (d.isConnected) live(s).forEach(id => render(id)); } }
function portraitRows(slots, showing, all){
  const boxes = slots.filter(s => (all || live(s).length) && showing(s)).sort((a, b) => a.y - b.y || a.x - b.x);
  const rows = [];
  for (const box of boxes){
    const types = live(box).map(id => MODULES[id].type);
    const week = types.includes("week");
    const wide = box.w > LC / 2 || week || types.includes("month");
    const height = week ? 12 : Math.max(5, Math.min(box.h, 12));
    const last = rows[rows.length - 1], first = last && last.boxes[0];
    // Pair neighboring boxes from the same band. A wide box starts its own row.
    if (!wide && last && !last.wide && last.boxes.length === 1 && box.y < first.y + first.h){
      last.boxes.push(box);
      last.boxes.sort((a, b) => a.x - b.x);       // a box that starts a little higher can still sit on the right
      last.height = Math.max(last.height, height);
    } else rows.push({boxes:[box], wide, height});
  }
  return rows;
}
function gridEl(sec, pg){
  const g = document.createElement("div"); g.className = "cgrid"; sec.appendChild(g);
  const SLOT = {}, boxes = new Map(), slots = pg.slots || [];
  for (const sl of slots){
    const d = document.createElement("div"); d.className = "slot"; d.dataset.slot = sl.id;
    if (FITOBS) FITOBS.observe(d);
    placeSlot(d, sl, pg); boxLook(d, sl); g.appendChild(d);
    boxes.set(sl, d);
    const L = live(sl);
    L.forEach(id => { SLOT[id] = d; });
    if (!L.length) d.classList.add("empty");
    if (L.length > 1){ d.classList.add("stack"); if (sl.mode === "ctx") d.classList.add("ctxbox"); stackNav(d, sl, L); }
  }
  g._slots = slots; g._boxes = boxes; g._pg = pg;
  g.classList.toggle("pflow", !portOwn(pg));          // not arranged for portrait: a portrait screen puts its boxes in rows
  portraitFlow(g);
  return SLOT;
}
// Portrait: a box with nothing to show right now (say, radar waiting for rain) gives its row to the others
function slotShowing(d){
  return EDIT.on || d.classList.contains("ctxbox") || !d.querySelector(":scope > [data-mod]") ||
    [...d.children].some(c => c.dataset.mod && !c.hidden && !c.classList.contains("stk-off"));
}
function portraitFlow(g){
  if (!g || !g._boxes) return;
  const key = g._slots.map(s => slotShowing(g._boxes.get(s)) ? 1 : 0).join("");
  if (g._flow === key) return;
  g._flow = key;
  const rows = portraitRows(g._slots, s => slotShowing(g._boxes.get(s)));
  for (const [s, d] of g._boxes) d.classList.toggle("idle", !slotShowing(d));
  g.style.setProperty("--portrait-rows", rows.map(r => "minmax(0," + r.height + "fr)").join(" "));
  rows.forEach(({boxes: row}, y) => row.forEach((box, x) => {
    const style = g._boxes.get(box).style;
    style.setProperty("--portrait-col", row.length === 1 ? "1 / -1" : String(x + 1));
    style.setProperty("--portrait-row", y + 1);
  }));
}
// the box's own frame look (appearance: surface, edge, title, padding, align, tint, accent), set on the box so every tile in a stack shares it
// and a tile taking its turn changes nothing (tools/shared/boxlook.js). A box with none follows the theme, exactly as before.
function boxLook(d, s){
  const o = BOXLOOK.apply(d, s.appearance, THEMEV, {input:smods(s).some(id => ["list", "daily"].includes((MODULES[id] || {}).type))}), sig = JSON.stringify([o.vars, o.attrs]);
  // a look that changes under tiles already drawn (a theme switch, an edit) changes the room they have: fit them again
  if (d._ap !== undefined && d._ap !== sig) for (const el of d.children){
    const m = MODULES[el.dataset.mod]; if (!m || el.hidden) continue;
    if (m.card){ if (!m.noFit) cardFit(el); } else { el._fit = null; slotFit(el, m); }
  }
  d._ap = sig;
}
function boxLookAll(){ document.querySelectorAll(".slot[data-slot]").forEach(d => { const s = slotById(d.dataset.slot); if (s) boxLook(d, s); }); }
function slotById(id){ for (const p of pgItems()) for (const s of p.slots || []) if (s.id === id) return s; return null; }
// Tiles in one box take turns. A tile with nothing to show (has() false) skips its turn; a tile whose
// "take over" setting is on and that matters right now (urgent()) keeps the box until it doesn't.
const STKPICK = {};          // box id -> {id, until}: a tile picked by tapping the dots stays up for one turn
// What the selector needs to know about a box beyond its tiles: its mode, primary and flagged tiles. A box that takes turns
// (the default, and every box from before context boxes) passes none of it, and a tile flagged "only when active or
// scheduled" is then simply left out of the turns. d is the box's element, which keeps its settling memory (stack.js, ctxSelect).
function stackBox(s, d){
  const o = {rest:Array.isArray(s.rest) && s.rest.length ? s.rest : undefined};
  if (s.mode === "ctx"){ o.mode = "ctx"; o.primary = s.primary; o.signal = tileSignal; if (d) o.state = d._stk || (d._stk = {}); }
  else if (d) o.turn = d._turn || (d._turn = {});    // which tile this interval's turn settled on, so a change in who has something to show waits for the next one
  return o;
}
function stackPick(s, ids){
  return stackSelect(Object.assign({ids, every:s.every, now:Date.now(), editing:EDIT.on, editTile:EDIT.sel === s.id ? EDIT.tile : null,
    manual:STKPICK[s.id], has:tileHas, urgent:tileUrgent}, stackBox(s))).id;
}
// A box is left alone while someone is using it: a finger on it, a scroll, a field with the cursor or unsent text in it,
// a "tap again" question waiting for its answer. Neither the timed turns nor "take over" swap the tile under them
// (tools/dash/interaction.js says what counts and when each one ends). A tap on the dots still switches at once.
const stackBusy = (d, ids) => !!uixBoxHold(d, ids);
function stackTick(){
  document.querySelectorAll(".slot.stack").forEach(d => {
    const s = slotById(d.dataset.slot); if (!s) return;
    const ids = live(s).filter(id => MOUNTED[id] && MOUNTED[id].parentNode === d);
    const r = stackSelect(Object.assign({ids, every:s.every, now:Date.now(), editing:EDIT.on, editTile:EDIT.sel === s.id ? EDIT.tile : null,
      manual:STKPICK[s.id], has:tileHas, urgent:tileUrgent, current:d._cur, busy:() => stackBusy(d, ids), pass:d._pass}, stackBox(s, d)));
    const cur = r.id;
    d.dataset.why = r.why; d.dataset.live = r.live ? "1" : ""; d.classList.toggle("stk-alert", !!r.alert);
    if (d._cur !== cur || d._cur === undefined){
      const old = d._cur; d._cur = cur;
      ids.forEach(id => MOUNTED[id].classList.toggle("stk-off", id !== cur));
      const oe = old && MOUNTED[old];
      if (oe && oe._shownT && old !== cur){ oe._shownT = 0; const m = MODULES[old]; if (m && m.hide) try{ m.hide(oe); }catch(e){} }
      if (cur) render(cur);           // drawn fresh when its turn comes
      portraitFlow(d.closest(".cgrid"));
    }
    const dots = d.querySelector(".stkdots");
    if (dots) [...dots.children].forEach(x => { const on = x.dataset.id === cur; x.classList.toggle("on", on); x.firstChild.classList.toggle("on", on); if (on) x.setAttribute("aria-current", "true"); else x.removeAttribute("aria-current"); x.tabIndex = on || (!cur && x === dots.firstChild) ? 0 : -1; });
    stackChip(d, s, ids, r);
  });
}
// ---- navigation: one small control at the top right of a box with several tiles
// At rest only the dots show (one button per tile, 44 px to touch, arrow keys move between tiles); a box too narrow for them
// shows one compact "2/3" button instead. Touching or focusing it reveals a pill: the tile showing (a menu button that lists every
// tile) and, while a pick is held, an Auto button with the countdown. The pill fades, and is taken out of the tab order, when
// nobody is using it. A takeover reveals it by itself and is announced politely for screen readers. No swipe: it would fight
// the page gestures. The look is the theme's own type and corners on a surface of fixed contrast (light or dark), so it
// reads the same over any box appearance.
const stkName = id => (MODULES[id] && MODULES[id].name) || id;
const stkIds = d => { const s = slotById(d.dataset.slot); return s ? live(s).filter(id => MOUNTED[id] && MOUNTED[id].parentNode === d) : []; };
const stkTrig = d => d.classList.contains("stk-compact") ? d.querySelector(".stkmore") : d.querySelector(".stkname-b");
const stkClock = t => Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
function stackNav(d, sl, L){
  const nav = document.createElement("div"); nav.className = "stknav";
  const dots = document.createElement("div"); dots.className = "stkdots"; dots.setAttribute("role", "group"); dots.setAttribute("aria-label", tr("Tiles in this box"));
  dots.innerHTML = L.map(id => '<button type="button" class="stkd" data-id="' + esc(id) + '" aria-label="' + esc(stkName(id)) + '" tabindex="-1"><i></i></button>').join("");
  const more = document.createElement("button"); more.type = "button"; more.className = "stkmore"; more.setAttribute("aria-haspopup", "true"); more.setAttribute("aria-expanded", "false"); more.innerHTML = '<span class="stkcnt"></span>';
  const hold = document.createElement("button"); hold.type = "button"; hold.className = "stkhold"; hold.hidden = true; hold.innerHTML = '<span class="stkt"></span>';
  const pill = document.createElement("div"); pill.className = "stkpill";
  pill.innerHTML = '<button type="button" class="stkname-b" aria-haspopup="true" aria-expanded="false"><b class="stkal" hidden></b><span class="stknm"></span><span class="stkcar" aria-hidden="true">▾</span></button>' +
    '<span class="stkwhy"></span><button type="button" class="stkauto-b" hidden><span>' + esc(tr("Auto")) + '</span> <span class="stkt"></span></button>';
  nav.append(dots, more, hold, pill);
  const list = document.createElement("div"); list.className = "stklist"; list.setAttribute("role", "group"); list.setAttribute("aria-label", tr("Tiles in this box")); list.hidden = true;
  const sr = document.createElement("div"); sr.className = "stk-sr"; sr.setAttribute("aria-live", "polite"); sr.setAttribute("role", "status");
  d.append(nav, list, sr);
  pill.inert = true;
  const idle = () => { d._chipAt = Date.now() + 4000; if (d.classList.contains("stk-listopen")) d._listUntil = Date.now() + 20000; stackTick(); };
  const pick = id => { if (EDIT.on) return; stackHold(d, id); idle(); };
  const step = n => { const ids = stkIds(d); if (ids.length < 2) return; const i = ids.indexOf(d._cur); const id = ids[(i + n + ids.length) % ids.length]; pick(id); return id; };
  dots.addEventListener("click", e => {
    if (EDIT.on) return; e.stopPropagation();
    const b = e.target.closest && e.target.closest(".stkd");
    if (b) pick(b.dataset.id); else { stackNext(d); idle(); }
  });
  // arrows step through the tiles from the dots, the menu button and the compact button; focus follows on the dots
  nav.addEventListener("keydown", e => {
    if (EDIT.on) return;
    const k = e.key, fwd = k === "ArrowRight" || k === "ArrowDown", back = k === "ArrowLeft" || k === "ArrowUp";
    if ((fwd || back) && !e.target.closest(".stkauto-b")){
      e.preventDefault(); const id = step(fwd ? 1 : -1);
      if (id && e.target.closest(".stkdots")){ const b = dots.querySelector('[data-id="' + id + '"]'); if (b) b.focus(); }
    } else if (k === "Escape"){ stackList(d, false); d._chipAt = 0; stackTick(); }
  });
  nav.addEventListener("focusin", () => { d._chipAt = Date.now() + 4000; stackTick(); });
  nav.addEventListener("click", e => {
    e.stopPropagation();
    if (e.target.closest(".stkauto-b")){ stackAuto(d); idle(); }
    else if (e.target.closest(".stkname-b, .stkmore")) stackList(d, list.hidden);
    else if (e.target.closest(".stkhold")) idle();      // the small countdown of a held pick opens the controls again
  });
  list.addEventListener("click", e => {
    e.stopPropagation();
    if (e.target.closest(".stkmenu-auto")){ stackAuto(d); stackList(d, false); idle(); return; }
    const b = e.target.closest("button[data-id]"); if (b){ stackList(d, false); pick(b.dataset.id); const t = stkTrig(d); if (t) t.focus(); }
  });
  list.addEventListener("keydown", e => {
    if (e.key === "Escape"){ e.preventDefault(); stackList(d, false); const t = stkTrig(d); if (t) t.focus(); return; }
    const bs = [...list.querySelectorAll("button")], i = bs.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); bs[(i + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus(); }
    else if (e.key === "Tab"){ stackList(d, false); }
    d._listUntil = Date.now() + 20000;
  });
}
// a tap anywhere else closes an open menu
document.addEventListener("click", e => document.querySelectorAll(".slot.stk-listopen").forEach(d => { if (!d.contains(e.target)) stackList(d, false); }), true);
// what the menu says about each tile: showing now, the resting tile, an alert waiting (and which), nothing to show
function stkTags(s, ids, id, cur){
  const g = (() => { try{ return tileSignal(id) || {}; }catch(e){ return {}; } })(), t = [];
  const rest = s.mode === "ctx" && s.primary !== null && (s.primary !== undefined && ids.includes(s.primary) ? s.primary : ids[0]) === id;
  if (id === cur) t.push(tr("Showing now"));
  if (rest) t.push(tr("Resting tile"));
  if (g.urgent && id !== cur) t.push(tr("Alert waiting") + (g.reason ? ": " + g.reason : ""));
  else if (g.urgent && g.reason) t.push(g.reason);
  if (!tileHas(id)) t.push(tr("Nothing right now"));
  return t;
}
function stackMenu(d, s, ids, r){
  const list = d.querySelector(".stklist"); if (!list || list.hidden) return;
  const pick = STKPICK[s.id], now = Date.now(), manual = r.why === "manual" && pick && now < pick.until, left = manual ? Math.max(0, Math.ceil((pick.until - now) / 1000)) : 0;
  const head = manual ? tr("Auto in {t}", {t:stkClock(left)}) : r.why === "urgent" || r.why === "window" ? stackWhy(r) : "";
  const sig = JSON.stringify([ids, r.id, r.alert, manual, ids.map(id => stkTags(s, ids, id, r.id).join("/"))]);
  const ae = document.activeElement, fid = ae && list.contains(ae) ? ae.dataset.id : null;
  if (d._menuSig !== sig){
    d._menuSig = sig;
    list.innerHTML = (manual || head ? '<div class="stkmh"><span class="stkmt"></span>' + (manual ? '<button type="button" class="stkmenu-auto">' + esc(tr("Auto")) + '</button>' : "") + '</div>' : "") +
      ids.map(id => { const tg = stkTags(s, ids, id, r.id); return '<button type="button" data-id="' + esc(id) + '"' + (id === r.id ? ' aria-current="true"' : "") + (tileHas(id) ? "" : ' class="quiet"') + '>' +
        '<span class="stkrn">' + esc(stkName(id)) + '</span>' + (tg.length ? '<small>' + esc(tg.join(" · ")) + '</small>' : "") + '</button>'; }).join("");
    stackPlace(d);
    if (fid){ const b = list.querySelector('[data-id="' + fid + '"]'); if (b) b.focus(); }
  }
  const mt = list.querySelector(".stkmt"); if (mt && mt.textContent !== head) mt.textContent = head;
}
// the menu opens below the control, or above it near the bottom of the screen, and is wider than a narrow box when the screen has room
function stackPlace(d){
  const list = d.querySelector(".stklist"); if (!list || list.hidden) return;
  const R = d.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, M = 8, W = Math.min(vw - 2 * M, R.width >= 380 ? 320 : 280);
  list.style.width = W + "px"; list.style.maxHeight = "none"; list.style.top = "50px"; list.style.bottom = "auto"; list.style.right = "4px";
  const H = list.scrollHeight + 2, edge = R.right - 4, left = edge - W;
  const shift = left < M ? M - left : edge > vw - M ? vw - M - edge : 0;
  list.style.right = (4 - shift) + "px";
  const below = vh - (R.top + 50) - M, above = R.top - 4 - M;
  if (H <= below || below >= above){ list.style.maxHeight = Math.max(120, below) + "px"; }
  else { list.style.top = "auto"; list.style.bottom = (R.height + 4) + "px"; list.style.maxHeight = Math.max(120, above) + "px"; }
}
function stackList(d, open){
  const list = d.querySelector(".stklist"); if (!list) return;
  d._menuSig = null; list.hidden = !open; d.classList.toggle("stk-listopen", open);
  d.querySelectorAll(".stkname-b, .stkmore").forEach(b => b.setAttribute("aria-expanded", open ? "true" : "false"));
  if (open){ d._listUntil = Date.now() + 20000; d._chipAt = Date.now() + 4000; }
  stackTick();
  if (open){ const f = list.querySelector("[aria-current]") || list.querySelector("button[data-id]"); if (f) f.focus(); }
}
// let go of a pick: Auto
function stackAuto(d){
  const s = slotById(d.dataset.slot); if (!s) return;
  delete STKPICK[s.id]; d._pass = true; try{ stackTick(); } finally{ d._pass = false; }
}
// what the navigation says about why the box shows what it does
function stackWhy(r){
  if (r.why === "urgent") return r.reason || tr("Needs attention");
  if (r.why === "window") return tr("Scheduled now");
  if (r.why === "hold") return tr("In use");
  return "";
}
function stackChip(d, s, ids, r){
  const nav = d.querySelector(".stknav"); if (!nav) return;
  const pill = nav.querySelector(".stkpill"), more = nav.querySelector(".stkmore"), pick = STKPICK[s.id], now = Date.now();
  const manual = r.why === "manual" && !!pick && now < pick.until, left = manual ? Math.max(0, Math.ceil((pick.until - now) / 1000)) : 0;
  // room: dots for each tile when they fit, else one compact button; the pill needs a box that is not narrow
  const w = d.clientWidth || 0, compact = w < 340 || ids.length * 44 > w * .45;
  d.classList.toggle("stk-compact", compact); d.classList.toggle("stk-wide", w >= 560); d.classList.toggle("stk-narrow", w < 340);
  // which alerts wait behind what is showing
  const waiting = r.alert ? ids.filter(id => id !== r.id && (() => { try{ const g = tileSignal(id); return !!(g && g.urgent); }catch(e){ return false; } })()) : [];
  const name = r.id ? stkName(r.id) : tr("Nothing showing"), why = waiting.length ? stkName(waiting[0]) + (waiting.length > 1 ? " +" + (waiting.length - 1) : "") + " · " + tr("Alert waiting") : stackWhy(r);
  const kb = !!document.activeElement && d.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
  const open = d.classList.contains("stk-listopen");
  if (open && d._listUntil && now > d._listUntil) stackList(d, false);
  // a takeover (or the end of one, or an alert starting to wait) is announced politely and reveals the pill by itself
  const key = r.id + "|" + r.why + "|" + (r.alert ? 1 : 0);
  const fresh = d._said === undefined;
  if (fresh) d._said = key;
  // a takeover or waiting alert that is already there when the page loads is explained the same way as one that arrives later
  if (fresh && (r.why === "urgent" || r.why === "window" || r.alert)){
    d._chipAt = now + 5000;
    const sr = d.querySelector(".stk-sr");
    if (sr) sr.textContent = r.alert && r.why !== "urgent" && r.why !== "window" ? waiting.map(stkName).join(", ") + ": " + tr("Alert waiting") : name + (why ? ": " + why : "");
  } else if (!fresh && d._said !== key){
    const was = d._said.split("|"); d._said = key;
    const takeover = r.why === "urgent" || r.why === "window", ended = was[1] === "urgent" || was[1] === "window", newAlert = r.alert && was[2] !== "1";
    if (takeover || ended || newAlert){
      d._chipAt = now + 5000;
      const sr = d.querySelector(".stk-sr");
      if (sr) sr.textContent = newAlert && !takeover ? waiting.map(stkName).join(", ") + ": " + tr("Alert waiting") : name + (why ? ": " + why : "");
    }
  }
  // the pill is there while someone is using it; a held pick then shrinks to a small countdown so it does not sit over the tile's title
  const show = open || kb || (d._chipAt || 0) > now;
  pill.classList.toggle("on", show && !compact); pill.inert = !(show && !compact);
  more.classList.toggle("on", show || manual); d.classList.toggle("stk-chipon", show);
  const hb = nav.querySelector(".stkhold"); hb.hidden = !(manual && !show && !compact);
  const set = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  set(pill.querySelector(".stknm"), name); set(pill.querySelector(".stkwhy"), why);
  const al = pill.querySelector(".stkal"); al.hidden = !r.alert;
  const tb = pill.querySelector(".stkname-b"); tb.setAttribute("aria-label", tr("{name}. Choose a tile", {name}) + (r.alert ? ". " + why : ""));
  const ab = pill.querySelector(".stkauto-b"); ab.hidden = !manual; set(ab.querySelector(".stkt"), manual ? stkClock(left) : "");
  ab.setAttribute("aria-label", manual ? tr("Back to Auto, in {t}", {t:stkClock(left)}) : tr("Auto"));
  set(hb.querySelector(".stkt"), manual ? stkClock(left) : "");
  hb.setAttribute("aria-label", manual ? tr("Auto in {t}. Show controls", {t:stkClock(left)}) : "");
  // the compact button says more than the position: the countdown of a held pick, a takeover, or that the box is empty
  const i = ids.indexOf(r.id), take = r.why === "urgent" || r.why === "window", tx = manual ? stkClock(left) : !r.id ? tr("{n} tiles", {n:ids.length}) : (take ? "! " : "") + (i + 1) + "/" + ids.length;
  more.classList.toggle("hold", manual); more.classList.toggle("take", take && !manual); more.classList.toggle("empty", !r.id);
  set(more.querySelector(".stkcnt"), tx);
  more.setAttribute("aria-label", (manual ? tr("Auto in {t}", {t:stkClock(left)}) + ". " : "") + (r.id ? tr("{name}, tile {i} of {n}. Choose a tile", {name, i:i + 1, n:ids.length}) : tr("Nothing showing, {n} tiles. Choose a tile", {n:ids.length})) + (take && !manual && why ? ". " + why : "") + (r.alert ? ". " + why : ""));
  pill.classList.toggle("alert", !!r.alert);
  stackMenu(d, s, ids, r);
}
function stackHold(d, id){
  const s = slotById(d.dataset.slot); if (!s) return;
  const ctx = s.mode === "ctx";
  STKPICK[s.id] = {id, until:Date.now() + (ctx ? STK.HOLD : Math.max(5, +s.every || 20) * 1000)};
  d._pass = true; try{ stackTick(); } finally{ d._pass = false; }
}
// tap the dots: show the next tile in the box now
function stackNext(d){
  const s = slotById(d.dataset.slot); if (!s) return;
  const ids = live(s).filter(id => MOUNTED[id] && MOUNTED[id].parentNode === d); if (ids.length < 2) return;
  // a context box is reached by hand whatever it has to show (it may be empty at rest), and a pick holds for a minute
  const ctx = s.mode === "ctx", show = ids.filter(tileHas), L = !ctx && show.length > 1 ? show : ids, i = L.indexOf(d._cur);
  STKPICK[s.id] = {id:L[(i + 1) % L.length], until:Date.now() + (ctx ? STK.HOLD : Math.max(5, +s.every || 20) * 1000)};
  d._pass = true; try{ stackTick(); } finally{ d._pass = false; }
}
// called from layout(): build the pages; returns tile id -> the box it lives in
function cpagesBuild(){
  let SLOT = {};
  if (FITOBS) FITOBS.disconnect();
  document.querySelectorAll(".cpage").forEach(s => s.remove());
  document.querySelectorAll("#p1 > .cgrid").forEach(s => s.remove());
  const mg = mainGrid();
  if (mg) SLOT = gridEl($("p1"), mg);
  if (SOLO) return SLOT;
  for (const pg of cpages()){
    if (pg.on === false) continue;
    const sec = document.createElement("section"); sec.className = "page cpage gpage"; sec.dataset.page = pg.id;
    Object.assign(SLOT, gridEl(sec, pg));
    $("pages").appendChild(sec);
  }
  const ng = nightGrid();
  if (ng){
    const sec = document.createElement("section"); sec.className = "page cpage gpage npage"; sec.dataset.page = "night";
    Object.assign(SLOT, gridEl(sec, ng));
    $("pages").appendChild(sec);
  }
  return SLOT;
}
window.dashGoPage = name => { const i = pageList().indexOf(name); if (i >= 0){ if (EDIT.on && gridOf(name)){ EDIT.sel = null; goEditPage(name); } else showPage(i); } return i; };

