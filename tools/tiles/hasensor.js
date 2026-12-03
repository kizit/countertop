/* Sensor: one reading from Home Assistant, big enough to read across the room. If the tile has a "controlled by"
   entity (e.g. the thermostat matching a temperature sensor), its controls sit right under the big value —
   so you can change the setpoint directly under the temperature you see. Plain sensors get a refresh button. */
Tile("hasensor", {
  title:"Sensor", cat:"Home", size:[6, 6, 4, 4], every:5, needs:"homeassistant",
  takeover:"Take over the box when it needs a look (a door left open, a lock left unlocked, water on the floor)",
  desc:"One reading from Home Assistant in big type: the temperature outside, whether the garage door is open, the dryer's power. Doors left open and locks left unlocked turn orange. Pick a \"controlled by\" entity (a thermostat, a light, a switch...) and its controls appear right under the value; plain sensors get a refresh button. A temperature driven by a thermostat turns orange while it heats, green at the setpoint and grey when it is off.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Classic", "Hero reading"], default:"Follow theme", fam:{standard:"Classic", editorial:"Hero reading", instrument:"Hero reading"}, help:"Classic: the usual centered reading. Hero reading: the name on top and the reading as large as the box allows, with its unit beside it, never cut off. The controls under it are the same in both."},
    src:{type:"source", kind:"homeassistant", label:"Home Assistant", default:""},
    entity:{type:"entity", label:"What to show", default:""},
    control:{type:"entity", label:"Controlled by (optional)", help:"e.g. climate.living_room for a living room temperature sensor — its − / + and modes then appear under the value", default:""},
    icon:{type:"bool", label:"Show an icon", default:true},
    changed:{type:"bool", label:"Show how long ago it changed", default:true},
    taps:{type:"bool", label:"Let the screen control this thing", default:true},
    secure:{type:"bool", share:false, label:"Allow locks, garage doors and alarms", help:"Off: they're shown but can't be changed from the screen", default:false},
    confirm:{type:"choice", share:false, label:"Locks, garage doors and alarms need", choices:["Two taps", "One tap"], default:"Two taps"},
    names:{type:"text", share:false, label:"Rename", help:"Just a name to rename what is shown (e.g. Energy), or entity_id = Display name per ; — e.g. sensor.living_room_temperature = Living room", default:""},
    tcolor:{type:"bool", label:"Color by the thermostat", default:true, help:"Orange while it heats, green at the setpoint, grey when it is off"}
  },
  css:`.m-hasensor{display:flex;flex-direction:column}
    .m-hasensor .bv{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:6px;min-height:0}
    .m-hasensor .ic{font-size:44px;line-height:1}
    .m-hasensor .v{font-size:72px;font-weight:300;line-height:1.05;max-width:100%;overflow:hidden;text-overflow:ellipsis}
    .m-hasensor .v.long{font-size:48px}
    .m-hasensor .n{font-size:24px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
    .m-hasensor .n small{display:block;font-size:17px}
    .m-hasensor.alert .v{color:var(--warn)}
    .m-hasensor .bv.heat .v,.m-hasensor .bv.heat .ic{color:var(--warn)}
    .m-hasensor .bv.ok .v,.m-hasensor .bv.ok .ic{color:var(--ok)}
    .m-hasensor .bv.cool .v,.m-hasensor .bv.cool .ic{color:var(--info)}
    .m-hasensor .bv.off .v,.m-hasensor .bv.off .ic{color:var(--dim)}
    html.light .m-hasensor .bv.heat .v,html.light .m-hasensor .bv.heat .ic{color:#c46a00}
    html.light .m-hasensor .bv.ok .v,html.light .m-hasensor .bv.ok .ic{color:#1f8a4c}
    html.light .m-hasensor .bv.cool .v,html.light .m-hasensor .bv.cool .ic{color:#1f6fbf}
    .m-hasensor.gone .v{opacity:.45}
    .m-hasensor .msg{font-size:16px;color:var(--warn);text-align:center}
    .m-hasensor .msg.ask{font-size:20px;color:#fff;background:var(--accent);border-radius:12px;padding:6px 12px}
    .m-hasensor .modes{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;padding:2px 0}
    .m-hasensor .modes .chip,.m-hasensor .ctl .chip{font-size:18px;padding:7px 17px;border-radius:999px;background:rgba(255,255,255,.12);color:var(--dim);cursor:pointer;border:0;transition:background .15s,color .15s}
    .m-hasensor .modes .chip.on,.m-hasensor .ctl .chip.on{background:var(--accent);color:#fff;box-shadow:0 3px 14px rgba(0,0,0,.35)}
    .m-hasensor .ctl{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:6px 0 3px}
    .m-hasensor .ctl .step{display:flex;align-items:center;gap:7px;background:rgba(255,255,255,.1);border-radius:999px;padding:4px 9px}
    .m-hasensor .ctl .step button{font-size:27px;line-height:1;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;border:0;cursor:pointer;padding:0;transition:background .15s}
    .m-hasensor .ctl .step button:active{background:var(--accent)}
    .m-hasensor .ctl .step b{font-size:27px;min-width:86px;text-align:center;font-weight:500}
    .m-hasensor .ctl .cbtn{font-size:20px;padding:9px 18px;border-radius:999px;background:rgba(255,255,255,.14);border:0;color:#fff;cursor:pointer;white-space:nowrap;transition:background .15s}
    .m-hasensor .ctl .cbtn.on{background:var(--accent);box-shadow:0 3px 14px rgba(0,0,0,.35)}
    .m-hasensor .ctl .tg{width:72px;height:40px;border-radius:20px;background:rgba(255,255,255,.16);position:relative;transition:background .2s;flex:none}
    .m-hasensor .ctl .tg::after{content:"";position:absolute;top:5px;left:5px;width:30px;height:30px;border-radius:50%;background:#fff;transition:transform .2s}
    .m-hasensor .ctl .tg.on{background:var(--accent)} .m-hasensor .ctl .tg.on::after{transform:translateX(32px)}
    .m-hasensor .ctl .run{font-size:20px;padding:9px 20px;border-radius:999px;background:rgba(255,255,255,.14)}
    .m-hasensor .ctl .st{font-size:24px;color:var(--dim)}
    .m-hasensor [data-ha]{cursor:pointer}
    /* controls on a light theme: dark fills in place of the dark theme's white ones (the same rules as the Home tile's) */
    html.light .m-hasensor .ctl .tg{background:rgba(0,0,0,.5)} html.light .m-hasensor .ctl .tg.on{background:var(--accent)}
    html.light .m-hasensor .ctl .step{background:rgba(0,0,0,.07)}
    html.light .m-hasensor .ctl .step button,html.light .m-hasensor .ctl .cbtn,html.light .m-hasensor .ctl .run{background:rgba(0,0,0,.1);color:var(--fg)}
    html.light .m-hasensor .ctl .step button:active{background:var(--accent);color:var(--on-accent,#fff)}
    html.light .m-hasensor .ctl .chip,html.light .m-hasensor .modes .chip{background:rgba(0,0,0,.08);color:var(--dim)}
    html.light .m-hasensor .ctl .chip.on,html.light .m-hasensor .modes .chip.on,html.light .m-hasensor .ctl .cbtn.on{background:var(--accent);color:var(--on-accent,#fff);box-shadow:0 2px 8px rgba(0,0,0,.18)}
    html.light .m-hasensor .msg.ask{color:var(--on-accent,#fff)}
    /* Hero reading (Editorial and Instrument themes): the reading grows to the room it has (--sv, chosen in heroFit) */
    .m-hasensor.hs .bv.hero{align-items:stretch;justify-content:flex-start;text-align:left;gap:.2em}
    .m-hasensor.hs .hn{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:.2em .5em;font-size:max(15px,1.05em);color:var(--dim);overflow-wrap:break-word;min-width:0}
    .m-hasensor.hs .hn .ic{font-size:1.3em}
    .m-hasensor.hs .hn .hl{min-width:0;overflow-wrap:anywhere}
    .m-hasensor.hs .hv{flex:1 1 0;min-height:calc(var(--sv,72px) * 1.04);display:flex;align-items:center;justify-content:flex-start}
    .m-hasensor.hs .hv .v{font-size:var(--sv,72px);font-weight:300;line-height:1.02;max-width:100%;overflow:visible;text-overflow:clip;overflow-wrap:normal;white-space:normal}
    .m-hasensor.hs .hv .v.long{font-size:var(--sv,72px)}
    .m-hasensor.hs .hv .v .u{font-size:.42em;font-weight:400;margin-left:.15em;color:var(--dim)}
    .m-hasensor.hs .bv.hero.heat .v .u,.m-hasensor.hs .bv.hero.ok .v .u,.m-hasensor.hs .bv.hero.cool .v .u,.m-hasensor.hs .bv.hero.off .v .u{color:inherit}
    .m-hasensor.hs .hs2{flex:none;font-size:max(15px,.9em);color:var(--dim)}
    .m-hasensor.hs .modes,.m-hasensor.hs .ctl{justify-content:flex-start}
    .m-hasensor.hs .hc{flex:none}
    /* a box too small for the reading and its controls together: the reading shrinks first; only then does a Controls / Reading button swap one for the other */
    .m-hasensor.hs .hcb{display:none;flex:none;margin-left:auto}
    .m-hasensor.hs.hcm .hcb{display:block}
    .m-hasensor.hs .hcb button{font:inherit;font-size:max(15px,.9em);min-height:34px;padding:4px 14px;border-radius:999px;border:0;background:rgba(255,255,255,.14);color:var(--fg);cursor:pointer}
    html.light .m-hasensor.hs .hcb button{background:rgba(0,0,0,.1)}
    .m-hasensor.hs.hcm:not(.hco) .hc{display:none}
    .m-hasensor.hs.hcm.hco .hv,.m-hasensor.hs.hcm.hco .hs2{display:none}
    .m-hasensor.hs.hcm.hco .bv.hero{flex:none}
    .m-hasensor.hs.hcm .hc .ctl{gap:6px;padding:4px 0 2px}
    .m-hasensor.hs.hcm .hc .ctl .step button{width:38px;height:38px;font-size:22px}
    .m-hasensor.hs.hcm .hc .ctl .step b{min-width:3.2em;font-size:22px}
    .m-hasensor.hs.hcm .hc .ctl .cbtn{padding:6px 14px}
    .m-hasensor.hs.hcm .hc .modes{padding:0}
    .m-hasensor.hs.hcm .hc .modes .chip{padding:5px 14px}
    .m-hasensor.hs .bv.hero{flex:1 1 0;min-height:auto}
    /* a wide box puts the controls beside the reading instead of under it, so the reading keeps the height */
    .m-hasensor.hs.ad-wide{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr) auto auto;column-gap:1.4em;align-items:center}
    .m-hasensor.hs.ad-wide .bv.hero{grid-column:1;grid-row:1;height:100%}
    .m-hasensor.hs.ad-wide .hc{grid-column:2;grid-row:1}
    .m-hasensor.hs.ad-wide .msg{grid-column:1 / -1}
    html[data-family=editorial] .m-hasensor.hs .hn{border-bottom:1px solid var(--line);padding-bottom:.35em}
    html[data-family=instrument] .m-hasensor.hs .hn{text-transform:uppercase;letter-spacing:.08em}
    html[data-family=instrument] .m-hasensor.hs .v{font-variant-numeric:tabular-nums;font-weight:200}`,
  cls:"m-hasensor",
  has(){ return true; },
  state(){ const d = this._fd && this._fd.data; return d && (d.states || [])[0]; },
  urgent(){ const o = this.state(); return !!(o && HA.alert(o)); },
  // the big value's colour when a thermostat drives the reading: heating, at the setpoint, or off
  tone(o, c){
    const isTh = x => !!x && (x.domain === "climate" || x.domain === "water_heater" || /^(climate|water_heater)\./.test(x.id || ""));
    const th = isTh(c) ? c : isTh(o) ? o : null;
    if (!th || !(o.dc === "temperature" || /°/.test(o.unit || "") || isTh(o))) return "";
    if (th.state === "off") return "off";
    const act = String(th.action || "");
    if (act === "heating" || act === "preheating") return "heat";
    if (act === "cooling") return "cool";
    if (act === "idle") return "ok";
    // no hvac_action from this thermostat: compare the reading with the setpoint, knowing the mode
    const t = parseFloat(isTh(o) ? o.current : o.state), tgt = parseFloat(th.target);
    if (!isFinite(t) || !isFinite(tgt)) return "";
    const d = t - tgt, tol = /°F/.test(o.unit || "") ? 0.5 : 0.3, mode = String(th.state || "");
    if (Math.abs(d) <= tol) return "ok";
    if (mode === "cool") return d > 0 ? "cool" : "ok";
    if (mode === "heat") return d < 0 ? "heat" : "ok";
    if (mode === "heat_cool" || mode === "auto") return d < 0 ? "heat" : "cool";
    return "";
  },
  render(el){
    const s = this.s;
    if (HA.setup(this)){ el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="empty">Set up Home Assistant in Controls → Setup</div>'; return; }
    if (!s.entity){ el.innerHTML = '<h3>' + esc(this.name) + '</h3><div class="empty">Pick what to show in this tile\'s settings</div>'; return; }
    const ids = [s.entity]; if (s.control && s.control !== s.entity) ids.push(s.control);
    const d = tileData(this, HA.url(this, ids), 5), states = (d && d.states) || [];
    const o0 = states.find(x => x.id === s.entity) || states[0];
    if (!o0){ el.innerHTML = '<div class="empty">Loading…</div>'; return; }
    const c0 = s.control ? states.find(x => x.id === s.control) : null;
    const opt = this._opt = this._opt || {}, now = Date.now();
    const withPatch = o => { const p = opt[o.id]; return p && p.until > now ? Object.assign({}, o, p.patch || {state:p.state}) : o; };
    const o = withPatch(o0), c = c0 ? withPatch(c0) : null;
    const tone = s.tcolor === false ? "" : this.tone(o, c);
    const v = HA.text(o) || HA.cap(o.state), ago = s.changed !== false && o.changed ? HA.ago(o.changed) : "", nm = HA.namemap(s, s.entity);
    const taps = s.taps !== false, gone = o.state === "unavailable" || o.state === "missing";
    el.classList.toggle("alert", HA.alert(o)); el.classList.toggle("em", HA.alert(o)); el.classList.toggle("gone", gone);
    // what sits under the big value: the controls of the "controlled by" entity if there is one, else of the entity itself
    const tgt = taps && !gone && c && HA.CTRL[c.domain] && c.state !== "unavailable" && c.state !== "missing" ? c
              : taps && !gone && HA.CTRL[o.domain] ? o : null;
    let ctl = "", modes = "";
    if (tgt){
      ctl = HA.controls(tgt, taps, s);
      modes = HA.modeChips(tgt);
      // a sensor being shown can always be refreshed, even when a control entity drives the tile
      if (tgt !== o && /^(sensor|binary_sensor)$/.test(o.domain)) ctl = '<span class="ctl"><span class="cbtn" data-ha="' + esc(o.id) + '" data-act="refresh" title="Refresh now"><i data-fx="↻">🔄</i></span></span>' + ctl;
    }
    const tapId = tgt && !HA.held(tgt, s) && HA.TAP[tgt.domain] ? tgt.id : (taps && !HA.held(o, s) && HA.TAP[o.domain] ? o.id : null);
    const hero = styleOf(this) === "Hero reading", label = esc(nm[o0.id] || this.it.name || o.name);
    el.classList.toggle("hs", hero);
    const open = !!(this._hcOpen || (this._msg && this._msg.ask && this._msg.until > now));      // the compact view's controls: opened by the button, and always while a second tap is pending
    el.classList.toggle("hco", hero && open);
    if (hero && !el._hcBound){ el._hcBound = true; el.addEventListener("click", e => { if (e.target.closest("[data-hcb]")){ this._hcOpen = !this._hcOpen; render(this.id); } }); }
    const num = hero && /^(-?[\d.,]+)\s*(\S.*)?$/.exec(v), vh = num && num[2] ? '<span>' + esc(num[1]) + '</span><span class="u">' + esc(num[2]) + '</span>' : esc(v);
    el.innerHTML = (hero
      ? '<div class="bv hero' + (tone ? " " + tone : "") + '"><div class="hn">' + (s.icon !== false ? '<span class="ic">' + HA.icon(o) + '</span>' : "") + '<span class="hl">' + label + '</span>' + (modes || ctl ? '<span class="hcb"><button type="button" data-hcb>' + esc(tr(open ? "Reading" : "Controls")) + '</button></span>' : "") + '</div>' +
        '<div class="hv"><div data-keep class="v">' + vh + '</div></div>' + (ago ? '<div class="hs2">' + esc(ago) + '</div>' : "") + '</div>'
      : '<div class="bv' + (tone ? " " + tone : "") + '">' + (s.icon !== false ? '<div class="ic">' + HA.icon(o) + '</div>' : "") + '<div data-keep class="v' + (v.length > 9 ? " long" : "") + '">' + esc(v) + '</div>' +
      '<div class="n">' + label + (ago ? '<small>' + esc(ago) + '</small>' : "") + '</div></div>') +
      (hero && (modes || ctl) ? '<div' + (open ? ' data-keep' : '') + ' class="hc">' : "") +
      (modes ? '<div class="modes">' + modes + '</div>' : "") +
      (ctl ? '<div class="ctl"' + (tapId ? ' data-ha="' + esc(tapId) + '"' : "") + '>' + ctl + '</div>' : "") +
      (hero && (modes || ctl) ? '</div>' : "") +
      (d.error ? '<div class="msg">' + esc(d.error) + '</div>' : "") +
      (this._msg && this._msg.until > now ? '<div' + (hero && this._msg.ask ? ' data-keep' : '') + ' class="msg' + (this._msg.ask ? " ask" : "") + '">' + esc(this._msg.text) + '</div>' : "");
    HA.bind(el, this);
    if (hero) this.heroStart(el); else { this.heroStop(el); this.fitReading(el); }
  },
  // Hero reading: the reading takes the largest size at which it still fits its space (no "…", no cut word)
  heroStop(el){
    if (el._hrRaf && typeof cancelAnimationFrame === "function"){ cancelAnimationFrame(el._hrRaf); el._hrRaf = 0; }
    if (el._hrObs){ el._hrObs.disconnect(); el._hrObs = null; }
  },
  heroStart(el){
    const run = () => { el._hrRaf = 0; if (!el.isConnected){ this.heroStop(el); return; } this.heroFit(el); if (typeof cardFit === "function" && el.classList.contains("card") && !el.hidden) cardFit(el); };      // the dashboard's own fit then looks at what this one left
    run();
    const sched = () => { if (!el.isConnected){ this.heroStop(el); return; } if (!el._hrRaf && typeof requestAnimationFrame === "function") el._hrRaf = requestAnimationFrame(run); };
    sched();
    if (typeof ResizeObserver === "function" && !el._hrObs){ el._hrObs = new ResizeObserver(sched); el._hrObs.observe(el); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sched);
  },
  heroFit(el){
    const hv = el.querySelector(".hv"), v = hv && hv.querySelector(".v"); if (!v) return;
    el.classList.remove("hcm"); v.style.removeProperty("--sv");
    if (!hv.clientHeight || !hv.clientWidth) return;
    const W = hv.clientWidth, H = hv.clientHeight, has = !!el.querySelector(".hc");
    // the reading, its name and its controls all have to fit: the reading is the one that gives
    const ok = px => { v.style.setProperty("--sv", px + "px"); return v.scrollWidth <= W + 1 && el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1; };
    const best = hi0 => {
      let lo = 24, hi = Math.max(lo, hi0);
      if (ok(hi)) return hi;
      if (!ok(lo)) return 0;
      for (let i = 0; i < 9; i++){ const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
      return Math.floor(lo);
    };
    let s = best(Math.min(H * .95, 420));
    if (!s && has){      // not even a small reading fits with the controls: a Controls button swaps one for the other
      el.classList.add("hcm");
      s = best(Math.min(H * .95, 420));
    }
    v.style.setProperty("--sv", (s || 24) + "px");
  },
  // a small box: the big reading steps down (then the icon goes) until it and its name fit without touching, instead of being cut across
  fitReading(el){
    const bv = el.querySelector(":scope > .bv"), v = bv && bv.querySelector(".v"); if (!v || el.classList.contains("hs")) return;
    v.style.fontSize = ""; for (const k of bv.children) k.style.flexShrink = "0"; const ic = bv.querySelector(".ic"); if (ic) ic.style.display = "";
    let u = parseFloat(getComputedStyle(v).fontSize);
    for (let i = 0; i < 12 && bv.scrollHeight > bv.clientHeight + 1 && u > 28; i++){ u = Math.round(u * .9); v.style.fontSize = u + "px"; }
    if (ic && bv.scrollHeight > bv.clientHeight + 1) ic.style.display = "none";
  }

});
