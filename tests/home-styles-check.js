// Home's "Whole rows" and Sensor's "Hero reading" styles in the dashboard, in Chromium (tools/tiles/ha.js, tools/tiles/hasensor.js):
//   - Follow theme: Classic under Standard (today's markup, no style class), Whole rows / Hero reading under Editorial and Instrument; an explicit style wins
//   - nothing is cut with "…" or overflows, text stays >= 15px, "+N more" is exact, and a row that needs a look (a door left open) is never the one left out
//   - the controls do the same thing in every style: a toggle sends the same service call, a lock asks for a second tap with the same message and token
//   - names, states and the reading meet 4.5:1 in the five light themes and in dark
// The tile's data is replaced in the page (no Home Assistant needed). Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/home-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

const THEMES = ["", "light", "newspaper", "japandi", "nordic", "mid-century"];
async function main() {
  await runSuite("home-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("homestyles"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "homestyles", trace: false });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "homestyles" });
    const open = async (type, size, theme, live) => {
      await page.goto(srv.base + "/dash/content?" + (live ? "" : "preview=1&") + "still=1&solo=" + type + size + (theme ? "&theme=builtin-" + theme : ""), { waitUntil: "load" });
      await until(() => page.evaluate(t => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=" + t + "]:not(.tc)")?.clientWidth, type), type, 10000);
    };
    const lib = `
      const hs = (id, state, name, x) => Object.assign({ id, domain: id.split(".")[0], state, name, unit: "", dc: "", icon: "", changed: new Date(Date.now() - 25 * 60e3).toISOString() }, x || {});
      const SETS = {
        mix: () => [hs("light.kitchen", "on", "Kitchen", { level: 78 }), hs("switch.fountain", "off", "Fountain"), hs("lock.front_door", "locked", "Front door"), hs("cover.garage", "closed", "Garage door", { dc: "garage" }),
          hs("climate.living_room", "heat", "Living room", { current: 68, target: 70, modes: ["off", "heat", "cool"], min: 50, max: 90 }), hs("binary_sensor.back_door", "on", "Back door", { dc: "door" })],
        long: () => [hs("light.hall", "on", "Upstairs hallway ceiling light by the guest bedroom", { level: 40 }), hs("sensor.x", "412.5", "Living room power draw while the oven and the dryer are on", { unit: "W" }), hs("lock.back", "locked", "Back door lock")],
        many: () => Array.from({ length: 30 }, (_, i) => i === 25 ? hs("binary_sensor.window", "on", "Bedroom window", { dc: "window" }) : hs("light.l" + i, i % 3 ? "on" : "off", "Lamp " + (i + 1), { level: 30 + i })),
      };
      const m = Object.values(MODULES).find(x => x.type === "ha" || x.type === "hasensor");
      const fit = fam => { THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase(); };
      const setup = (set, style, secure) => { const L = SETS[set](); SOURCES.homeassistant = [{ id: "ha1", name: "Home" }]; m.s.src = "ha1"; m.s.style = style || "Follow theme"; m.s.secure = !!secure; m.s.confirm = "Two taps";
        if (m.type === "ha") m.s.entities = L.map(o => o.id); else { m.s.entity = L[0].id; m.s.control = L[1] ? L[1].id : ""; }
        window.tileData = mm => { mm._fd = mm._fd || {}; mm._fd.data = { states: L }; return mm._fd.data; }; return L; };
      const draw = (fam, set, style, secure) => { fit(fam); setup(set, style, secure); render(m.id); return true; };
      const inspect = () => {
        const c = document.querySelector("[data-type=" + m.type + "]:not(.tc)"), cs = getComputedStyle, hw = c.querySelector(".hw");
        const rows = hw ? [...hw.children].filter(r => !r.hidden) : [...c.querySelectorAll(".hr")];
        const more = c.querySelector(".hx .more:not([hidden])");
        const fonts0 = [...c.querySelectorAll(".nm, .nm small, .st, .chip, .cbtn, .run, .step b, .hn, .hs2, .more, .v:not(.hero)")].filter(e => e.offsetParent && cs(e).display !== "none" && !e.closest("[hidden]")).map(e => [parseFloat(cs(e).fontSize) * (parseFloat(cs(c.querySelector(".hx") || e).zoom) || 1), (e.className || e.tagName) + "@" + (e.closest(".hx") ? e.closest(".hx").style.getPropertyValue("--hu") : "")]); const fonts = fonts0.map(f => f[0]); const minSel = fonts0.length ? fonts0.sort((a, b) => a[0] - b[0])[0][1] : "";
        return { style: styleOf(m), cls: c.className, rows: rows.length, total: (m._fd.data.states || []).length, more: more ? +more.textContent.replace(/\\D/g, "") : 0,
          alertShown: rows.filter(r => r.classList.contains("alert")).length, alertAll: [...c.querySelectorAll(".hr.alert")].length,
          over: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 || (hw ? hw.scrollHeight > hw.clientHeight + 1 || hw.scrollWidth > hw.clientWidth + 1 : false),
          ellipsis: c.textContent.includes("…"), cut: [...c.querySelectorAll(".nm, .nm small, .st, .v")].some(e => e.offsetParent && cs(e).textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1 && c.classList.contains("hs")),
          minSel, minFont: fonts.length ? Math.min(...fonts) : 99, hasHx: !!c.querySelector(".hx"), hasHero: !!c.querySelector(".bv.hero"), text: c.textContent };
      };`;
    const D = async (...a) => {      // the waits are on this side, not in the page: a timer in the page can be starved while it lays out
      const args = a.map(x => JSON.stringify(x === undefined ? "" : x)).join(",");
      await page.evaluate(`(() => { ${lib} return draw(${args}); })()`); await page.waitForTimeout(150);
      await page.evaluate(`(() => { ${lib} render(m.id); return true; })()`); await page.waitForTimeout(250);
      return page.evaluate(`(() => { ${lib} return inspect(); })()`);
    };

    // Home
    for (const [shape, size] of [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]]) {
      await open("ha", size);
      const saved = await page.evaluate(`(() => { ${lib} return m.s.style; })()`);
      assert.equal(saved, "Follow theme", shape + ": the saved style stays Follow theme");
      const c = await D("Standard", "mix"); const e = await D("Editorial", "mix"); const i = await D("Instrument", "mix"), x = await D("Instrument", "mix", "Classic");
      assert.equal(c.style, "Classic"); assert.doesNotMatch(c.cls, /\bhs\b/, shape + ": Classic has no style class"); assert.equal(c.hasHx, false);
      assert.equal(e.style, "Whole rows"); assert.match(e.cls, /\bhs\b/); assert.equal(i.style, "Whole rows"); assert.equal(x.style, "Classic", "an explicit style beats the theme's family");
      for (const set of ["mix", "long", "many"]) for (const fam of ["Editorial", "Instrument"]) {
        const r = await D(fam, set), tag = shape + " " + fam + " " + set;
        assert.equal(r.over, false, tag + ": does not overflow"); assert.equal(r.ellipsis, false, tag + ": no …"); assert.equal(r.cut, false, tag + ": nothing cut");
        assert.ok(r.minFont >= 14.9, tag + ": text >= 15px (" + r.minFont + " " + r.minSel + ")");
        assert.equal(r.rows + r.more, r.total, tag + ": every row is shown or counted (" + r.rows + " + " + r.more + " of " + r.total + ")");
        if (r.alertAll && r.rows >= r.alertAll) assert.equal(r.alertShown, r.alertAll, tag + ": a row that needs a look stays");
        if (set === "mix" && shape !== "small") assert.ok(r.text.includes("Front door") && r.text.includes("Garage door") || r.more > 0, tag + ": names kept");
      }
    }
    // the controls send the same calls in every style (lock: two taps with the server's token)
    for (const style of ["Classic", "Whole rows"]) {
      await open("ha", "&w=24&h=20", "", true);
      const r = await page.evaluate(`(async () => { ${lib}
        const calls = []; m.act = (op, a) => { calls.push(a); return Promise.resolve(calls.length === 2 ? { confirm: "tok1", seconds: 6 } : { state: null }); };
        fit("Editorial"); setup("mix", ${JSON.stringify(style)}, true); render(m.id); await new Promise(r => setTimeout(r, 200));
        const c = document.querySelector("[data-type=ha]:not(.tc)");
        c.querySelector("[data-ha='switch.fountain'] .tg").click(); await new Promise(r => setTimeout(r, 100));
        const lock = c.querySelector("[data-act=lock]"); lock.click(); await new Promise(r => setTimeout(r, 100)); render(m.id); await new Promise(r => setTimeout(r, 150));
        const ask = document.querySelector("[data-type=ha]:not(.tc) .msg.ask"), askText = ask && ask.textContent, askVisible = !!(ask && ask.offsetParent && ask.getBoundingClientRect().height > 0);
        document.querySelector("[data-type=ha]:not(.tc) [data-act=lock]").click(); await new Promise(r => setTimeout(r, 100));
        return { calls, askText, askVisible }; })()`);
      assert.equal(r.calls[0].entity, "switch.fountain"); assert.equal(r.calls[0].action, "toggle");
      assert.deepEqual([r.calls[1].entity, r.calls[1].action, r.calls[1].confirm], ["lock.front_door", "unlock", ""], style + ": first tap on the lock");
      assert.equal(r.askText, "Tap again to unlock Front door", style); assert.equal(r.askVisible, true, style + ": the confirm message is on screen");
      assert.deepEqual([r.calls[2].entity, r.calls[2].action, r.calls[2].confirm], ["lock.front_door", "unlock", "tok1"], style + ": second tap brings the token back");
    }
    // Sensor
    for (const [shape, size] of [["small", "&w=6&h=6"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]]) {
      await open("hasensor", size);
      const c = await D("Standard", "mix"), e = await D("Editorial", "mix"), i = await D("Instrument", "long");
      assert.equal(c.style, "Classic"); assert.equal(c.hasHero, false); assert.doesNotMatch(c.cls, /\bhs\b/);
      assert.equal(e.style, "Hero reading"); assert.equal(e.hasHero, true); assert.equal(i.style, "Hero reading");
      for (const [r, tag] of [[e, "editorial"], [i, "instrument"]]) {
        assert.equal(r.ellipsis, false, shape + " " + tag + ": no …"); assert.equal(r.cut, false, shape + " " + tag + ": reading not cut");
        assert.equal(r.over, false, shape + " " + tag + ": no overflow");
      }
    }
    // a wider font than the one on this machine must not overflow either (small boxes, both tiles)
    for (const type of ["hasensor", "ha"]) for (const font of ["DejaVu Serif", "Liberation Mono"]) {
      await open(type, "&w=6&h=6");
      await page.addStyleTag({ content: '*{font-family:"' + font + '",monospace!important}' });
      for (const fam of ["Editorial", "Instrument"]) { const r = await D(fam, "mix"); assert.equal(r.over, false, type + " " + font + " " + fam + ": does not overflow in a wider font"); }
    }
    await open("hasensor", "&w=24&h=20");
    const big = await page.evaluate(`(async () => { ${lib} await draw("Editorial", "mix"); const c = document.querySelector("[data-type=hasensor]:not(.tc)"); return parseFloat(getComputedStyle(c.querySelector(".v")).fontSize); })()`);
    assert.ok(big > 90, "the reading grows with a large box (" + big + "px)");
    await open("hasensor", "&w=24&h=20", "", true);
    const sc = await page.evaluate(`(async () => { ${lib}
      const calls = []; m.act = (op, a) => { calls.push(a); return Promise.resolve({ state: null }); };
      fit("Editorial"); const L = setup("mix", "Follow theme", false); m.s.entity = "climate.living_room"; m.s.control = ""; render(m.id); await new Promise(r => setTimeout(r, 200));
      const b = document.querySelector("[data-type=hasensor]:not(.tc) [data-act=inc]"); if (b) b.click(); await new Promise(r => setTimeout(r, 100)); return calls; })()`);
    assert.deepEqual([sc[0].entity, sc[0].action, sc[0].data.temperature], ["climate.living_room", "set_temperature", 70.5], "Hero reading's + sends the same call");

    // a thermostat's controls are never lost: the reading shrinks first (tall box), and a box that truly cannot hold both gets a Controls button that swaps one for the other
    for (const [size, compact] of [["&w=8&h=24", false], ["&w=6&h=6", true]]) {
      await open("hasensor", size, "", true);
      const r = await page.evaluate(`(async () => { ${lib}
        const calls = []; m.act = (op, a) => { calls.push(a); return Promise.resolve({ state: null }); };
        fit("Editorial"); setup("mix", "Follow theme", false); m.s.entity = "binary_sensor.back_door"; m.s.control = "climate.living_room"; render(m.id); await new Promise(r => setTimeout(r, 300));
        const c = document.querySelector("[data-type=hasensor]:not(.tc)"), q = s => c.querySelector(s), shown = s => { const e = q(s); return !!(e && e.offsetParent && e.getBoundingClientRect().height > 0); };
        const out = { compact: c.classList.contains("hcm"), btn: shown("[data-hcb]"), incBefore: shown("[data-act=inc]"), readingBefore: shown(".hv .v") };
        if (out.btn){ q("[data-hcb]").click(); await new Promise(r => setTimeout(r, 300)); }
        out.btnText = q("[data-hcb]") && q("[data-hcb]").textContent; out.incAfter = shown("[data-act=inc]"); out.readingAfter = shown(".hv .v"); const b = q("[data-act=inc]"); if (b && b.offsetParent) b.click(); await new Promise(r => setTimeout(r, 100));
        out.over = c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1; out.calls = calls; return out; })()`);
      assert.equal(r.compact, compact, size + ": compact view only when the box cannot hold both");
      assert.equal(r.over, false, size + ": no overflow");
      if (compact) { assert.equal(r.btn, true); assert.equal(r.incBefore, false); assert.equal(r.readingBefore, true); assert.equal(r.incAfter, true, "the button reveals the controls"); assert.equal(r.readingAfter, false); }
      else { assert.equal(r.btn, false); assert.equal(r.incBefore, true, size + ": controls and reading together"); assert.equal(r.readingBefore, true); }
      assert.equal(r.calls.length, 1, size); assert.deepEqual([r.calls[0].entity, r.calls[0].action], ["climate.living_room", "set_temperature"], size + ": + sends the same call");
    }

    // the second-tap prompt stays on screen in small and wide boxes, in both tiles and both styles (the lock's two taps in Hero reading too)
    for (const [type, size] of [["hasensor", "&w=6&h=6"], ["hasensor", "&w=24&h=8"], ["ha", "&w=8&h=10"], ["ha", "&w=24&h=8"]]) for (const style of [type === "ha" ? "Whole rows" : "Hero reading"]) {
      await open(type, size, "", true);
      const r = await page.evaluate(`(async () => { ${lib}
        const calls = []; m.act = (op, a) => { calls.push(a); return Promise.resolve(calls.length === 1 ? { confirm: "tok9", seconds: 6 } : { state: null }); };
        fit("Editorial"); setup("mix", ${JSON.stringify(style)}, true); if (m.type === "hasensor"){ m.s.entity = "lock.front_door"; m.s.control = ""; }
        render(m.id); await new Promise(r => setTimeout(r, 200));
        const q = s => document.querySelector("[data-type=" + m.type + "]:not(.tc) " + s);
        q("[data-act=lock]").click(); await new Promise(r => setTimeout(r, 100)); render(m.id); await new Promise(r => setTimeout(r, 250));
        const ask = q(".msg.ask"), b = ask && ask.getBoundingClientRect(), c = q("").getBoundingClientRect();
        const vis = !!(ask && ask.offsetParent && b.height > 0 && b.top >= c.top - 1 && b.bottom <= c.bottom + 1);
        const lk = q("[data-act=lock]"); if (lk) lk.click(); await new Promise(r => setTimeout(r, 100));
        return { vis, text: ask && ask.textContent, calls }; })()`);
      const tag = type + " " + style + " " + size;
      assert.equal(r.vis, true, tag + ": the confirm prompt is on screen"); assert.equal(r.text, "Tap again to unlock Front door", tag);
      assert.deepEqual([r.calls[0].action, r.calls[0].confirm], ["unlock", ""], tag); assert.deepEqual([r.calls[1] && r.calls[1].action, r.calls[1] && r.calls[1].confirm], ["unlock", "tok9"], tag + ": second tap carries the token");
    }

    // contrast: names, states and the reading against what is drawn behind them, in dark and the five light themes
    const failures = [];
    for (const theme of THEMES) for (const type of ["ha", "hasensor"]) {
      await open(type, "&w=24&h=20", theme);
      await page.evaluate(`(async () => { ${lib} await draw("Editorial", ${JSON.stringify(type === "ha" ? "mix" : "mix")}); })()`);
      const shot = "data:image/png;base64," + (await page.screenshot()).toString("base64");
      const res = await page.evaluate(async ([shot, type]) => {
        const img = new Image(); img.src = shot; await img.decode();
        const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g = cv.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
        const px = (x, y) => Array.from(g.getImageData(Math.round(x), Math.round(y), 1, 1).data).slice(0, 3);
        const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, lum = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
        const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
        const card = document.querySelector("[data-type=" + type + "]:not(.tc)").getBoundingClientRect(), out = [];
        for (const el of document.querySelectorAll("[data-type=" + type + "]:not(.tc) :is(.nm, .nm small, .st, .v, .hn, .hs2, .more)")) {
          if (!el.offsetParent || el.closest("[hidden]")) continue; const r = el.getBoundingClientRect(); if (!r.width) continue;
          const col = getComputedStyle(el).color.match(/[\d.]+/g).map(Number), bg = px(card.right - 8, r.top + r.height / 2), a = col.length > 3 ? col[3] : 1, fg = [0, 1, 2].map(i => col[i] * a + bg[i] * (1 - a));
          out.push({ sel: el.className || el.tagName, text: el.textContent.trim().slice(0, 16), ratio: ratio(fg, bg), big: parseFloat(getComputedStyle(el).fontSize) >= 24 });
        }
        return out;
      }, [shot, type]);
      for (const r of res) if (r.ratio < (r.big ? 3 : 4.5)) failures.push((theme || "dark") + " " + type + " " + r.sel + " “" + r.text + "” " + r.ratio.toFixed(2));
    }
    assert.deepEqual(failures, [], "text that is hard to read:\n  " + failures.join("\n  "));
    assert.deepEqual(errors, [], "page errors");
    console.log("✓ Home (Whole rows) and Sensor (Hero reading): follow the theme, fit every shape, keep their controls, and read in dark and five light themes");
  });
}
main().catch(e => { console.error(e); process.exitCode = 1; });
