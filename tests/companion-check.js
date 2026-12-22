// The phone companion at /companion: tabs, who is using the phone, appearance, offline notice, and fit on common phone widths
// (360, 390 and 430 px, at normal and 115% text). Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/companion-check.js
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { sleep, until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("companion-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("companion", {
      setup(dir) {
        const f = path.join(dir, "sources.json");
        const s = JSON.parse(fs.readFileSync(f, "utf8"));
        s.members = [{ id: "m1", name: "Sam", color: "#b4531c" }, { id: "m2", name: "Alex", color: "#1d63c7" }];
        fs.writeFileSync(f, JSON.stringify(s));
      },
    });
    onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data);
    onCleanup(() => srv.stop());
    const base = srv.base;

    const m = await (await fetch(base + "/companion/manifest.webmanifest")).json();
    assert.equal(m.display, "standalone");
    assert.equal(m.start_url, "/companion");
    for (const i of m.icons) assert.equal((await fetch(base + i.src)).headers.get("content-type"), "image/png", "icon " + i.src);
    console.log("✓ manifest and icons are served");

    for (const [w, h] of [[360, 740], [390, 844], [430, 932]]) {
      const ctx = await openContext({ base, viewport: { width: w, height: h }, hasTouch: true, isMobile: true, label: "phone-" + w });
      const page = await ctx.newPage();
      const errors = [];
      watchErrors(page, errors, { prefix: "phone " + w });
      await page.goto(base + "/companion");
      await until(() => page.locator("nav button[aria-current=page]").count(), "the tabs");
      assert.equal(await page.locator("nav button[aria-current=page]").innerText(), "Today");

      for (const scale of [100, 115]) {
        await page.evaluate(s => { document.documentElement.style.fontSize = s + "%"; }, scale);
        for (const tab of ["today", "calendar", "lists", "meals"]) {
          await page.locator('nav button[data-tab="' + tab + '"]').click();
          await until(async () => (await page.evaluate(() => location.hash)) === "#" + tab, tab + " tab");
          await sleep(200);
          const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          assert.ok(over <= 0, w + "px " + scale + "% " + tab + ": sideways scroll by " + over + "px");
        }
      }
      await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
      const fs0 = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
      await page.evaluate(() => { document.documentElement.style.fontSize = "135%"; });
      assert.ok((await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize))) > fs0 * 1.25, "text follows the larger text setting");
      await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
      for (const b of await page.locator("nav button, #me").all()) {
        const box = await b.boundingBox();
        assert.ok(box.height >= 44 && box.width >= 44, w + "px: a control is smaller than 44px");
      }

      // who is using this phone, and appearance
      await page.locator("#me").click();
      const chipBg = async t => page.locator('#themes [data-theme="' + t + '"]').evaluate(e => getComputedStyle(e).backgroundColor);
      assert.equal(await chipBg("dark"), await chipBg("light"), "appearance buttons keep the same look whatever their theme");
      await page.locator('[data-me="m2"]').click();
      await page.locator('[data-theme="dark"]').click();
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
      assert.match(await page.locator("#me").innerText(), /Alex/);
      await page.locator("#closesheet").click();
      await page.goto(base + "/companion#today");
      await page.reload();
      await until(() => page.locator("#me").innerText().then(t => /Alex/.test(t)), "Alex to be remembered");
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
      assert.match(await page.locator("#title").innerText(), /Alex/);

      // offline: the last copy stays and a notice shows
      await ctx.setOffline(true);
      await page.evaluate(() => window.dispatchEvent(new Event("offline")));
      await until(() => page.locator("#offline").isVisible(), "the offline notice");
      assert.ok((await page.locator("main").innerText()).length > 20, "the page keeps its content offline");
      await ctx.setOffline(false);
      await page.evaluate(() => window.dispatchEvent(new Event("online")));
      await until(async () => !(await page.locator("#offline").isVisible()), "the offline notice to go");

      assert.deepEqual(errors, []);
      console.log("✓ phone " + w + "px: tabs, fit at 100% and 115%, person, appearance and offline");
      await ctx.close();
    }

    // lists: add, tick, change things offline, and see them arrive once the phone is back; assign and filter by person
    const ctx = await openContext({ base, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, label: "phone-lists" });
    const page = await ctx.newPage();
    const errors = [];
    watchErrors(page, errors, { prefix: "lists" });
    await page.goto(base + "/companion#lists");
    const rows = () => page.locator("#lbody .li");
    await until(() => page.locator("#addform").isVisible(), "the add form");
    const add = async t => { await page.locator("#additem").fill(t); await page.locator("#addform button").click(); };
    await add("Milk");
    await until(() => rows().count().then(c => c === 1), "Milk added");
    const serverItems = async () => (await (await fetch(base + "/notes?list=groc")).json()).items;
    await until(async () => (await serverItems()).length === 1, "Milk saved on the server");

    await ctx.setOffline(true);
    await add("Eggs");
    await rows().filter({ hasText: "Milk" }).locator(".tick").click();
    await until(() => page.locator("#waiting").isVisible(), "the waiting count");
    assert.match(await page.locator("#waiting").innerText(), /2 waiting/);
    assert.equal(await rows().count(), 2, "offline changes show at once");
    await ctx.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await until(async () => !(await page.locator("#waiting").isVisible()), "the queue to empty");
    const sv = await serverItems();
    assert.deepEqual(sv.map(i => [i.text, i.done]).sort(), [["Eggs", false], ["Milk", true]], "each change arrived once");
    console.log("✓ lists: changes made offline are kept, shown at once and sent once");

    // assign Eggs to Alex through the editor, filter by person, and see it on Today
    await page.locator("#me").click(); await page.locator('[data-me="m2"]').click(); await page.locator("#closesheet").click();
    await rows().filter({ hasText: "Eggs" }).locator(".edit").click();
    await page.locator("#edqty").fill("1"); await page.locator("#edunit").fill("dozen");
    await page.locator('#edpeople [data-who="m2"]').click();
    await page.locator("#edsave").click();
    await until(() => rows().filter({ hasText: "1 dozen" }).count().then(c => c === 1), "the edit to show");
    await until(async () => (await serverItems()).some(i => i.assignee === "m2" && i.qty === "1" && i.unit === "dozen"), "the edit on the server");
    await page.locator('[data-act="filter"][data-f="m2"]').click();
    assert.equal(await rows().count(), 1);
    await page.locator('[data-act="filter"][data-f="m1"]').click();
    assert.equal(await rows().count(), 0);
    await page.locator('nav button[data-tab="today"]').click();
    await until(() => page.locator("main").innerText().then(t => /for you/i.test(t) && /Eggs/.test(t)), "Eggs under For you");
    assert.deepEqual(errors, []);
    await ctx.close();
    console.log("✓ lists: edit, assign, filter by person and For you on Today");

    // the page keeps itself for offline opening (a service worker works on localhost) and offers to be added to the home screen
    const sctx = await openContext({ base, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, label: "phone-offline" });
    const sp = await sctx.newPage();
    const serrs = [];
    watchErrors(sp, serrs, { prefix: "offline" });
    await sp.goto(base + "/companion");
    await until(() => sp.evaluate(() => navigator.serviceWorker.ready.then(r => !!r.active)), "the service worker");
    await sp.reload();
    await until(() => sp.evaluate(() => !!navigator.serviceWorker.controller), "the page to be controlled");
    await until(() => sp.locator("#title").innerText().then(t => t.length > 0), "the page");
    await sleep(500);
    await sctx.setOffline(true);
    await sp.reload();
    await until(() => sp.locator("nav button").count().then(c => c === 4), "the page to open offline");
    await until(() => sp.locator("#offline").isVisible(), "the offline notice");
    await sp.locator("#me").click();
    assert.ok(await sp.locator("#install").isVisible(), "install hint shows when not installed");
    assert.deepEqual(serrs, []);
    await sctx.close();
    console.log("✓ the page opens offline and offers to be added to the home screen");

    // meals: make a recipe, scale it, add what's missing to a list, and plan it
    const mctx = await openContext({ base, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, label: "phone-meals" });
    const mp = await mctx.newPage();
    const merrs = [];
    watchErrors(mp, merrs, { prefix: "meals" });
    await mp.goto(base + "/companion#meals/recipes");
    await until(() => mp.locator('[data-act="new-recipe"]').isVisible(), "the New recipe button");
    await mp.locator('[data-act="new-recipe"]').click();
    await mp.locator('#rform [name="title"]').fill("Lemon chicken");
    await mp.locator('#rform [name="servings"]').fill("4");
    await mp.locator('#rform [name="ingredients"]').fill("2 lb chicken thighs, bone-in\n1½ cups rice\n1 lemon\nSalt");
    await mp.locator('#rform [name="steps"]').fill("Heat the oven.\nRoast for 35 minutes.");
    await mp.locator('#rform button[type=submit]').click();
    await until(() => mp.locator("#title").innerText().then(t => t === "Lemon chicken"), "the saved recipe");
    const body = () => mp.locator("main").innerText();
    assert.match(await body(), /2 lb chicken thighs, bone-in/);
    assert.match(await body(), /1½ cups rice/);
    assert.match(await body(), /35 min/);
    await mp.locator('[data-act="serv"][data-by="1"]').click();
    await mp.locator('[data-act="serv"][data-by="1"]').click();
    await mp.locator('[data-act="serv"][data-by="1"]').click();
    await mp.locator('[data-act="serv"][data-by="1"]').click();    // 8 servings: twice the amounts
    await until(() => body().then(t => /4 lb chicken thighs/.test(t) && /3 cups rice/.test(t)), "scaled amounts");
    // a list that already has some lemons: the rest is added, nothing is doubled
    await fetch(base + "/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ list: "groc", op: "add", text: "Lemon" }) });
    await mp.reload();
    await until(() => mp.locator('[data-act="add-missing"]').isVisible(), "the recipe page");
    await mp.locator('[data-act="add-missing"]').click();
    await until(() => mp.locator("#toast").isVisible(), "the summary");
    assert.match(await mp.locator("#toast").innerText(), /Added 3.*1 already on your list/);
    await until(async () => { const t = (await (await fetch(base + "/notes?list=groc")).json()).items.map(i => i.text + ":" + (i.qty || "")); return t.includes("chicken thighs:2") && t.includes("rice:1.5"); }, "the items on the list");
    await mp.locator('[data-act="plan-it"]').click();
    await mp.locator('#picker [data-act="plan-set"]').first().click();
    await until(() => mp.locator("#toast").innerText().then(t => /Planned for today/.test(t)), "the plan to save");
    await mp.locator('nav button[data-tab="meals"]').click();
    await mp.locator('a[href="#meals/plan"]').click();
    await until(() => mp.locator("main").innerText().then(t => /Lemon chicken/.test(t)), "the plan to show the recipe");
    // cook mode: one step at a time, a timer that survives a reload, and an alert when it ends
    await mp.evaluate(() => { location.hash = "#meals/recipes"; });
    await mp.locator("a", { hasText: "Lemon chicken" }).first().click();
    await mp.locator("a", { hasText: "Start cooking" }).click();
    await until(() => mp.locator(".cook .sub").innerText().then(t => /Step 1 of 2/.test(t)), "step 1");
    assert.match(await mp.locator(".bigstep").innerText(), /Heat the oven/);
    assert.ok((await mp.locator(".bigstep").evaluate(e => parseFloat(getComputedStyle(e).fontSize))) >= 24, "step text is large");
    await mp.locator('[data-act="cook-go"][data-by="1"]').click();
    await until(() => mp.locator(".bigstep").innerText().then(t => /Roast for 35 minutes/.test(t)), "step 2");
    await mp.locator('[data-act="cook-timer"]').click();
    await until(() => mp.locator("#timers").innerText().then(t => /3[45]:\d\d/.test(t)), "the timer to count");
    await mp.reload();
    await until(() => mp.locator("#timers").innerText().then(t => /3[45]:\d\d/.test(t)), "the timer after a reload");
    assert.match(await mp.locator(".cook .sub").innerText(), /Step 2 of 2/, "the step is remembered");
    await mp.evaluate(() => { const t = JSON.parse(localStorage.getItem("ct.timers")); t[0].endsAt = Date.now() + 1500; localStorage.setItem("ct.timers", JSON.stringify(t)); window.dispatchEvent(new Event("storage")); });
    await until(() => mp.locator("#timers .tm.done").isVisible(), "the timer to ring");
    await mp.locator("#timers [data-tm]").click();
    await until(async () => (await mp.locator("#timers").isHidden()), "the alert to be dismissed");
    await mp.locator("a", { hasText: "All done" }).click();
    await until(() => mp.locator("#title").innerText().then(t => t === "Lemon chicken"), "back on the recipe");
    await mp.locator('nav button[data-tab="meals"]').click();
    await mp.locator('a[href="#meals/plan"]').click();
    const mover = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(mover <= 0, "meals tab scrolls sideways by " + mover + "px");
    assert.deepEqual(merrs, []);
    await mctx.close();
    console.log("✓ meals: make a recipe, scale it, add what's missing to a list, plan it");

    // calendar: add a repeating event, skip one day, change them all
    const cctx = await openContext({ base, viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, label: "phone-calendar" });
    const cp = await cctx.newPage();
    const cerrs = [];
    watchErrors(cp, cerrs, { prefix: "calendar" });
    const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
    await cp.goto(base + "/companion#calendar");
    await until(() => cp.locator('[data-act="ev-new"]').isVisible(), "Add event");
    await cp.locator('[data-act="ev-new"]').click();
    await cp.locator('#evform [name="title"]').fill("Piano, with Sam");
    await cp.locator('#evform [name="sd"]').fill(day(1));
    await cp.locator('#evform [name="st"]').fill("16:30");
    await cp.locator('#evform [name="ed"]').fill(day(1));
    await cp.locator('#evform [name="et"]').fill("17:15");
    await cp.locator('#evform [name="freq"]').selectOption("daily");
    await cp.locator('#evform [name="until"]').fill(day(3));
    await cp.locator('#evform [name="location"]').fill("Music room");
    await cp.locator('#evform button[type=submit]').click();
    const evRows = () => cp.locator('main [data-act="ev-edit"]');
    await until(() => evRows().count().then(c => c === 3), "three days of the event");
    assert.match(await evRows().first().innerText(), /Piano, with Sam[\s\S]*Music room/);
    const cover = await cp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(cover <= 0, "calendar scrolls sideways by " + cover + "px");
    await evRows().nth(1).click();
    await cp.locator('#evform [data-act="ev-delete"]').click();
    await cp.locator('[data-scope="this"]').click();
    await until(() => evRows().count().then(c => c === 2), "one day skipped");
    await evRows().first().click();
    await cp.locator('#evform [name="title"]').fill("Piano lesson");
    await cp.locator('#evform button[type=submit]').click();
    await cp.locator('[data-scope="series"]').click();
    await until(() => evRows().filter({ hasText: "Piano lesson" }).count().then(c => c === 2), "the series renamed");
    const stored = await (await fetch(base + "/household-calendar")).json();
    assert.equal(stored.events.length, 1);
    assert.deepEqual(Object.keys(stored.events[0].exceptions), [day(2)]);
    assert.equal(stored.events[0].start, day(1) + "T16:30", "the series start stayed put");
    // Cancel on "which events?" closes the sheet instead of leaving it stuck
    await evRows().first().click();
    await cp.locator('#evform [data-act="ev-delete"]').click();
    await cp.locator('[data-scope=""]').click();
    await until(async () => !(await cp.locator("#picker").evaluate(e => e.open)), "Cancel to close the sheet");
    // a day moved elsewhere still opens with its own details
    await evRows().first().click();
    await cp.locator('#evform [name="title"]').fill("Piano moved");
    await cp.locator('#evform [name="sd"]').fill(day(6));
    await cp.locator('#evform [name="ed"]').fill(day(6));
    await cp.locator('#evform button[type=submit]').click();
    await cp.locator('[data-scope="this"]').click();
    await until(() => evRows().filter({ hasText: "Piano moved" }).count().then(c => c === 1), "the day moved");
    await evRows().filter({ hasText: "Piano moved" }).click();
    assert.equal(await cp.locator('#evform [name="title"]').inputValue(), "Piano moved");
    assert.equal(await cp.locator('#evform [name="sd"]').inputValue(), day(6));
    await cp.locator('#evform [data-act="ev-delete"]').click();
    await cp.locator('[data-scope="series"]').click();
    await until(() => evRows().count().then(c => c === 0), "the series deleted");
    console.log("✓ calendar: add a repeating event, skip a day, change and delete the series");

    // a new start takes the end with it; a wrong end is explained inside the sheet; days before today stay off the page
    const cal = ev => fetch(base + "/household-calendar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "add", event: ev }) });
    await cal({ title: "Long gone", allDay: true, start: day(-5) });
    await cal({ title: "Trip", allDay: true, start: day(-1), end: day(2), location: "Lake house, cabin 4" });
    await cp.reload();
    await until(() => evRows().count().then(c => c === 3), "the trip on today and the two days after");
    assert.doesNotMatch(await cp.locator("main").innerText(), /Long gone|\\/);
    await evRows().nth(1).click();
    assert.equal(await cp.locator('#evform [name="sd"]').inputValue(), day(-1), "the form shows the whole trip");
    assert.equal(await cp.locator('#evform [name="ed"]').inputValue(), day(2));
    await cp.locator('#evform [data-act="close-picker"]').click();
    await cp.locator('[data-act="ev-new"]').click();
    await cp.locator('#evform [name="title"]').fill("Dentist");
    await cp.locator('#evform [name="sd"]').fill(day(4));
    await cp.locator('#evform [name="st"]').fill("23:30");
    assert.deepEqual([await cp.locator('#evform [name="ed"]').inputValue(), await cp.locator('#evform [name="et"]').inputValue()], [day(5), "00:30"], "the end follows the start");
    await cp.locator('#evform [name="ed"]').fill(day(3));
    await cp.locator('#evform button[type=submit]').click();
    await until(() => cp.locator("#picker #toast").innerText().then(t => /end can't be before/.test(t)), "the reason inside the sheet");
    await cp.locator('#evform [name="ed"]').fill(day(5));
    await cp.locator('#evform [name="freq"]').selectOption("weekly");
    await cp.locator('#evform button[type=submit]').click();
    await until(() => evRows().filter({ hasText: "Dentist" }).count().then(c => c >= 1), "the dentist");
    // when a change can't be sent, the form comes back with what was typed
    await evRows().filter({ hasText: "Dentist" }).first().click();
    await cp.locator('#evform [name="title"]').fill("Dentist, both kids");
    await cctx.setOffline(true);
    await cp.locator('#evform button[type=submit]').click();
    await cp.locator('[data-scope="series"]').click();
    await until(() => cp.locator('#evform [name="title"]').inputValue().then(v => v === "Dentist, both kids"), "the form to come back");
    await cctx.setOffline(false);
    await cp.locator('#evform button[type=submit]').click();
    await cp.locator('[data-scope="series"]').click();
    await until(() => evRows().filter({ hasText: "both kids" }).count().then(c => c >= 1), "the change to save");
    assert.deepEqual(cerrs, []);
    await cctx.close();
    console.log("✓ calendar: several-day events, the end follows the start, nothing typed is lost when it can't save");

    // a slow calendar or a refresh never empties the page, loses what was typed, or swallows a tick
    const dctx = await openContext({ base, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, label: "phone-slow" });
    const dp = await dctx.newPage();
    const derrs = [];
    watchErrors(dp, derrs, { prefix: "slow" });
    let slow = false;
    await dp.route(/\/(events|notes)/, async r => { if (slow && r.request().method() === "GET") await sleep(1500); await r.continue().catch(() => {}); });
    await dp.goto(base + "/companion#lists/groc");
    await until(() => dp.locator("#notetx").isVisible(), "the list");
    await dp.locator("#notetx").fill("Dog has been fed");
    await dp.locator("#additem").fill("half a thought");
    await dp.evaluate(() => { document.activeElement.blur(); return refresh(); });
    assert.equal(await dp.locator("#notetx").inputValue(), "Dog has been fed");
    assert.equal(await dp.locator("#additem").inputValue(), "half a thought");
    slow = true;
    const open = await dp.locator("#lbody .li:not(.done)").count();
    const going = dp.evaluate(() => refresh());
    await sleep(500);
    await dp.locator("#lbody .li:not(.done) .tick").first().click();
    await going;
    assert.equal(await dp.locator("#lbody .li:not(.done)").count(), open - 1, "a tick made during a refresh stays");
    await dp.reload();
    await until(() => dp.locator("#lbody .li").count(), "the last copy while the answer is on its way", 1200);
    assert.deepEqual(derrs, []);
    await dctx.close();
    console.log("✓ slow connection: ticks, drafts and the last copy survive a refresh");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
