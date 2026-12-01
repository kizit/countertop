// Agenda's styles in the dashboard, in Chromium (tools/tiles/agenda.js):
//   - Follow theme gives List (today's look) under Standard, Timetable under Editorial and Timeline under Instrument; an explicit style wins (Day periods is explicit only)
//   - List is drawn exactly as before (no style classes, the usual markup, "How many events" still limits it)
//   - Day periods, Timetable and Timeline use content-aware explicit column packing in all five box shapes, without overflow or empty columns
//   - "+N more" appears whenever events were left out, is exact even above 40 events, and is never silently dropped
//   - Long titles stay readable in spacious boxes, repeat badges are never clipped by truncation, and narrow boxes stack time above title
//   - Group context continues across column breaks (continuation heading when a group spans columns), and Day periods does not duplicate "All day"
//   - A (cont.) heading is as readable as any heading (no opacity), and a title is not cut with an ellipsis when its box has room
//   - Every text element in all new styles stays >= 15px, and live resize / density / font / family changes recalculate cleanly without dropping events
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/agenda-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("agenda-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("agenda"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "agenda" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "agenda" });
    const out = {};
    for (const [shape, size] of [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]]) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=agenda" + size, { waitUntil: "load" });
      await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type]:not(.tc)")?.clientWidth), shape, 10000);
      out[shape] = await page.evaluate(async (shape) => {
        const m = Object.values(MODULES).find(x => x.type === "agenda"), r = {};
        const mk = n => { const a = []; for (let i = 0; i < n; i++) a.push({ summary: "Event " + (i + 1), start: new Date(Date.now() + (i * 45 + 20) * 60e3 + (i > 5 ? i * 5 * 3600e3 : 0)).toISOString(), color: i % 2 ? "#3ba55d" : "#7cb7ff", cal: "x", rep: i === 1 ? "every Tue" : undefined }); return a; };
        const mkLong = () => [
          { summary: "Dentist", start: new Date(Date.now() + 40 * 60e3).toISOString(), color: "#3ba55d", cal: "x" },
          { summary: "Lincoln Elementary spring concert and potluck supper in the gym", start: new Date(Date.now() + 3 * 3600e3).toISOString(), color: "#ff8a5c", cal: "x", rep: "every Tue" },
          { summary: "Call the plumber about the upstairs bathroom", start: new Date(Date.now() + 26 * 3600e3).toISOString(), color: "#c792ea", cal: "x" }
        ];
        const mkAllDay = () => [
          { summary: "Picture day", start: new Date().toISOString().slice(0, 10), allDay: true, color: "#ffd166", cal: "x" },
          { summary: "Dentist", start: new Date(Date.now() + 2 * 3600e3).toISOString(), color: "#7cb7ff", cal: "x" }
        ];
        const mkTmrw = () => [
          { summary: "Trash day", start: new Date(Date.now() + 25 * 3600e3).toISOString(), color: "#3ba55d", cal: "x", rep: "every Thu" },
          { summary: "Team meeting", start: new Date(Date.now() + 28 * 3600e3).toISOString(), color: "#7cb7ff", cal: "x" }
        ];
        const inspect = () => {
          const c = document.querySelector("[data-type=agenda]:not(.tc)"), ag = c.querySelector(".ag"), more = c.querySelector(".more");
          const cs = (e, p) => getComputedStyle(e, p);
          const cols = ag ? [...ag.querySelectorAll(".ag-col")] : [];
          const colOver = cols.some(col => col.scrollHeight > ag.clientHeight + 1 || col.scrollWidth > col.clientWidth + 1);
          const shown = c.querySelectorAll(".ev:not(.now)").length;
          const fonts = ag ? [...ag.querySelectorAll(".tm,.tt,.tt-txt,.gh,.gl,.rep,.more")].filter(e => cs(e).display !== "none").map(e => parseFloat(cs(e).fontSize)) : [];
          const rep = ag && ag.querySelector(".rep"), repTt = rep && rep.closest(".tt");
          const repVisible = rep && repTt ? rep.getBoundingClientRect().right <= repTt.getBoundingClientRect().right + 1.5 && rep.getBoundingClientRect().width > 10 : null;
          const col2First = cols[1] && cols[1].firstElementChild ? cols[1].firstElementChild.className : "";
          // a "(cont.)" heading keeps the heading's own readable color: no opacity on it or on its label
          const heads = ag ? [...ag.querySelectorAll(".gh")] : [], contH = heads.filter(e => e.classList.contains("cont")), plain = heads.find(e => !e.classList.contains("cont"));
          const hc = e => cs(e.querySelector(".gl") || e), contOk = contH.every(e => cs(e).opacity === "1" && hc(e).opacity === "1" && (!plain || hc(e).color === hc(plain).color));
          return {
            contCount: contH.length, contOk, ellipsis: ag ? ag.textContent.includes("…") : false,
            style: styleOf(m), cls: c.className, html: c.innerHTML, shown,
            more: more ? +more.textContent.replace(/\D/g, "") : 0,
            over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 || !!ag && (ag.scrollHeight > ag.clientHeight + 1 || ag.scrollWidth > ag.clientWidth + 1 || colOver),
            now: !!c.querySelector(".now"), colors: [...c.querySelectorAll(".ev[style]")].length,
            cols: cols.length, emptyCols: cols.filter(x => !x.children.length).length,
            stacked: !!ag && ag.classList.contains("stacked"), wrap: !!ag && ag.classList.contains("wrap"),
            wrapLines: ag ? +(ag.style.getPropertyValue("--ag-wl") || 1) : 1,
            minFont: fonts.length ? Math.min(...fonts) : 99, repVisible, col2First,
            adTmCount: ag ? ag.querySelectorAll(".ev.ad .tm").length : 0,
            adCount: ag ? ag.querySelectorAll(".ev.ad").length : 0,
            py: ag ? parseFloat(ag.style.getPropertyValue("--ag-py")) || 0 : 0,
            hasH3: !!c.querySelector("h3:not(.cut)"),
            fullText: ag ? ag.textContent : ""
          };
        };
        const draw = async (fam, evs, style) => {
          STATE.events = Array.isArray(evs) ? evs : mk(evs);
          THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase();
          m.s.style = style || "Follow theme";
          render(m.id); await new Promise(res => setTimeout(res, 100));
          return inspect();
        };
        r.saved = m.s.style;
        r.list = await draw("Standard", 3);
        r.tt = await draw("Editorial", 3); r.tl = await draw("Instrument", 3); r.per = await draw("Standard", 3, "Day periods");
        r.explicit = await draw("Instrument", 3, "Timetable");
        r.many = {}; r.few = {}; r.one = {}; r.long = {}; r.tmrw = {};
        for (const [k, fam, sty] of [["per", "Standard", "Day periods"], ["tt", "Editorial", ""], ["tl", "Instrument", ""]]) {
          r.many[k] = await draw(fam, 65, sty);      // above the old 40-event cap
          r.few[k] = await draw(fam, 2, sty);
          r.one[k] = await draw(fam, 1, sty);
          r.long[k] = await draw(fam, mkLong(), sty);
          r.tmrw[k] = await draw(fam, mkTmrw(), sty);
        }
        r.allDayPer = await draw("Standard", mkAllDay(), "Day periods");
        r.count = await draw("Standard", 65);
        // Sparse 1-event long title check (should read in full via 3-4 line wrapping)
        r.oneLong = await draw("Editorial", [{ summary: "Parent-teacher conference with Ms. Alvarez", start: new Date(Date.now() + 2 * 3600e3).toISOString(), color: "#7cb7ff", cal: "x" }]);
        // Timeline color tokens check
        await draw("Instrument", mk(3));
        const c = document.querySelector("[data-type=agenda]:not(.tc)"), cs = (e, p) => getComputedStyle(e, p), rs = getComputedStyle(document.documentElement);
        const dotB = cs(c.querySelector(".ev:not(.now) .dt"), "::before"), rail = cs(c.querySelector(".dt"), "::after");
        r.tlStyle = { dotBorder: dotB.borderTopColor, dotW: dotB.borderTopWidth, dotFill: dotB.backgroundColor, rail: rail.backgroundColor, track: rs.getPropertyValue("--track"), fg: cs(c.querySelector(".ev:not(.now) .tt")).color };
        // Live resize, density, font, textScale, Smart Stack reveal, determinism, cleanup and performance checks (on large box)
        if (shape === "large") {
          await draw("Editorial", 18);
          const slot = c.closest(".slot"), origCol = slot.style.getPropertyValue("--slot-col"), origRow = slot.style.getPropertyValue("--slot-row");
          const beforeLarge = inspect();
          // Determinism: re-running layoutAg on the same state produces identical HTML
          c._agKey = ""; m.layoutAg(c);
          const deterministic = inspect().html === beforeLarge.html;
          // Live resize: large -> small -> large
          slot.style.setProperty("--slot-col", "1 / span 8"); slot.style.setProperty("--slot-row", "1 / span 10");
          await new Promise(res => setTimeout(res, 160));
          const afterSmall = inspect();
          slot.style.setProperty("--slot-col", origCol); slot.style.setProperty("--slot-row", origRow);
          await new Promise(res => setTimeout(res, 160));
          const afterRestore = inspect();
          // Density change: Compact vs Roomy
          document.documentElement.style.setProperty("--pad-y", "10px"); document.documentElement.style.setProperty("--pad-x", "14px");
          render(m.id); await new Promise(res => setTimeout(res, 100));
          const compact = inspect();
          document.documentElement.style.setProperty("--pad-y", "20px"); document.documentElement.style.setProperty("--pad-x", "26px");
          render(m.id); await new Promise(res => setTimeout(res, 100));
          const roomy = inspect();
          // Font change
          document.documentElement.style.setProperty("--font", '"Fraunces", Georgia, serif');
          render(m.id); await new Promise(res => setTimeout(res, 100));
          const fontChanged = inspect();
          // Dashboard textScale scaling (0.8 and 1.25): 15px floor must hold
          document.documentElement.style.setProperty("--ts", "0.8");
          render(m.id); await new Promise(res => setTimeout(res, 100));
          const scaleDown = inspect();
          document.documentElement.style.setProperty("--ts", "1.25");
          render(m.id); await new Promise(res => setTimeout(res, 100));
          const scaleUp = inspect();
          document.documentElement.style.removeProperty("--pad-y"); document.documentElement.style.removeProperty("--pad-x"); document.documentElement.style.removeProperty("--font"); document.documentElement.style.removeProperty("--ts");
          // Smart Stack hidden (stk-off) -> revealed transition
          c.classList.add("stk-off");
          STATE.events = mk(15); m.s.style = "Follow theme"; THEMEV.tileStyle = "Instrument"; document.documentElement.dataset.family = "instrument";
          m.render(c); await new Promise(res => setTimeout(res, 80));
          const whileHidden = c.querySelectorAll(".ev:not(.now)").length;
          c.classList.remove("stk-off");
          await new Promise(res => setTimeout(res, 180));
          const afterReveal = inspect();
          // Performance: time 30 layoutAg runs on 65-event schedule
          await draw("Editorial", 65);
          const times = [];
          for (let i = 0; i < 30; i++) {
            c._agKey = "";
            const t0 = performance.now();
            m.layoutAg(c);
            times.push(performance.now() - t0);
          }
          times.sort((a, b) => a - b);
          const perf = { meanMs: +(times.reduce((a, b) => a + b, 0) / times.length).toFixed(2), p95Ms: +times[Math.floor(times.length * 0.95)].toFixed(2), maxMs: +times[times.length - 1].toFixed(2) };
          // Cleanup on switch back to Standard List
          const backToList = await draw("Standard", 18);
          const cleanedOnList = !c._agObs && !c._agData && !c._agRaf;
          // Cleanup when a styled tile is disconnected from the DOM
          await draw("Editorial", 6);
          const hadObs = !!c._agObs;
          const parent = c.parentNode;
          parent.removeChild(c);
          await new Promise(res => setTimeout(res, 60));
          const cleanedOnDisconnect = !c._agObs && !c._agData && !c._agRaf;
          parent.appendChild(c);
          r.live = { beforeLarge, deterministic, afterSmall, afterRestore, compact, roomy, fontChanged, scaleDown, scaleUp, whileHidden, afterReveal, perf, backToList, cleanedOnList, hadObs, cleanedOnDisconnect };
        }
        m.s.style = r.saved;
        return r;
      }, shape);
    }
    for (const [shape, r] of Object.entries(out)) {
      assert.equal(r.saved, "Follow theme", shape + ": the saved style stays Follow theme");
      assert.equal(r.list.style, "List"); assert.doesNotMatch(r.list.cls, /as-(per|tt|tl)/, "List has no style classes"); assert.doesNotMatch(r.list.html, /class="ag"/); assert.match(r.list.html, /<div class="li" data-keep(="")?/, "List keeps the usual markup");
      assert.equal(r.tt.style, "Timetable"); assert.match(r.tt.cls, /as-tt/); assert.equal(r.tl.style, "Timeline"); assert.match(r.tl.cls, /as-tl/);
      assert.equal(r.per.style, "Day periods"); assert.match(r.per.cls, /as-per/); assert.equal(r.explicit.style, "Timetable", "an explicit style beats the theme's family");
      assert.ok(r.tl.now, shape + ": the timeline marks now"); assert.doesNotMatch(r.tt.cls, /as-tl/);
      // Day periods should not duplicate "All day" in the event time cell
      assert.equal(r.allDayPer.adCount, 1, shape + ": Day periods marks today's all-day event");
      assert.equal(r.allDayPer.adTmCount, 0, shape + ": Day periods omits duplicate All day time label");
      // Sparse 1-event long title reads in full (no truncation) in every box shape
      assert.equal(r.oneLong.over, false, shape + ": 1-event long title does not overflow");
      assert.ok(r.oneLong.fullText.includes("Parent-teacher conference with Ms. Alvarez"), shape + ": 1-event long title reads in full without truncation");
      for (const k of ["tt", "tl", "per"]) {
        for (const [tag, res] of [["3", r[k]], ["few", r.few[k]], ["one", r.one[k]], ["long", r.long[k]], ["tmrw", r.tmrw[k]], ["many", r.many[k]]]) {
          assert.equal(res.over, false, shape + " " + k + " (" + tag + ") does not overflow");
          assert.equal(res.emptyCols, 0, shape + " " + k + " (" + tag + ") has no empty columns");
          assert.ok(res.shown >= 1, shape + " " + k + " (" + tag + ") shows an event");
          assert.ok(res.minFont >= 15, shape + " " + k + " (" + tag + "): smallest text is " + res.minFont + "px");
          assert.equal(res.hasH3, true, shape + " " + k + " (" + tag + ") keeps the tile heading");
        }
        assert.equal(r.few[k].more, 0, shape + " " + k + ": no +N more when everything is shown");
        assert.equal(r.one[k].shown, 1, shape + " " + k + ": 1-event scene shows 1 event");
        assert.equal(r.one[k].more, 0, shape + " " + k + ": 1-event scene has no +N more");
        assert.equal(r.tmrw[k].over, false, shape + " " + k + ": tomorrow-only does not overflow");
        // >40 events: no arbitrary 40 cap, exact overflow count from full 65-event list
        const m = r.many[k];
        if (m.shown < 65) assert.equal(m.more, 65 - m.shown, shape + " " + k + ": +N more is exact for 65 events");
        else assert.equal(m.more, 0);
        assert.ok(m.colors >= m.shown, shape + " " + k + ": every event keeps its calendar color");
        assert.equal(m.contOk, true, shape + " " + k + ": (cont.) headings keep full opacity and the heading color (contrast)");
        if (shape === "large" || shape === "wide") assert.ok(!r.long[k].ellipsis, shape + " " + k + " long: no title is cut with an ellipsis when the box has room");
        // Long titles in large: single column, all 3 shown, repeat badge visible (not clipped!)
        if (shape === "large") {
          assert.equal(r.long[k].cols, 1, "large " + k + " long: stays 1 column instead of leaving empty 2nd column");
          assert.equal(r.long[k].shown, 3, "large " + k + " long: shows all 3 events");
          assert.equal(r.long[k].repVisible, true, "large " + k + " long: repeat badge is visible, not clipped");
        }
        // Narrow boxes stack time above title for readability
        if (shape === "small" || shape === "tall") {
          assert.equal(r.long[k].stacked, true, shape + " " + k + ": stacks time above title in narrow box");
        }
        // Multi-column busy schedule preserves group heading at top of column 2
        if ((shape === "large" || shape === "wide") && m.cols >= 2) {
          assert.match(m.col2First, /\bgh\b/, shape + " " + k + ": column 2 starts with a group/continuation heading");
        }
      }
      if (shape !== "small") for (const k of ["tt", "tl", "per"]) assert.equal(r.few[k].shown, 2, shape + " " + k + ": both events shown");
      assert.ok(r.many.tl.shown >= (shape === "small" ? 1 : 3), shape + ": the timeline fills the box");
      assert.equal(r.count.html.match(/class="li"/g).length, 5, shape + ": List still shows its configured count");
      const t = r.tlStyle; assert.equal(t.dotW, "2px"); assert.equal(t.dotBorder, t.fg, "the dots are outlined in the text color");
      assert.notEqual(t.dotFill, "rgba(0, 0, 0, 0)", "dots are filled with the calendar color or the accent");
    }
    // Verify live resize, density, font, textScale, Smart Stack reveal, determinism, cleanup and performance
    const L = out.large.live;
    assert.equal(L.deterministic, true, "layout selection is deterministic");
    assert.ok(L.beforeLarge.shown > L.afterSmall.shown, "live resize to small reduces shown events");
    assert.equal(L.afterSmall.stacked, true, "live resize to small switches to stacked layout");
    assert.equal(L.afterSmall.over, false, "live resize to small does not overflow");
    assert.equal(L.afterRestore.shown, L.beforeLarge.shown, "live resize back to large restores all events without progressive dropping");
    assert.equal(L.afterRestore.over, false, "live resize back to large does not overflow");
    assert.ok(L.roomy.py > L.compact.py, "density change scales row padding (Roomy > Compact)");
    assert.equal(L.compact.over, false, "Compact density does not overflow");
    assert.equal(L.roomy.over, false, "Roomy density does not overflow");
    assert.equal(L.fontChanged.over, false, "font change recalculates without overflow");
    assert.ok(L.scaleDown.minFont >= 15, "textScale=0.8 keeps smallest text >= 15px (" + L.scaleDown.minFont + "px)");
    assert.equal(L.scaleDown.over, false, "textScale=0.8 does not overflow");
    assert.ok(L.scaleUp.minFont >= 15, "textScale=1.25 keeps smallest text >= 15px (" + L.scaleUp.minFont + "px)");
    assert.equal(L.scaleUp.over, false, "textScale=1.25 does not overflow");
    assert.equal(L.whileHidden, 0, "Smart Stack hidden tile skips packing while 0x0");
    assert.ok(L.afterReveal.shown >= 10, "Smart Stack revealed tile packs cleanly (" + L.afterReveal.shown + " events)");
    assert.equal(L.afterReveal.over, false, "Smart Stack revealed tile does not overflow");
    assert.doesNotMatch(L.backToList.cls, /as-(per|tt|tl)/, "switching back to Standard clears style classes");
    assert.doesNotMatch(L.backToList.html, /class="ag"/, "switching back to Standard restores List markup");
    assert.equal(L.cleanedOnList, true, "switching to List cleans up ResizeObserver, rAF and cached state");
    assert.equal(L.hadObs, true, "styled tile attaches ResizeObserver");
    assert.equal(L.cleanedOnDisconnect, true, "disconnecting tile cleans up ResizeObserver, rAF and cached state");
    assert.ok(L.perf.p95Ms < 35, "65-event layoutAg stays fast (p95 " + L.perf.p95Ms + "ms)");

    assert.ok(Object.values(out).some(r => ["tt", "tl", "per"].some(k => r.many[k].contCount > 0)), "the 65-event scenes include (cont.) headings, so the contrast assertion ran");
    assert.deepEqual(errors, [], "no script errors");
    console.log("agenda-styles-check: ok (65-event layoutAg: mean " + L.perf.meanMs + "ms, p95 " + L.perf.p95Ms + "ms, max " + L.perf.maxMs + "ms)");
  });
}
main().catch(e => { console.error(e); process.exit(1); });

