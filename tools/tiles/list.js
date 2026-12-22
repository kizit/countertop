/* List: a shopping list, to-do list or daily checklist kept on this dashboard, or mirrored from another app.
   Styles: Classic (the usual look), Ruled (Editorial), Compact (Instrument) and Quiet (Ruled without the progress track, pin note and footer; the Add field stays). The newer styles wrap long items instead of cutting them,
   fit as many columns and as much text as the box allows, and say "+N more" when something had to be left out. */
Tile("list", {
  title:"List", cat:"Lists & food", cls:"m-groc", size:[12, 12, 8, 6], feeds:["notes", "sales"], countRows:".gl",
  desc:"A shopping list, to-do list or daily checklist. Lists kept on this dashboard can be added to and ticked right on the tile, in Controls → Lists, or from your phone at /list. Turn on the daily reset in Controls → Lists to use any list as a daily checklist whose ticks clear every morning at 00:00 while the items stay.",
  settings:{
    style:{type:"choice", label:"Style", choices:["Follow theme", "Classic", "Ruled", "Compact", "Quiet"], default:"Follow theme", fam:{standard:"Classic", editorial:"Ruled", instrument:"Compact"}, help:"Classic: the usual list. Ruled: items on fine rules, with long ones wrapped. Compact: tighter rows and a progress track, in as many columns as fit. Quiet: just the items on fine rules and the Add field, with no progress track, pinned note or footer buttons. Ruled, Compact and Quiet show \"+N more\" when items had to be left out."},
    list:{type:"source", kind:"lists", label:"List", default:""},
    max:{type:"int", label:"Items to show", default:20, min:2, max:40},
    addBox:{type:"bool", label:"Add box on the tile", default:true, help:"Off: the tile only shows the items; add and edit them in Controls → Lists instead. The Quiet style always keeps the Add field."},
    done:{type:"choice", label:"Ticked items", choices:["Stay in place", "Move to the bottom"], default:"Move to the bottom"},
    saleTag:{type:"bool", label:"Tag items that are on sale this week", default:true, needs:"deals"},
    deals:{type:"bool", label:"Fill spare room with deals on things you usually buy", default:false, needs:"deals", help:"Classic style only."}
  },
  css:`.m-groc.editable .gl{grid-template-columns:1fr}
    .m-groc .prog{height:4px;border-radius:999px;background:var(--line);overflow:hidden;margin:0 0 8px;flex:none}
    .m-groc .prog i{display:block;height:100%;background:var(--accent);border-radius:999px;transition:width .2s}
    .m-groc .prog.all i{background:var(--ok)}
    .m-groc .add{display:flex;gap:8px;margin:2px 0 10px;flex:none}
    .m-groc .add input{flex:1;min-width:0;font:inherit;font-size:20px;padding:9px 13px;border-radius:12px;border:1px solid var(--line);background:var(--inset);color:inherit;outline:none}
    .m-groc .add input::placeholder{color:var(--dim)}
    .m-groc .add input:focus{border-color:var(--accent)}
    .m-groc .add button{font:inherit;font-size:26px;line-height:1;width:48px;border-radius:12px;border:0;background:var(--accent);color:var(--on-accent,#fff);cursor:pointer;flex:none}
    .m-groc.editable .gi{cursor:pointer}
    .m-groc .gi i.cb{width:28px;height:28px;border-radius:8px;border:2px solid var(--dim);background:transparent;opacity:1;display:flex;align-items:center;justify-content:center;font-size:17px;font-style:normal;color:var(--on-accent,#fff);flex:none;transition:background .15s,border-color .15s}
    .m-groc .gi.done i.cb{background:var(--accent);border-color:var(--accent)}
    .m-groc .gi > span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
    .m-groc .gi.done > span{text-decoration:line-through;opacity:.7}
    .m-groc .gi .rm{flex:none;color:var(--dim);font-size:24px;line-height:1;padding:2px 7px;border-radius:8px;cursor:pointer}
    .m-groc .gi .rm:active{color:var(--bad)}
    .m-groc .bar{display:flex;align-items:center;gap:10px;margin-top:8px;color:var(--dim);font-size:15px;flex:none}
    .m-groc .bar button{font:inherit;font-size:14px;line-height:1.2;min-height:28px;padding:6px 12px;border-radius:999px;background:var(--inset);border:0;color:var(--dim);cursor:pointer}
    .m-groc h3 small{float:right;color:var(--fg2)}
    .m-groc.mini .prog,.m-groc.mini .bar{display:none}
    .m-groc.mini .add{margin:0 0 6px}
    .m-groc.mini .add input{padding:5px 10px;font-size:16px}
    .m-groc.ls .lx{flex:1 1 0;min-height:0;display:flex;flex-direction:column;font-size:var(--lu,24px);line-height:1.22}
    .m-groc.ls .lr{flex:1 1 0;min-height:0;overflow:hidden;columns:var(--lc,1);column-gap:1.5em}
    .m-groc.ls .lr [hidden],.m-groc.ls .lx .more[hidden],.m-groc.ls .lx.nobar .bar{display:none}
    .m-groc.ls .gi{display:flex;flex-wrap:wrap;align-items:flex-start;gap:.5em;font-size:1em;padding:.3em 0;white-space:normal;overflow:visible;text-overflow:clip;break-inside:avoid}
    .m-groc.ls .gi > span:not(.rm){flex:1;min-width:0;overflow:visible;text-overflow:clip;overflow-wrap:break-word;flex-basis:5em}
    .m-groc.ls .gi.done > span:not(.rm){opacity:1;color:var(--dim)}
    .m-groc.ls .gi i{margin-top:.2em}
    .m-groc.ls .gi i.cb{width:1.5em;height:1.5em;font-size:.7em;margin-top:.12em;border:2px solid var(--dim)}
    .m-groc.ls .gi:not(.done) i.cb{background:transparent}
    .m-groc.ls .gi.done i.cb{background:transparent;border-color:var(--accent);color:var(--accent);font-weight:700}
    .m-groc.ls .gi .rm{order:4;flex:none;overflow:visible;text-overflow:clip;line-height:1.22;font-size:1em;padding:0 .35em;color:var(--dim)}
    .m-groc.ls .gi u{order:5;flex:0 0 auto;margin:0 0 .1em 1.55em;font-size:max(15px,.62em);color:var(--ok)}
    .m-groc.ls .lx .more{flex:none;font-size:max(15px,.72em);color:var(--dim);padding-top:.35em}
    .m-groc.ls .lx .bar{margin-top:.4em;font-size:max(15px,.62em);gap:.7em}
    .m-groc.ls .lx .bar button{font-size:max(15px,.62em);min-height:34px;padding:6px 14px;color:var(--fg)}
    .m-groc.ls h3 small{font-size:15px;color:var(--fg2)}
    .m-groc.ls .add{margin:2px 0 8px}
    .m-groc.ls-ruled .gi{border-bottom:1px solid var(--line);padding:.36em 0}
    .m-groc.ls-ruled .gi i.cb{border-radius:50%;border-width:1.5px}
    .m-groc.ls-ruled .add input{font-size:20px;padding:6px 2px;border:0;border-bottom:2px solid var(--dim);border-radius:0;background:transparent}
    .m-groc.ls-ruled .add input:focus{border-bottom-color:var(--accent)}
    .m-groc.ls .add button{background:transparent;border:2px solid var(--accent);color:var(--accent);padding:0}
    .m-groc.ls-ruled .add button{width:44px;border-radius:50%}
    .m-groc.ls-ruled .prog{height:2px;background:var(--line)}
    .m-groc.ls-ruled .bar,.m-groc.ls-ruled .gi.done > span:not(.rm),.m-groc.ls-ruled h3 small{color:var(--fg)}      /* the tile can sit almost straight on a bright background (the daytime sky), where the dimmed text is too faint */
    .m-groc.ls-quiet h3 small,.m-groc.ls-quiet .note,.m-groc.ls-quiet .prog,.m-groc.ls-quiet .bar{display:none}
    .m-groc.ls-compact .gi{padding:.16em 0;gap:.45em}
    .m-groc.ls-compact .gi i.cb{border-radius:.3em}
    .m-groc.ls-compact .lr{column-gap:1.3em}
    .m-groc.ls-compact .add input{font-size:17px;padding:5px 10px;border-radius:8px;border:1px solid var(--dim)}
    .m-groc.ls-compact .add button{font-size:22px;width:40px;border-radius:8px}
    .m-groc.ls-compact .prog{height:8px;background:var(--track,var(--line))}`,

  render(el){
    const s = this.s, max = s.max || 12, sty = styleOf(this), quiet = sty === "Quiet", styled = sty === "Ruled" || sty === "Compact" || quiet;
    el.classList.toggle("ls", styled); el.classList.toggle("ls-ruled", sty === "Ruled" || quiet); el.classList.toggle("ls-quiet", quiet); el.classList.toggle("ls-compact", sty === "Compact");
    if (!styled) this.lxStop(el);
    else el.classList.remove("two", "small");
    const src = (SOURCES.lists || []).find(x => x.id === s.list);
    const localSrc = !!(src && (!src.kind || src.kind === "This dashboard"));
    const d = s.list
      ? tileData(this, "/notes?list=" + encodeURIComponent(s.list), localSrc ? 5 : 30)
      : STATE.notes;
    const local = d ? ((d.source === "local" || d.source === "dashboard") && !d.readonly) : localSrc;
    el.classList.toggle("editable", local);
    const daily = !!(d && d.daily);
    const name = this.it.name || (d && d.list) || (src && src.name) || this.name;
    const rawItems = (d && d.items) || [];
    const doneCount = rawItems.filter(i => i.done).length, leftCount = rawItems.length - doneCount;
    const sub = local
      ? (daily
        ? (rawItems.length ? (leftCount ? tr("{n} to go", {n:leftCount}) : tr("all done ✓")) : tr("ticks reset at 00:00"))
        : tr("kept on this dashboard"))
      : (d && d.source === "reminders" ? tr("from Reminders")
        : d && (d.source === "pushed" || d.source === "url") ? tr("from {via}", {via: d.via || tr("another app")})
        : tr("add from your phone: {host}/list", {host: location.host}));
    const doneAll = local && daily && rawItems.length > 0 && leftCount === 0;      // a daily checklist with everything ticked; clears when the ticks reset
    el.classList.toggle("em", doneAll);
    let h = '<h3><span>' + esc(name) + '</span><small' + (doneAll ? ' class="pill"' : '') + '>' + esc(sub) + '</small></h3>';
    if (!d){ el.innerHTML = h + '<div class="empty">' + esc(tr("Loading…")) + '</div>'; return; }
    if (d.note && !quiet) h += '<div class="note">📌 ' + esc(d.note) + '</div>';

    if (local){
      const oldForm = el.querySelector(":scope > form.add");      // the live field is kept, not rebuilt: what someone is typing, the cursor and a keyboard stay where they are
      let items = rawItems.slice();
      if (s.done !== "Stay in place") items = items.filter(i => !i.done).concat(items.filter(i => i.done));
      const addBox = s.addBox !== false || quiet, cap = styled ? Math.max(1, max) : max;
      const row = i => {
        const dl = !daily && !i.done && s.saleTag !== false && dealFor(i.text);
        return '<div class="gi' + (i.done ? " done" : "") + '" data-id="' + esc(i.id) + '"><i class="cb">' + (i.done ? "✓" : "") + '</i><span>' + esc(i.text) + '</span>' +
          (dl ? '<u>🏷 ' + esc(dl.price) + ' ' + esc(dl.store) + '</u>' : "") +
          '<span class="rm" data-rm="' + esc(i.id) + '" title="' + esc(tr("Delete")) + '">×</span></div>';
      };
      if (items.length && !quiet && (daily || sty === "Compact")){
        const pct = Math.round(100 * doneCount / items.length);
        h += '<div class="prog' + (leftCount === 0 ? " all" : "") + '"><i style="width:' + pct + '%"></i></div>';
      }
      if (addBox) h += '<form class="add"><input type="text" maxlength="80" placeholder="' + esc(tr(daily ? "Add something for today…" : "Add something…")) + '" autocomplete="off" autocapitalize="sentences"><button type="button" class="addbtn" title="' + esc(tr("Add")) + '">+</button></form>';
      let bar = "";
      if (items.length && !quiet){
        const btn = daily
          ? '<button data-op="reset" title="' + esc(tr("Untick everything now")) + '">' + esc(tr("Untick all")) + '</button>'
          : (doneCount ? '<button data-op="clear_done" title="' + esc(tr("Remove ticked items")) + '">' + esc(tr("Clear checked")) + '</button>' : "");
        bar = '<div class="bar"><span>' + esc(tr(daily ? "{done} / {total} done · resets at 00:00" : "{done} / {total} done", {done:doneCount, total:items.length})) + '</span>' + btn + '</div>';
      }
      if (styled){
        el._lxExtra = Math.max(0, items.length - cap);
        h += items.length
          ? '<div class="lx" data-keep><div class="lr">' + items.slice(0, cap).map(row).join("") + '</div><div class="more" hidden></div>' + bar + '</div>'
          : '<div class="empty">' + esc(tr(addBox ? "Nothing on the list yet — add the first item above…" : "Nothing on the list yet")) + '</div>';
      } else {
        h += items.length
          ? '<div class="gl" data-keep>' + items.slice(0, max).map(row).join("") + '</div>' +
            (items.length > max ? '<div class="empty" data-past="' + (items.length - max) + '">' + esc(tr("+{n} more", {n: items.length - max})) + '</div>' : "")
          : '<div class="empty">' + esc(tr(addBox ? "Nothing on the list yet — add the first item above…" : "Nothing on the list yet")) + '</div>';
        h += bar;
      }
      this.keepForm(el, h, oldForm);
      if (styled && el.querySelector(":scope > .lx")) this.lxStart(el);
      else this.lxStop(el);
      if (!el._listBound){
        el._listBound = true;
        el.addEventListener("submit", e => {
          e.preventDefault();
          if (EDIT.on || PREVIEW) return;
          const box = el.querySelector(".add input");
          const text = box ? box.value.trim() : "";
          if (!text) return;
          box.value = "";
          this.post("add", {text});
        });
        el.addEventListener("click", e => {
          if (EDIT.on || PREVIEW) return;
          const add = e.target.closest(".addbtn");
          if (add){
            const box = el.querySelector(".add input");
            const text = box ? box.value.trim() : "";
            if (text){ box.value = ""; this.post("add", {text}); }
            return;
          }
          const rm = e.target.closest("[data-rm]");
          if (rm){ e.stopPropagation(); this.post("remove", {id: rm.getAttribute("data-rm")}); return; }
          const op = e.target.closest("[data-op]");
          if (op){ this.post(op.getAttribute("data-op"), {}); return; }
          const row = e.target.closest(".gi[data-id]");
          if (row) this.post("toggle", {id: row.getAttribute("data-id")});
        });
      }
      return;
    }

    const open = rawItems.filter(i => !i.done);
    if (styled){
      const cap = Math.max(1, max);
      el._lxExtra = Math.max(0, open.length - cap);
      h += open.length
        ? '<div class="lx" data-keep><div class="lr">' + open.slice(0, cap).map(i => { const dl = s.saleTag !== false && dealFor(i.text);
          return '<div class="gi"><i></i><span>' + esc(i.text) + '</span>' + (dl ? '<u>🏷 ' + esc(dl.price) + ' ' + esc(dl.store) + '</u>' : "") + '</div>'; }).join("") + '</div><div class="more" hidden></div></div>'
        : '<div class="empty">' + (d.error ? (d.source === "reminders" ? esc(tr("Reminders didn't answer yet")) : esc(d.error)) : esc(tr("Nothing on the list 🎉"))) + '</div>';
      el.innerHTML = h;
      if (el.querySelector(":scope > .lx")) this.lxStart(el); else this.lxStop(el);
      return;
    }
    this.lxStop(el);
    h += open.length ? '<div class="gl" data-keep>' + open.slice(0, max).map(i => { const dl = s.saleTag !== false && dealFor(i.text);
      return '<div class="gi"><i></i><span>' + esc(i.text) + '</span>' + (dl ? '<u>🏷 ' + esc(dl.price) + ' ' + esc(dl.store) + '</u>' : "") + '</div>'; }).join("") + '</div>' +
      (open.length > max ? '<div class="empty" data-past="' + (open.length - max) + '">' + esc(tr("+{n} more", {n: open.length - max})) + '</div>' : "")
      : '<div class="empty">' + (d.error ? (d.source === "reminders" ? esc(tr("Reminders didn't answer yet")) : esc(d.error)) : esc(tr("Nothing on the list 🎉"))) + '</div>';
    // spare room: extras that give way as the list grows
    const blocks = [];
    const SD = deals().filter(x => x.why !== "onlist");
    if (s.deals && SD.length){
      blocks.push('<div class="fb sl"><small>' + esc(tr("On sale · things you usually buy")) + '</small><div class="dl">' + SD.slice(0, 6).map(dealRow).join("") + '</div></div>');
    }
    h += '<div class="filler">' + blocks.join("") + '</div>';
    el.innerHTML = h;

    // narrow tile: one item per line; if that overflows, two columns; then smaller text
    el.classList.remove("two", "small");
    const gl = el.querySelector(".gl");
    if (gl && el.clientWidth < 600){
      el.classList.add("narrow");
      if (el.scrollHeight > el.clientHeight + 2) el.classList.add("two");
      // two columns that would cut item names short are no help: stay in one column and use smaller text instead
      if (el.classList.contains("two") && [...gl.querySelectorAll(".gi > span:not(.rm)")].some(t => t.scrollWidth > t.clientWidth + 1)) el.classList.remove("two");
      if (el.scrollHeight > el.clientHeight + 2) el.classList.add("small");
    } else el.classList.remove("narrow");
    // show only the extras that fit; the list always wins
    const f = el.querySelector(".filler"), fb = [...f.children];
    requestAnimationFrame(() => {
      let room = f.clientHeight;
      fb.forEach(b => {
        b.hidden = false;
        if (b.classList.contains("sl")){                       // trim deals to fit before giving up the block
          const rows = [...b.querySelectorAll(".dr")];
          while (b.offsetHeight + 14 > room && rows.length > 2) rows.pop().remove();
        }
        const need = b.offsetHeight + 14; if (need > room) b.hidden = true; else room -= need;
        if (b.classList.contains("sl")) STATE.salesShown = b.hidden ? 0 : b.querySelectorAll(".dr").length;
      });
      if (!f.querySelector(".sl")) STATE.salesShown = 0;
    });
  },

  // draw html into the tile, but keep the Add field that is already on screen (the same element) so a redraw never touches what someone is typing,
  // the cursor, a keyboard on the screen or the "unsent text" the dashboard is protecting
  keepForm(el, html, oldForm){
    const tpl = document.createElement("template"); tpl.innerHTML = html;
    const nf = [...tpl.content.children].find(n => n.matches("form.add"));
    if (!oldForm || !nf || !oldForm.isConnected){ el.innerHTML = html; return; }
    const oi = oldForm.querySelector("input"), ni = nf.querySelector("input"), ob = oldForm.querySelector("button"), nb = nf.querySelector("button");
    if (oi && ni) oi.placeholder = ni.placeholder;
    if (ob && nb) ob.title = nb.title;
    const before = [], after = []; let seen = false;
    for (const n of [...tpl.content.childNodes]){ if (n === nf){ seen = true; continue; } (seen ? after : before).push(n); }
    for (const n of [...el.childNodes]) if (n !== oldForm) n.remove();
    before.forEach(n => el.insertBefore(n, oldForm));
    after.forEach(n => el.appendChild(n));
  },
  // Ruled and Compact: fit the rows to the box. Every row is drawn, then the text size and the number of columns are chosen so that everything shows;
  // when it cannot, as many rows as fit are shown and the rest are counted in "+N more" (nothing is cut with "…")
  lxStop(el){
    if (el._lxRaf && typeof cancelAnimationFrame === "function"){ cancelAnimationFrame(el._lxRaf); el._lxRaf = 0; }
    if (el._lxObs){ el._lxObs.disconnect(); el._lxObs = null; }
    el._lxKey = ""; el._lxHeld = null;
  },
  lxStart(el){
    el._lxKey = "";
    const run = () => { el._lxRaf = 0; if (!el.isConnected){ this.lxStop(el); return; } this.lxFit(el); };
    run();
    const sched = () => { if (!el.isConnected){ this.lxStop(el); return; } if (!el._lxRaf && typeof requestAnimationFrame === "function") el._lxRaf = requestAnimationFrame(run); };
    sched();
    if (typeof ResizeObserver === "function" && !el._lxObs){ el._lxObs = new ResizeObserver(sched); el._lxObs.observe(el); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sched);
  },
  lxFit(el){
    const lx = el.querySelector(":scope > .lx"), lr = lx && lx.querySelector(".lr"), more = lx && lx.querySelector(".more"); if (!lr) return;
    const rows = [...lr.children], N = rows.length, extra = el._lxExtra || 0;
    const compact = el.classList.contains("ls-compact"), base = compact ? 20 : 25;
    const z = parseFloat(getComputedStyle(lx).zoom) || 1;      // the box's text size scales this part; text must stay readable (15px) after it
    const floor = Math.ceil(15 / z), top = Math.max(base, floor), low = Math.max(floor, Math.round(top * .74));
    const sizes = []; for (let u = top; u >= low; u = Math.round(u * .92)) { sizes.push(u); if (u === low) break; }
    if (sizes[sizes.length - 1] !== low) sizes.push(low);
    // while a finger is down or the Add field has the cursor, the arrangement stays as it was (rows may still come and go)
    const a = document.activeElement, held = typeof UIX === "object" && ((a && el.contains(a) && uixIsField(a)) || (UIX.down && el.contains(document.querySelector(":hover") || el)));
    const key = [lr.clientWidth, lr.clientHeight, z, el._lxExtra, rows.map(r => r.textContent + (r.classList.contains("done") ? "1" : "0")).join("\n"), !!lx.querySelector(".bar")].join("|");
    if (key === el._lxKey) return;
    el._lxKey = key;
    const gap = 1.5, cols = u => { const w = lr.clientWidth, minW = 10 * u; return Math.max(1, Math.min(3, Math.floor((w + gap * u) / (minW + gap * u)))); };
    const apply = (u, c, bar) => { lx.style.setProperty("--lu", u + "px"); lx.style.setProperty("--lc", c); lx.classList.toggle("nobar", !bar); };
    const fitsN = n => {
      rows.forEach((r, i) => { r.hidden = i >= n; });
      const hid = extra + N - n; more.hidden = hid <= 0; if (hid > 0) more.textContent = tr("+{n} more", {n:hid});
      return !rows.some(r => r.getClientRects().length > 1) && lr.scrollHeight <= lr.clientHeight + 1 && lr.scrollWidth <= lr.clientWidth + 1;
    };
    // one layout per candidate (text size, columns, bar): measure every row, then count how many fit by filling the columns one after another
    // (a balanced fill never needs more room than this, so what this says fits does fit)
    const rowsFor = (u, c, bar, moreOn) => {
      apply(u, c, bar); rows.forEach(r => { r.hidden = false; });
      more.hidden = !moreOn; if (moreOn) more.textContent = tr("+{n} more", {n:99});
      const H = lr.clientHeight, hs = rows.map(r => r.getClientRects().length > 1 ? 1e6 : r.offsetHeight);      // a row taller than the column is split over two and then measures too short: it doesn't fit
      let col = 1, y = 0, n = 0;
      for (const h of hs){
        if (h > H) break;
        if (y + h > H){ col++; y = 0; if (col > c) break; }
        y += h; n++;
      }
      // more columns never cut an item's words short: a candidate whose columns are too narrow for the longest word is no candidate
      if (c > 1 && rows.some(r => { const t = r.querySelector(":scope > span:not(.rm)"); return t && t.scrollWidth > t.clientWidth + 1; })) return -1;
      return n;
    };
    let pick = held && el._lxHeld ? el._lxHeld : null;
    if (!pick){
      const hasBar = !!lx.querySelector(".bar");
      let best = null;
      outer: for (const bar of hasBar ? [true, false] : [false]) for (const u of sizes) for (let c = 1; c <= cols(u); c++){
        if (rowsFor(u, c, bar, extra > 0) === N){ pick = {u, c, bar}; break outer; }
        const n = rowsFor(u, c, bar, true);      // not everything fits, so the "+N more" line will take room too
        if (!best || n > best.n) best = {u, c, bar, n};      // ties keep the larger text and fewer columns
      }
      if (!pick){      // it will not all fit: the most rows at a comfortable size; the bar goes if that shows noticeably more
        const withBar = hasBar ? best : null;
        pick = best;
        if (hasBar && withBar && withBar.bar === false && withBar.n < Math.min(3, N)) pick = withBar;
      }
      el._lxHeld = pick;
    }
    let n = rowsFor(pick.u, pick.c, pick.bar, extra > 0);
    if (n < N) n = rowsFor(pick.u, pick.c, pick.bar, true);      // something is left out: the "+N more" line takes room too
    n = Math.max(n, Math.min(1, N));
    apply(pick.u, pick.c, pick.bar);
    while (!fitsN(n) && n > Math.min(1, N)) n--;      // the real layout has the last word
  },

  post(op, extra){
    const lid = this.s.list || (this._fd && this._fd.data && this._fd.data.id) || (STATE.notes && STATE.notes.id) || "";
    fetch("/notes", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(Object.assign({op, list:lid}, extra || {}))})
      .then(r => r.json())
      .then(j => {
        if (this._fd){ this._fd.data = j; this._fd.at = Date.now(); }
        if (!this.s.list) STATE.notes = j;
        render(this.id);
      })
      .catch(() => {});
  }
});
