/* Note: a message in big type. Styles: Plain (the usual look), Heading (Editorial) and Divider (Instrument).
   Heading and Divider treat the first line as the headline and any other lines as smaller text under it. They fit the text to the box: it gets as big as the Text size
   setting (or a little bigger in a roomy box) allows, wraps instead of cutting, and when a lot of text meets a small box the last lines are left out before the headline is made tiny. */
Tile("note", {
  api:1, uses:[],
  title:"Note", cat:"Your own", size:[12, 8, 6, 4],
  desc:"A message in big type: Wi-Fi password for guests, a reminder, a welcome. Change it from here any time. Heading reads like a headline with a rule above it; Divider makes a section label with a rule beside it.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Plain", "Heading", "Divider"], default:"Follow theme", fam:{standard:"Plain", editorial:"Heading", instrument:"Divider"}, help:"Plain: the message in big type, as you typed it. Heading: the first line as a serif headline between rules, the other lines smaller under it. Divider: the first line as a spaced capital label with a rule beside it, the other lines smaller under it. Heading and Divider shrink to fit the box and wrap long lines."},
    text:{type:"list", share:false, label:"Text", help:"Each line shows on its own line. With Heading or Divider the first line is the headline.", placeholder:"Welcome home!", default:["Have a great day! 🌞"]},
    big:{type:"int", label:"Text size", default:44, min:20, max:120},
    align:{type:"choice", label:"Align", choices:["Left", "Center", "Right"], default:"Center"},
    color:{type:"color", label:"Text color", default:"#ffffff"},
    title:{type:"bool", label:"Show its name as a title", default:false}
  },
  css:`.m-note{display:flex;flex-direction:column}
    .m-note .tx{flex:1;display:flex;flex-direction:column;justify-content:center;line-height:1.2;overflow:hidden}
    .m-note .nt{flex:1 1 0;min-height:0;min-width:0;display:flex;flex-direction:column;justify-content:center;overflow:hidden;box-sizing:border-box;font-size:var(--S,40px);line-height:1.15;color:var(--nc,var(--text))}
    .m-note .nt-h{font-size:1em;min-width:0}
    .m-note .nt-s{font-size:max(15px,.5em);line-height:1.3;color:var(--ns,var(--fg2));min-width:0}
    .m-note .nt-s + .nt-s{margin-top:.15em}
    .m-note .nt-hd{font-family:Fraunces,Georgia,serif}
    .m-note .nt-hd .nt-h{font-weight:400;letter-spacing:-.01em}
    .m-note .nt-hd .nt-s{font-style:italic;margin-top:.12em}
    .m-note .nt-hd .nt-s:first-of-type{margin-top:.3em}
    .m-note .nt-hd .rl{flex:none;border-top:3px double var(--fg2);opacity:.75;margin:0 0 .3em}
    .m-note .nt-hd .rl.b{border-top:1px solid var(--fg3);margin:.35em 0 0}
    .m-note .nt-dv .nt-r{display:flex;align-items:center;gap:.55em;min-width:0}
    .m-note .nt-dv .nt-h{flex:0 1 auto;font-size:.8em;font-weight:600;letter-spacing:.14em;text-transform:uppercase;line-height:1.2}
    .m-note .nt-dv .ln{flex:1 1 1.5em;min-width:0;height:0;border-top:2px solid var(--line)}
    .m-note .nt-dv .ln.a{border-top:0;height:2px;background:linear-gradient(90deg,var(--accent) 0 2.4em,var(--line) 2.4em)}
    .m-note .nt-dv .ln.z{border-top:0;height:2px;background:linear-gradient(270deg,var(--accent) 0 2.4em,var(--line) 2.4em)}
    .m-note .nt-dv .nt-s{margin-top:.4em;font-size:max(15px,.42em)}`,
  cls:"m-note",
  render(el){
    const s = this.s, esc = x => this.esc(x), sty = this.styleName === "Heading" ? "heading" : this.styleName === "Divider" ? "divider" : "plain", styled = sty !== "plain";
    const lines = Array.isArray(s.text) ? s.text : s.text ? [String(s.text)] : [];
    const col = !s.color || String(s.color).toLowerCase() === "#ffffff" ? "var(--text)" : s.color;      // the default white follows the theme's text color
    const al = s.align === "Left" ? "left" : s.align === "Right" ? "right" : "center";
    el.classList.toggle("nt-on", styled);
    if (!styled){
      this.ntStop(el);
      el.innerHTML = (s.title ? '<h3>' + esc(this.name) + '</h3>' : "") + '<div class="tx" data-keep style="font-size:' + (+s.big || 44) + 'px;text-align:' + al + ';color:' + esc(col) + '">' +
        (lines.map(esc).join("<br>") || "&nbsp;") + '</div>';
      return;
    }
    el._ntData = {lines:lines.filter(l => String(l).trim()), sty, al, custom:col !== "var(--text)" ? col : "", big:+s.big || 44};
    el.innerHTML = (s.title ? '<h3>' + esc(this.name) + '</h3>' : "") + '<div class="nt" data-keep></div>';
    el._ntKey = "";
    this.ntFit(el);
    this.ntStart(el);
  },
  // the markup for the first n lines
  ntMarkup(D, n, esc){
    const L = D.lines.length ? D.lines.slice(0, n) : [" "], head = esc(L[0]), subs = L.slice(1).map(l => '<div class="nt-s">' + esc(l) + '</div>').join("");
    if (D.sty === "heading") return '<div class="rl"></div><div class="nt-h">' + head + '</div>' + subs + '<div class="rl b"></div>';
    return '<div class="nt-r">' + (D.al === "left" ? '<span class="nt-h">' + head + '</span><i class="ln a"></i>' : D.al === "right" ? '<i class="ln z"></i><span class="nt-h">' + head + '</span>' : '<i class="ln"></i><span class="nt-h">' + head + '</span><i class="ln"></i>') + '</div>' + subs;
  },
  ntStop(el){
    if (el._ntRaf && typeof cancelAnimationFrame === "function"){ cancelAnimationFrame(el._ntRaf); el._ntRaf = 0; }
    if (el._ntObs){ el._ntObs.disconnect(); el._ntObs = null; }
  },
  ntStart(el){
    const sched = () => { if (!el.isConnected){ this.ntStop(el); return; } if (!el._ntRaf && typeof requestAnimationFrame === "function") el._ntRaf = requestAnimationFrame(() => { el._ntRaf = 0; if (el.isConnected) this.ntFit(el); else this.ntStop(el); }); };
    sched();
    if (typeof ResizeObserver === "function" && !el._ntObs){ el._ntObs = new ResizeObserver(sched); el._ntObs.observe(el); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sched);
  },
  // choose how many lines show and how big: all lines when the text can stay at least half as big as the setting allows, otherwise fewer lines
  ntFit(el){
    const D = el._ntData, nt = el.querySelector(":scope > .nt"); if (!D || !nt) return;
    const z = parseFloat(getComputedStyle(nt).zoom) || 1, key = [nt.clientWidth, nt.clientHeight, z, D.sty, D.al, D.big, D.custom, D.lines.join("\n")].join("|");
    if (key === el._ntKey) return;
    el._ntKey = key;
    const esc = x => this.esc(x), W = el.clientWidth, H = el.clientHeight;
    const r = (W * H) / (innerWidth * innerHeight) / (this.size[0] * this.size[1] / (LC * LR));
    const up = Math.round(D.big * Math.min(1.8, Math.max(1, Math.sqrt(r || 1))));      // a roomy box lets the headline grow past the Text size setting
    const low = Math.ceil(D.sty === "divider" ? 22 / z : 20 / z);      // below this the headline is not a headline: lines are left out instead
    nt.style.color = ""; nt.style.setProperty("--nc", D.custom || "var(--text)"); nt.style.setProperty("--ns", D.custom || "var(--fg2)");
    nt.style.textAlign = D.al; nt.className = "nt " + (D.sty === "heading" ? "nt-hd" : "nt-dv"); nt.style.alignItems = D.al === "left" ? "stretch" : "stretch";
    const over = () => nt.scrollHeight > nt.clientHeight + 1 || nt.scrollWidth > nt.clientWidth + 1;
    const N = Math.max(1, D.lines.length), fitN = n => {
      nt.innerHTML = this.ntMarkup(D, n, esc);
      const set = S => nt.style.setProperty("--S", S + "px");
      set(low); if (over()) return 0;
      let lo = low, hi = up; set(hi); if (!over()) return hi;
      for (let i = 0; i < 9; i++){ const m = (lo + hi) / 2; set(m); if (over()) hi = m; else lo = m; }
      return Math.floor(lo * 2) / 2;
    };
    // every line when that costs the headline less than 30% of the size it could have alone; otherwise fewer lines
    const S1 = fitN(1);
    let pick = null;
    for (let n = N; n >= 2 && !pick; n--){ const S = fitN(n); if (S > 0 && S >= S1 * .7) pick = {n, S}; }
    if (!pick && S1 > 0) pick = {n:1, S:S1};
    if (!pick) pick = {n:1, S:low};
    nt.innerHTML = this.ntMarkup(D, pick.n, esc);
    nt.style.setProperty("--S", pick.S + "px");
    nt.dataset.lines = pick.n;
  }
});
