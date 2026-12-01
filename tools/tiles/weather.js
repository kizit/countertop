/* Weather now: temperature, conditions, high/low, air quality, sunrise and sunset. Styles include Report (Editorial) and Gauge (Instrument) */
Tile("weather", {
  title:"Weather now", cat:"Weather", card:false, size:[14, 6, 8, 4], feeds:["wx", "aqi"],
  desc:"The temperature right now with today's high and low. Can add air quality, sunrise and sunset, and a note when rain is coming. Uses your location from Setup.",
  settings:{
    style:{look:true, type:"choice", label:"Style", choices:["Follow theme", "Classic", "Big temperature", "Compact", "Big icon", "Minimal", "Report", "Gauge"], default:"Follow theme", fam:{standard:"Classic", editorial:"Report", instrument:"Gauge"}, preview:true},
    font:{look:true, type:"choice", label:"Font", choices:["Style default", "System", "Outfit", "Bebas Neue", "DM Serif Display", "Fraunces", "JetBrains Mono", "Nunito", "Space Grotesk"], default:"Style default"},
    size:{look:true, type:"int", label:"Text size (%)", min:60, max:160, default:100},
    align:{look:true, type:"choice", label:"Align", choices:["Left", "Center", "Right"], default:"Right"},
    icon:{part:"icon", type:"bool", label:"Weather icon", default:true},
    cond:{part:"cond", type:"bool", label:"Conditions (\"Overcast\")", default:true},
    hilo:{part:"hilo", type:"bool", label:"Today's high and low", default:true},
    air:{part:"air", type:"bool", label:"Air quality", default:true},
    sun:{part:"sun", type:"bool", label:"Sunrise, sunset and moon", default:true},
    rain:{part:"rain", type:"bool", label:"Note when rain or snow is coming", default:true}
  },
  css:`.m-weather.ws-report{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;gap:calc(var(--wu,24px) * .35);text-align:left;overflow:hidden}
    .m-weather.ws-report.wr-row{flex-direction:row;align-items:center;justify-content:space-between;gap:calc(var(--wu,24px) * .8)}
    .m-weather.ws-report .wr-lead{display:flex;flex-direction:column;gap:calc(var(--wu,24px) * .12);flex:0 0 auto;min-width:0;text-align:left}
    .m-weather.ws-report .wr-top{display:flex;align-items:baseline;gap:calc(var(--wu,24px) * .28)}
    .m-weather.ws-report .tt{font-size:calc(var(--wu,24px) * 2.8);font-weight:200;line-height:.95;padding-right:0}
    .m-weather.ws-report .g{font-size:calc(var(--wu,24px) * 1.45);animation:none}
    .m-weather.ws-report .wr-cond{font-size:max(16px,calc(var(--wu,24px) * .82));font-weight:500;color:var(--fg);line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .m-weather.ws-report .wr-rows{display:flex;flex-direction:column;min-width:0;flex:0 1 auto;text-align:left}
    .m-weather.ws-report.wr-row .wr-rows{flex:1 1 0;max-width:60%}
    .m-weather.ws-report .wr-ln{font-size:max(15px,calc(var(--wu,24px) * .54));color:var(--dim);padding:calc(var(--wu,24px) * .16) 0;border-top:1px solid var(--line,rgba(255,255,255,.16));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}
    .m-weather.ws-report .wr-ln:first-child{border-top:none;padding-top:0}
    .m-weather.ws-report .wr-ln.wr-rn{color:var(--fg)} .m-weather.ws-report .wr-ln.wr-rn.wr-wrap{white-space:normal;overflow:visible}
    
    .m-weather.ws-gauge{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--wu,24px) * .35);text-align:center;overflow:hidden}
    .m-weather.ws-gauge.wg-row{flex-direction:row;align-items:center;justify-content:center;text-align:left;gap:calc(var(--wu,24px) * .7)}
    .m-weather.ws-gauge .wg-dial{position:relative;flex:0 1 auto;width:min(100%,calc(var(--wu,24px) * 6.2));max-height:56%;aspect-ratio:1;min-width:72px;min-height:72px}
    .m-weather.ws-gauge.wg-row .wg-dial{height:min(100%,calc(var(--wu,24px) * 7.5));width:auto;max-height:100%;max-width:44%}
    .m-weather.ws-gauge .wg-dial svg{position:absolute;inset:0;width:100%;height:100%}
    .m-weather.ws-gauge .wg-mid{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding-bottom:6%;pointer-events:none}
    .m-weather.ws-gauge .tt{font-size:calc(var(--wu,24px) * 1.75);font-weight:200;line-height:1;padding-right:0}
    .m-weather.ws-gauge .wg-ends{position:absolute;left:4%;right:4%;top:79%;display:flex;justify-content:space-between;font-size:max(15px,calc(var(--wu,24px) * .46));color:var(--dim);line-height:1;pointer-events:none}
    .m-weather.ws-gauge .wg-meta{display:flex;flex-direction:column;gap:calc(var(--wu,24px) * .16);min-width:0;max-width:100%;flex:0 1 auto;text-align:center}
    .m-weather.ws-gauge.wg-row .wg-meta{flex:1 1 0;text-align:left}
    .m-weather.ws-gauge .wg-hd{display:flex;align-items:center;justify-content:center;gap:8px;font-size:max(16px,calc(var(--wu,24px) * .78));font-weight:500;color:var(--fg);line-height:1.15}
    .m-weather.ws-gauge.wg-row .wg-hd{justify-content:flex-start}
    .m-weather.ws-gauge .g{font-size:calc(var(--wu,24px) * 1.05);animation:none}
    .m-weather.ws-gauge .wg-sub{font-size:max(15px,calc(var(--wu,24px) * .5));color:var(--dim);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .m-weather.ws-gauge .wg-rn{font-size:max(15px,calc(var(--wu,24px) * .5));color:var(--fg);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .m-weather.ws-report .pill,.m-weather.ws-gauge .pill{font-size:inherit;padding:2px 10px;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
    `,

  // the parts of the weather, for the tile designer
  parts(){
    const j = STATE.wx, o = ((designOf(this) || {}).parts || {}).icon || {};
    if (!j) return [{id:"msg", label:"Message", html:tr(STATE.noLoc ? "Set your location in Setup" : STATE.wxErr ? "Weather unavailable" : "Loading weather…")}];
    const cur = j.current, dd = j.daily, w = wx(cur.weather_code, cur.is_day === 0), hm = x => new Date(x).toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});
    return [
      {id:"icon", label:"Weather icon", html: o.set === "Symbols" ? wxSymbol(cur.weather_code, cur.is_day === 0) : w.g, icon:true},
      {id:"temp", label:"Temperature", html:Math.round(cur.temperature_2m) + "°", big:true},
      {id:"cond", label:"Conditions", html:esc(w.t)},
      {id:"hilo", label:"High and low", html:tr("H {high} · L {low}", {high:Math.round(dd.temperature_2m_max[0]) + "°", low:Math.round(dd.temperature_2m_min[0]) + "°"})},
      {id:"air", label:"Air quality", html:STATE.aqi != null ? tr("Air") + " " + Math.round(STATE.aqi) + " · " + this.aqiLabel(STATE.aqi) : ""},
      {id:"sun", label:"Sunrise and sunset", html:dd.sunrise ? "🌅 " + hm(dd.sunrise[0]) + "  ·  🌇 " + hm(dd.sunset[0]) : "", emoji:true},
      {id:"moon", label:"Moon", html:moon(new Date()).join(" "), emoji:true},
      {id:"rain", label:"Rain or snow coming", html:STATE.rain || ""}];
  },
  aqiLabel(v){ return tr(v <= 50 ? "Good" : v <= 100 ? "Moderate" : v <= 150 ? "Unhealthy (sensitive)" : v <= 200 ? "Unhealthy" : "Very unhealthy"); },

  render(el){
    if (designed(this)) return designRender(el, this);
    const j = STATE.wx, s = this.s, st = slug(styleOf(this));
    if (!j){ el.innerHTML = '<div class="m-weather"><div class="m" data-part="msg">' + tr(STATE.noLoc ? "Set your location in Setup to see the weather" : STATE.wxErr ? "Weather unavailable" : "Loading weather…") + '</div></div>'; return; }
    const cur = j.current, dd = j.daily, w = wx(cur.weather_code, cur.is_day === 0);
    const P = (id, h) => '<span data-part="' + id + '">' + h + '</span>';
    const hm = x => new Date(x).toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});
    const temp = Math.round(cur.temperature_2m), hi = Math.round(dd.temperature_2m_max[0]), lo = Math.round(dd.temperature_2m_min[0]);
    const hiloTxt = tr("H {high} · L {low}", {high:hi + "°", low:lo + "°"});
    const airTxt = s.air && STATE.aqi != null ? tr("Air") + " " + Math.round(STATE.aqi) + " · " + this.aqiLabel(STATE.aqi) : "";
    const sunHtml = s.sun && dd.sunrise ? P("sun", "🌅 " + hm(dd.sunrise[0]) + " · 🌇 " + hm(dd.sunset[0])) + " · " + P("moon", moon(new Date()).join(" ")) : "";
    if (st === "report" || st === "gauge"){
      const W = el.clientWidth || 520, H = el.clientHeight || 180;
      const row = st === "report" ? W >= H * 1.75 : W >= H * 1.35;
      const wu = Math.max(12, Math.min(row ? H / (st === "report" ? 4.6 : 4.4) : H / 8.5, W / (row ? 17.5 : 8.5), 48));
      // text never drops below 15px: lines that do not fit the box are left out (lowest priority first) instead of being cut off
      const cw = 15 * .64, fitsW = (t, aw) => t.replace(/<[^>]*>/g, "").length * cw <= aw;
      const sunShort = s.sun && dd.sunrise ? P("sun", "🌅 " + hm(dd.sunrise[0]) + " · 🌇 " + hm(dd.sunset[0])) : "";
      const sunFor = aw => sunHtml && fitsW(sunHtml, aw) ? sunHtml : sunShort && fitsW(sunShort, aw) ? sunShort : "";
      if (st === "report"){
        const aw = (row ? W * .58 : W) - 40, lineH = Math.max(15, .54 * wu) * 1.25 + .32 * wu;
        const avail = row ? H - 24 : H - wu * 4.2 - 16;
        let left = Math.max(0, Math.floor(avail / lineH));
        const rainTxt = s.rain && STATE.rain ? STATE.rain : "";
        const want = {};
        if (s.hilo !== false && left > 0){ want.hilo = '<div class="wr-ln">' + P("hilo", hiloTxt) + '</div>'; left--; }
        if (rainTxt && left > 0){ const wrap = !fitsW(rainTxt, aw); if (!wrap || left > 1){ want.rain = '<div class="wr-ln wr-rn' + (wrap ? " wr-wrap" : "") + '" data-part="rain">' + rainTxt + '</div>'; left -= wrap ? 2 : 1; } }
        if (airTxt && left > 0 && fitsW(airTxt, aw)){ want.air = '<div class="wr-ln">' + P("air", airTxt) + '</div>'; left--; }
        const sunH = left > 0 ? sunFor(aw) : "";
        if (sunH) want.sun = '<div class="wr-ln">' + sunH + '</div>';
        const rows = ["hilo", "air", "sun", "rain"].filter(k => want[k]).map(k => want[k]);
        el.innerHTML = '<div class="m-weather ws-report' + (row ? " wr-row" : "") + '" style="--wu:' + wu.toFixed(1) + 'px">' +
          '<div class="wr-lead"><div class="wr-top"><div class="tt" data-part="temp" data-keep>' + temp + '°</div>' + (s.icon !== false ? '<div class="g" data-part="icon">' + w.g + '</div>' : "") + '</div>' +
          (s.cond !== false ? '<div class="wr-cond" data-part="cond">' + esc(w.t) + '</div>' : "") + '</div>' +
          (rows.length ? '<div class="wr-rows">' + rows.join("") + '</div>' : "") + '</div>';
      } else {
        const span = Math.max(1, hi - lo), frac = Math.max(0.04, Math.min(1, (temp - lo) / span));
        const svg = this.draw.arc(frac, {sweep:240, width:8, color:"var(--accent)"});
        const hd = (s.icon !== false ? '<span class="g" data-part="icon">' + w.g + '</span>' : "") + (s.cond !== false ? '<span data-part="cond">' + esc(w.t) + '</span>' : "");
        const aw = (row ? W * .5 : W) - 32, lineH = Math.max(15, .5 * wu) * 1.3 + .16 * wu;
        const dialH = Math.min(row ? H : H * .56, wu * 7.5);
        let left = Math.floor(((row ? H - 16 : H - dialH - wu * .7 - 8) - Math.max(16, .78 * wu) * 1.3) / lineH);
        const rainTxt = s.rain && STATE.rain ? STATE.rain : "", want = {};
        if (rainTxt && left > 0 && fitsW(rainTxt, aw)){ want.rain = '<div class="wg-rn" data-part="rain">' + rainTxt + '</div>'; left--; }
        if (airTxt && left > 0 && fitsW(airTxt, aw)){ want.air = '<div class="wg-sub">' + P("air", airTxt) + '</div>'; left--; }
        const sunH = left > 0 ? sunFor(aw) : "";
        if (sunH) want.sun = '<div class="wg-sub wg-sun">' + sunH + '</div>';
        const meta = (hd ? '<div class="wg-hd">' + hd + '</div>' : "") + ["air", "sun", "rain"].filter(k => want[k]).map(k => want[k]).join("");
        el.innerHTML = '<div class="m-weather ws-gauge' + (row ? " wg-row" : "") + '" style="--wu:' + wu.toFixed(1) + 'px">' +
          '<div class="wg-dial">' + svg + '<div class="wg-mid"><div class="tt" data-part="temp" data-keep>' + temp + '°</div></div>' +
          (s.hilo !== false ? '<div class="wg-ends" data-part="hilo"><span>' + lo + '°</span><span>' + hi + '°</span></div>' : "") + '</div>' +
          (meta ? '<div class="wg-meta">' + meta + '</div>' : "") + '</div>';
      }
      styleBox(el.firstChild, s, st, "Left");
      return;
    }
    const parts = [];
    if (s.cond !== false) parts.push(P("cond", esc(w.t)));
    if (s.hilo !== false) parts.push(P("hilo", hiloTxt));
    if (airTxt) parts.push(P("air", airTxt));
    let sub = "";
    if (s.sun && dd.sunrise){
      sub = P("sun", "🌅 " + hm(dd.sunrise[0]) + "  ·  🌇 " + hm(dd.sunset[0])) + "  ·  " + P("moon", moon(new Date()).join(" "));
    }
    const line = st === "compact" || st === "minimal";
    el.innerHTML = '<div class="m-weather ws-' + st + '"><div class="row">' + (s.icon !== false ? '<div class="g" data-part="icon">' + w.g + '</div>' : "") +
      '<div class="tt" data-part="temp" data-keep>' + temp + '°</div>' + (parts.length ? '<div class="m">' + parts.join(line ? "  ·  " : "<br>") + '</div>' : "") + '</div>' +
      (sub ? '<div class="s">' + sub + '</div>' : "") + (s.rain && STATE.rain ? '<div class="rn" data-part="rain">' + STATE.rain + '</div>' : "") + '</div>';
    styleBox(el.firstChild, s, st, "Right");
  }
});
