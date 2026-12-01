// Stack navigation on the real screen: the dots name each tile and pick it (44 px, arrow keys), a chip says what is showing and
// counts a pick down with an Auto button, a small list shows every tile, a waiting alert is shown and applied afterwards, and a
// takeover is announced politely. Also writes screenshots when SHOTS=<folder> is set.
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/stack-nav-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

async function main() {
  await runSuite("stack-nav-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("stack-nav", {
      setup(dir, cfg) {
        const m = cfg.modules;
        m.tiles.settings.items.push(...[["a", "Weather"], ["b", "Rain alert"], ["c", "Dinner"]].map(([k, n]) => ({ id: "n_" + k, type: "note", name: n, settings: { text: [n + " tile"] } })));
        const main = m.pages.settings.items.find(p => p.id === "main");
        main.slots = [{ id: "box", mod: "n_a", more: ["n_b", "n_c"], mode: "ctx", primary: "n_a", every: 45, x: 0, y: 0, w: 24, h: 16 }];
      },
    });
    onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data);
    onCleanup(() => srv.stop());
    const errors = [];
    const ctx = await openContext({ base: srv.base, viewport: { width: 1280, height: 800 }, useFixtures: true, label: "nav" });
    await ctx.addInitScript(() => { const n = Date.now.bind(Date); window.__skew = 0; Date.now = () => n() + window.__skew; });
    const page = await ctx.newPage();
    watchErrors(page, errors, { prefix: "dash" });
    await page.goto(srv.base + "/dash/content?still=1");
    await until(() => page.evaluate(() => document.querySelectorAll(".slot.stack").length === 1), "stacked box");
    const box = page.locator('.slot[data-slot="box"]');
    const shown = () => page.evaluate(() => [...document.querySelectorAll('.slot[data-slot="box"] > [data-mod]')].filter(e => !e.classList.contains("stk-off")).map(e => e.dataset.mod).join());
    const tick = ms => page.evaluate(ms => { window.__skew += ms; stackTick(); }, ms);
    const chip = () => page.evaluate(() => { const c = document.querySelector(".slot[data-slot=box] .stkchip"); return { on: c.classList.contains("on"), text: c.textContent, auto: !c.querySelector(".stkauto-b").hidden }; });
    await tick(0);
    assert.equal(await shown(), "n_a");

    // 1. the dots are named buttons, 44 px each
    const dots = await page.evaluate(() => [...document.querySelectorAll(".slot[data-slot=box] .stkd")].map(b => { const r = b.getBoundingClientRect(); return [b.getAttribute("aria-label"), Math.round(r.width), Math.round(r.height), b.tagName]; }));
    assert.deepEqual(dots, [["Weather", 44, 44, "BUTTON"], ["Rain alert", 44, 44, "BUTTON"], ["Dinner", 44, 44, "BUTTON"]]);
    assert.equal(await page.getAttribute(".slot[data-slot=box] .stkdots", "role"), "group");
    assert.equal(await page.getAttribute(".slot[data-slot=box] .stkd.on", "aria-current"), "true");
    assert.equal((await chip()).on, false, "the chip is away at rest");
    console.log("✓ the dots are named 44 px buttons and the chip is away at rest");

    // 2. a tap on a dot picks that tile, the chip counts down, Auto lets go
    await box.locator('.stkd[aria-label="Dinner"]').click();
    assert.equal(await shown(), "n_c");
    let c = await chip(); assert.ok(c.on && c.auto && /Dinner/.test(c.text) && /Auto in 1:00/.test(c.text), c.text);
    await tick(15000); c = await chip(); assert.ok(/Auto in 0:45/.test(c.text), c.text);
    await box.locator(".stkauto-b").click();
    assert.equal(await shown(), "n_a", "Auto goes back to the resting tile");
    c = await chip(); assert.ok(!c.auto && !/Auto in/.test(c.text));
    await tick(5000); assert.equal((await chip()).on, false, "the chip fades");
    console.log("✓ a pick holds 60 s with a countdown and Auto lets go");

    // 3. arrow keys step through the tiles and keep focus on the dot
    await box.locator('.stkd[aria-label="Weather"]').focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await shown(), "n_b");
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Rain alert");
    await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft");
    assert.equal(await shown(), "n_c", "wraps around");
    await page.keyboard.press("Escape");
    await box.locator(".stkauto-b").evaluate(b => b.click()); await tick(5000);
    console.log("✓ arrow keys step through the tiles");

    // 4. the list shows every tile; picking closes it; Escape closes it
    await box.locator('.stkd[aria-label="Weather"]').click();
    await box.locator(".stklist-b").click();
    assert.equal(await page.getAttribute(".slot[data-slot=box] .stklist-b", "aria-expanded"), "true");
    assert.deepEqual(await box.locator(".stklist button").allInnerTexts(), ["Weather", "Rain alert", "Dinner"]);
    for (const h of await box.locator(".stklist button").evaluateAll(e => e.map(x => Math.round(x.getBoundingClientRect().height)))) assert.ok(h >= 44, "list rows are 44 px");
    await box.locator('.stklist button:has-text("Rain alert")').click();
    assert.equal(await shown(), "n_b"); assert.equal(await box.locator(".stklist").isHidden(), true);
    await box.locator(".stklist-b").click(); await page.keyboard.press("Escape");
    assert.equal(await box.locator(".stklist").isHidden(), true, "Escape closes the list");
    await box.locator(".stkauto-b").click(); await tick(5000);
    console.log("✓ the list shows every tile and picks one");

    // 5. an alert during a hold shows as waiting and is applied afterwards if still true; a takeover is announced
    await page.evaluate(() => { window.__sig = false; tileSignal = id => id === "n_b" ? { urgent: window.__sig, reason: "Rain in 10 minutes" } : {}; });
    await box.locator('.stkd[aria-label="Dinner"]').click();
    await page.evaluate(() => { window.__sig = true; stackTick(); });
    assert.equal(await shown(), "n_c"); assert.equal(await box.evaluate(d => d.classList.contains("stk-alert")), true);
    c = await chip(); assert.ok(/Alert waiting/.test(c.text), c.text);
    assert.match(await box.locator(".stk-sr").innerText(), /Alert waiting/);
    await tick(61000);
    assert.equal(await shown(), "n_b", "applied when the hold ends");
    c = await chip(); assert.ok(/Rain in 10 minutes/.test(c.text), c.text);
    assert.match(await box.locator(".stk-sr").innerText(), /Rain alert: Rain in 10 minutes/);
    assert.equal(await box.locator(".stk-sr").getAttribute("aria-live"), "polite");
    // an alert that clears during a hold is never applied
    await tick(60000); await page.evaluate(() => { window.__sig = false; stackTick(); }); await tick(30000);
    assert.equal(await shown(), "n_a");
    await box.locator('.stkd[aria-label="Dinner"]').click();
    await page.evaluate(() => { window.__sig = true; stackTick(); });
    await page.evaluate(() => { window.__sig = false; stackTick(); }); await tick(61000);
    assert.equal(await shown(), "n_a", "a cleared alert does not take over afterwards");
    console.log("✓ a waiting alert is shown, applied after the hold if still true, and announced");

    assert.deepEqual(errors, [], "no page errors");

    // screenshots for review
    if (process.env.SHOTS) {
      fs.mkdirSync(process.env.SHOTS, { recursive: true });
      const shot = async (name, size) => {
        const c2 = await openContext({ base: srv.base, viewport: size, useFixtures: true, label: name });
        await c2.addInitScript(() => { const n = Date.now.bind(Date); window.__skew = 0; Date.now = () => n() + window.__skew; });
        const page = await c2.newPage();
        await page.goto(srv.base + "/dash/content?still=1");
        await until(() => page.evaluate(() => document.querySelectorAll(".slot.stack").length === 1), "stacked box");
        const box = page.locator('.slot[data-slot="box"]');
        const tick = ms => page.evaluate(ms => { window.__skew += ms; stackTick(); }, ms);
        await page.evaluate(() => { window.__sig = false; tileSignal = id => id === "n_b" ? { urgent: window.__sig, reason: "Rain in 10 minutes" } : {}; stackTick(); });
        await box.locator('.stkd[aria-label="Dinner"]').click(); await tick(15000);
        await page.waitForTimeout(900); await page.screenshot({ path: process.env.SHOTS + "/" + name + "-chip.png" });
        await box.locator(".stklist-b").click();
        await page.waitForTimeout(900); await page.screenshot({ path: process.env.SHOTS + "/" + name + "-list.png" });
        await page.keyboard.press("Escape");
        await page.evaluate(() => { window.__sig = true; stackTick(); });
        await page.waitForTimeout(900); await page.screenshot({ path: process.env.SHOTS + "/" + name + "-alert-waiting.png" });
        await box.locator(".stkauto-b").click(); await tick(61000);
        await page.waitForTimeout(900); await page.screenshot({ path: process.env.SHOTS + "/" + name + "-takeover.png" });
      };
      await shot("echo-1280x800", { width: 1280, height: 800 });
      await shot("pc-1920x1080", { width: 1920, height: 1080 });
    }
    console.log("stack-nav-check passed");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
