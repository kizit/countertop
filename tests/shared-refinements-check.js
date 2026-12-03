// Newer shared tile refinements, in Chromium:
//   - List "Quiet": no progress track, pinned note or footer buttons, but the Add field stays (even with "Add box" off) and adds an item; every item shows or is counted in "+N more"
//   - Daily briefing "Sentence": greeting plus plain sentences from the data, fits every box shape, text >= 15px
//   - 10-day forecast "Cards": every shown card sits inside the box, text >= 15px
//   - Agenda "Emphasise today and tomorrow": far-future events are marked quieter and limited; Day periods headers carry icons
//   - Clock "Dot matrix": the time's AM/PM is text, not drawn in dots
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/shared-refinements-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

const at = n => { const d = new Date(); d.setHours(0, 0, 0, 0); return new Date(d.getTime() + n * 3600e3).toISOString(); };
const notes = (n, note) => ({ id: "groc", list: "Grocery", source: "local", daily: false, readonly: false, note: note || "", items: Array.from({ length: n }, (_, i) => ({ id: "i" + i, text: "Item " + (i + 1), done: i % 4 === 1 })) });
const SHAPES = [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]];

async function main() {
  await runSuite("shared-refinements-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("refine"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "refine", trace: false });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "refine" });
    const open = async (type, size) => {
      await page.goto(srv.base + "/dash/content?preview=1&solo=" + type + size + "&still=1", { waitUntil: "load" });
      await until(() => page.evaluate(t => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=" + t + "]:not(.tc)")?.clientWidth, type), type, 10000);
    };
    const run = (type, body) => page.evaluate(`(async () => { const m = Object.values(MODULES).find(x => x.type === ${JSON.stringify(type)}); const c = () => document.querySelector("[data-type=${type}]:not(.tc)");
      const go = async () => { render(m.id); await new Promise(r => setTimeout(r, 150)); render(m.id); await new Promise(r => setTimeout(r, 150)); };
      const small = () => [...c().querySelectorAll("*")].filter(e => e.children.length === 0 && e.textContent.trim() && e.offsetParent && parseFloat(getComputedStyle(e).fontSize) * (parseFloat(getComputedStyle(c()).zoom) || 1) < 14.9 && !e.matches(".cb,.rm")).map(e => e.className + " " + getComputedStyle(e).fontSize);
      ${body} })()`);

    for (const [shape, size] of SHAPES) {
      // List: Quiet
      await open("list", size);
      const q = await run("list", `STATE.notes = ${JSON.stringify(notes(12, "Pick up the cake"))}; m.s.style = "Quiet"; m.s.addBox = false; await go();
        const lr = c().querySelector(".lr"); const shown = [...lr.children].filter(r => !r.hidden).length, more = c().querySelector(".more:not([hidden])");
        return {add: !!c().querySelector("form.add input"), bar: !!c().querySelector(".bar") && getComputedStyle(c().querySelector(".bar")).display !== "none", prog: !!c().querySelector(".prog") && getComputedStyle(c().querySelector(".prog")).display !== "none",
          note: !!c().querySelector(".note") && getComputedStyle(c().querySelector(".note")).display !== "none", pin: c().textContent.includes("📌"), shown, more: more ? +more.textContent.replace(/\\D/g, "") : 0, over: c().scrollHeight > c().clientHeight + 1, small: small() };`);
      assert.ok(q.add, shape + ": Quiet keeps the Add field"); assert.ok(!q.bar && !q.prog && !q.note, shape + ": Quiet has no footer, track or note " + JSON.stringify(q));
      assert.equal(q.shown + q.more, 12, shape + ': Quiet shows every item or counts it in "+N more"'); assert.ok(!q.over, shape + ": Quiet does not overflow"); assert.deepEqual(q.small, [], shape + ": Quiet text >= 15px");

      // Daily briefing: Sentence
      await open("briefing", size);
      const b = await run("briefing", `STATE.events = [{summary:"Soccer practice", start:"${at(23.9)}", cal:"x"}].map(e => Object.assign(e, {start:new Date(Date.now() + 3600e3).toISOString()})); STATE.notes = ${JSON.stringify(notes(6))}; m.s.dinner = "Tacos"; m.s.style = "Sentence"; await go();
        const r = c().querySelector(".m-brief"); return {cls: r.className, text: r.textContent, over: c().scrollHeight > c().clientHeight + 1 || r.scrollHeight > r.clientHeight + 1, small: small()};`);
      assert.match(b.cls, /bs-sentence/); assert.match(b.text, /Good (morning|afternoon|evening)\./, shape + ": Sentence greets"); assert.ok(!b.over, shape + ": Sentence fits the box"); assert.deepEqual(b.small, [], shape + ": Sentence text >= 15px");
      assert.ok(!b.text.includes("📅"), "no calendar-page emoji in the briefing");

      // Forecast: Cards
      await open("forecast", size);
      const f = await run("forecast", `m.s.style = "Cards"; await go();
        const R = c().querySelector(".rows").getBoundingClientRect(); const cards = [...c().querySelectorAll(".fr")].filter(e => !e.hidden);
        return {n: cards.length, outside: cards.filter(e => { const r = e.getBoundingClientRect(); return r.right > R.right + 1 || r.bottom > R.bottom + 1 || r.width < 20; }).length, cls: c().className, small: small()};`);
      assert.match(f.cls, /fs-cards/); assert.ok(f.n >= 3, shape + ": Cards shows at least 3 days"); assert.equal(f.outside, 0, shape + ": every card is inside the box"); assert.deepEqual(f.small, [], shape + ": Cards text >= 15px");
    }

    // Agenda: day periods with icons, emphasise today and tomorrow
    await page.clock.setFixedTime(new Date(new Date().setHours(10, 0, 0, 0)));      // 10:00 today, so the day periods and "today" do not depend on when the check runs
    await open("agenda", "&w=24&h=20");
    const ag = await run("agenda", `const ev = [[8,"School drop-off"],[14,"Dentist"],[19,"Dinner"],[30,"Trash day"],[54,"Swim class"],[80,"Recital"],[100,"Haircut"],[130,"Road trip"],[160,"Conference"]].map(([h, t]) => ({summary:t, start:new Date(new Date().setHours(0,0,0,0) + h * 3600e3).toISOString(), cal:"x"}));
      STATE.events = ev; m.s.style = "Day periods"; m.s.focus = true; await go(); const on = c().querySelectorAll(".ev.far").length, icons = c().querySelectorAll(".gh .gic").length, shownOn = c().querySelectorAll(".ev").length, more = !!c().querySelector(".more");
      m.s.focus = false; await go(); const shownOff = c().querySelectorAll(".ev").length, farOff = c().querySelectorAll(".ev.far").length; return {on, icons, shownOn, shownOff, farOff, more};`);
    assert.ok(ag.icons >= 1, "Day periods headers carry icons"); assert.equal(ag.farOff, 0, "no far marks when the option is off"); assert.ok(ag.on >= 1 && ag.on <= 3, "far-future events are marked and limited to three: " + JSON.stringify(ag)); assert.ok(ag.shownOn <= ag.shownOff, "emphasis never shows more events");

    // Briefing Sentence wording: singular/plural and missing data
    await open("briefing", "&w=24&h=20");
    const words = await run("briefing", `m.s.style = "Sentence"; m.s.dinner = ""; const out = {};
      const soon = n => Array.from({length:n}, (_, i) => ({summary:"Soccer", start:new Date(Date.now() + (i + 1) * 60e3 * 20).toISOString(), cal:"x"}));
      const txt = async () => { await go(); const r = c().querySelector(".m-brief"); return r ? r.textContent.replace(/\\s+/g, " ") : ""; };
      const wx0 = JSON.parse(JSON.stringify(STATE.wx));
      STATE.events = soon(1); STATE.notes = ${JSON.stringify(notes(1))}; out.one = await txt();
      STATE.events = soon(1); STATE.notes = ${JSON.stringify(notes(4))}; out.many = await txt();
      STATE.events = []; out.none = await txt();
      STATE.notes = {id:"g", list:"Grocery", source:"local", items:[{id:"a", text:"Milk", done:true}]}; out.done = await txt();
      STATE.notes = {id:"g", list:"Grocery", source:"local", items:[]}; out.empty = await txt();
      STATE.wx.current.weather_code = 63; out.rain = await txt();
      STATE.wx.current.weather_code = 2; STATE.wx = null; out.nowx = await txt();
      m.s.dinner = "Tacos"; STATE.events = soon(2); out.dinner = await txt(); m.s.dinner = ""; m.s.weather = false; m.s.events = false; m.s.todo = false; out.nothing = await txt();
      STATE.wx = wx0; return out;`);
    assert.match(words.one, /You have 1 event left today\./); assert.match(words.many, /You have 1 event left today\./); assert.match(words.one, /1 thing is left on Grocery\./); assert.match(words.many, /3 things are left on Grocery\./);
    assert.match(words.none, /Nothing (more )?is on today\.|Nothing more is on today\./); assert.match(words.done, /Everything on your list is done\./); assert.doesNotMatch(words.empty, /things? (is|are) left|list is done/, "an empty list says nothing about the list");
    assert.match(words.rain, /It's \d+° with rain,/, "a noun sky reads 'with rain'"); assert.doesNotMatch(words.nowx, /It's \d+°/, "no weather: no weather sentence"); assert.match(words.nowx, /Good (morning|afternoon|evening)\./);
    assert.match(words.dinner, /You have 2 events left today\./); assert.match(words.dinner, /Dinner tonight: Tacos\./); assert.doesNotMatch(words.many, /Dinner/, "no dinner typed: no dinner sentence");
    for (const [k, t] of Object.entries(words)) assert.doesNotMatch(t, /undefined|NaN|null|\{|—/, k + ": no stray placeholders in " + t);
    assert.match(words.nothing, /Loading|Set your location|Good/, "with every part off the tile still draws something");

    // Clock: Dot matrix keeps AM/PM as text
    await open("clock", "");
    const ck = await run("clock", `m.s.style = "Dot matrix"; await go(); const dm = c().querySelector(".dm"); return {ap: dm ? [...dm.querySelectorAll(".dt")].map(e => e.textContent).join("|") : "", small: small()};`);
    assert.match(ck.ap, /\b(AM|PM)\b/i, "Dot matrix: AM/PM is set as text"); assert.deepEqual(ck.small, [], "Dot matrix text >= 15px");
    assert.deepEqual(errors, [], "no page errors");
    console.log("shared-refinements-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
