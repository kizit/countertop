// The stack editor, in the dashboard's editor panel (tools/dash/editor.js, panelStack):
//   - a box of several tiles shows its mode, the resting tile (context boxes), the tiles in order, and two switches per tile
//   - choosing a mode, a resting tile (or None), a tile's switches and the interval writes only those fields
//   - switching the mode back and forth never loses the tiles, the resting tile, the flags or the interval
//   - the buttons and Alt+arrows reorder the list, a drag by the grip does too; "first in the list wins" is said
//   - a line says what the box would show right now and why, without disturbing the box
//   - removing a tile drops it from the resting tile and the flags
//   - every control is at least 44 px tall
// Set STACKEDIT_SHOTS=/some/folder to also save pictures at a PC and an Echo Show size.
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/stack-editor-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");
const shots = process.env.STACKEDIT_SHOTS;

async function main() {
  await runSuite("stack-editor-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("stkedit", {
      setup(dir, cfg) {
        const m = cfg.modules;
        m.look.settings.use = ""; m.look.settings.rules = [];
        const t = (id, type, settings, name) => ({ id, type, name, settings: settings || {} });
        m.tiles.settings.items.push(t("se_a", "note", { text: ["Calm note"] }, "Calm note"), t("se_b", "note", { text: ["Second note"] }, "Second note"),
          t("se_r", "radar", {}, "Rain radar"), t("se_c", "clock", {}, "Clock"));
        const main = m.pages.settings.items.find(p => p.id === "main");
        main.slots = [{ id: "S", mod: "se_a", more: ["se_b", "se_r"], every: 30, x: 0, y: 0, w: 24, h: 16 }, { id: "K", mod: "se_c", x: 24, y: 0, w: 16, h: 12 }];
      },
    });
    onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data);
    onCleanup(() => srv.stop());
    const errors = [];
    const ctx = await openContext({ base: srv.base, viewport: { width: 1280, height: 800 }, useFixtures: true, label: "stkedit" });
    const page = await ctx.newPage();
    watchErrors(page, errors, { prefix: "dash" });
    await page.goto(srv.base + "/dash/content?still=1");
    await until(() => page.evaluate(() => ["S", "K"].every(id => document.querySelector('.slot[data-slot="' + id + '"] > [data-mod]'))), "boxes", 20000);
    await page.evaluate(() => dashEdit(true));
    const select = async id => { await page.evaluate(id => { EDIT.sel = id; EDIT.tile = null; EDIT.panel = null; edPaint(true); }, id); await until(() => page.locator("#edpanel .stkm, #edpanel .ap-more").count(), "box panel"); };
    const box = () => page.evaluate(() => { const s = slotById("S"); return { mode: s.mode, primary: s.primary, rest: s.rest, every: s.every, mods: smods(s) }; });
    const order = () => page.evaluate(() => smods(slotById("S")));
    const mode = v => page.locator('#edpanel button[data-act="stkmode"][data-v="' + v + '"]').click();

    // 1. a box that takes turns: mode, interval, tiles in order, two switches for a tile that can take over and one for the others
    await select("S");
    assert.equal(await page.locator('#edpanel .stkmode button.on').textContent(), "Take turns");
    assert.equal(await page.locator('#edpanel input[data-pf="every"]').inputValue(), "30");
    assert.equal(await page.locator("#edpanel .stkm").count(), 3);
    assert.equal(await page.locator('#edpanel input[data-stk="rest"]').count(), 3);
    assert.equal(await page.locator('#edpanel input[data-stk="take"]').count(), 1, "only a tile that can take over has that switch");
    assert.equal(await page.locator('#edpanel select[data-stk="primary"]').count(), 0, "no resting tile while taking turns");
    assert.match(await page.locator("#edpanel").innerText(), /First in the list wins when two things matter at once/);
    console.log("✓ a box that takes turns");

    // 2. context mode: a resting tile, no interval, nothing else changes
    await mode("ctx");
    assert.deepEqual(await box(), { mode: "ctx", primary: undefined, rest: undefined, every: 30, mods: ["se_a", "se_b", "se_r"] });
    assert.equal(await page.locator('#edpanel select[data-stk="primary"]').inputValue(), "se_a", "the first tile rests by default");
    assert.equal(await page.locator('#edpanel input[data-pf="every"]').count(), 0);
    await page.locator('#edpanel select[data-stk="primary"]').selectOption("se_b"); assert.equal((await box()).primary, "se_b");
    await page.locator('#edpanel select[data-stk="primary"]').selectOption(""); assert.equal((await box()).primary, null, "None: empty at rest");
    assert.match(await page.locator("#edpanel .stknow").innerText(), /Right now this box would be empty/);
    await page.locator('#edpanel select[data-stk="primary"]').selectOption("se_a");
    console.log("✓ context mode and the resting tile");

    // 3. the switches
    await page.locator('#edpanel input[data-stk="rest"][data-id="se_b"]').check(); assert.deepEqual((await box()).rest, ["se_b"]);
    await page.locator('#edpanel input[data-stk="take"][data-id="se_r"]').check();
    assert.equal(await page.evaluate(() => MODULES.se_r.s.takeover), true);
    await page.locator('#edpanel input[data-stk="rest"][data-id="se_b"]').uncheck(); assert.equal((await box()).rest, undefined);
    await page.locator('#edpanel input[data-stk="rest"][data-id="se_b"]').check();
    console.log("✓ the per-tile switches");

    // 4. switching the mode loses nothing
    await mode("rotate");
    let b = await box(); assert.equal(b.mode, undefined); assert.equal(b.primary, "se_a"); assert.deepEqual(b.rest, ["se_b"]); assert.equal(b.every, 30);
    assert.equal(await page.evaluate(() => MODULES.se_r.s.takeover), true);
    assert.equal(await page.locator('#edpanel input[data-pf="every"]').inputValue(), "30");
    await mode("ctx"); assert.equal(await page.locator('#edpanel select[data-stk="primary"]').inputValue(), "se_a");
    assert.deepEqual((await box()).mods, ["se_a", "se_b", "se_r"]);
    console.log("✓ switching the mode keeps everything");

    // 5. order: buttons, keyboard, drag
    await page.locator('#edpanel button[data-act="dn"][data-id="se_a"]').click(); assert.deepEqual(await order(), ["se_b", "se_a", "se_r"]);
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.dataset.id), "se_a", "focus stays on the moved tile's button");
    await page.locator('#edpanel button[data-act="up"][data-id="se_a"]').click(); assert.deepEqual(await order(), ["se_a", "se_b", "se_r"]);
    await page.locator('#edpanel [data-pick="se_r"]').focus(); await page.keyboard.press("Alt+ArrowUp"); assert.deepEqual(await order(), ["se_a", "se_r", "se_b"]);
    const grip = page.locator('#edpanel [data-grip="se_a"]'), target = page.locator('#edpanel .stkm[data-m="se_b"]');
    const gb = await grip.boundingBox(), tb = await target.boundingBox();
    await page.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2); await page.mouse.down();
    await page.mouse.move(gb.x + 5, tb.y + tb.height - 4, { steps: 6 }); await page.mouse.up();
    assert.deepEqual(await order(), ["se_r", "se_b", "se_a"], "dragging a grip moves the tile");
    await page.evaluate(() => dashHostUndo(1)); await page.waitForTimeout(150);
    assert.deepEqual(await order(), ["se_a", "se_r", "se_b"], "undo");
    console.log("✓ reordering");

    // 6. the live line explains itself and does not disturb the box
    const before = await page.evaluate(() => JSON.stringify(document.querySelector('.slot[data-slot="S"]')._stk || null));
    const line = await page.locator("#edpanel .stknow").innerText();
    assert.match(line, /Right now it would show Calm note: Calm note is the resting tile\./);
    assert.equal(await page.evaluate(() => JSON.stringify(document.querySelector('.slot[data-slot="S"]')._stk || null)), before);
    console.log("✓ the live line");

    if (shots) {
      fs.mkdirSync(shots, { recursive: true });
      const saved = await page.evaluate(() => JSON.stringify(slotById("S")));
      await page.evaluate(() => { const s = slotById("S"); s.mode = "ctx"; s.primary = null; s.rest = ["se_b"]; MODULES.se_r.s.takeover = true; relayout(); });
      const snap = async (name, vp) => {
        await page.setViewportSize(vp); await select("S"); await page.waitForTimeout(300);
        await page.evaluate(() => { const p = document.getElementById("edpanel"), h = [...p.querySelectorAll(".sh")].find(e => /Tiles in this box/.test(e.textContent)); p.scrollTop = h.offsetTop - 70; });
        await page.waitForTimeout(150); await page.screenshot({ path: shots + "/" + name + ".png" });
      };
      await snap("pc-1920x1080-context", { width: 1920, height: 1080 });
      await snap("echo-1280x800-context", { width: 1280, height: 800 });
      await page.evaluate(() => { const s = slotById("S"); delete s.mode; delete s.primary; delete s.rest; relayout(); });
      await snap("pc-1920x1080-turns", { width: 1920, height: 1080 });
      await snap("echo-1280x800-turns", { width: 1280, height: 800 });
          await page.evaluate(saved => { const s = slotById("S"); for (const k of ["mode", "primary", "rest"]) delete s[k]; Object.assign(s, JSON.parse(saved)); relayout(); }, saved);
    }

    // 7. removing a tile drops its references
    await page.evaluate(() => { EDIT.tile = "se_b"; edPaint(true); });
    await page.locator('#edpanel button[data-act="rmtile"]').click();
    b = await box(); assert.equal(b.rest, undefined, "the flag went with the tile"); assert.deepEqual(b.mods, ["se_a", "se_r"]);
    console.log("✓ removing a tile");

    // 8. layout round trip keeps the stack settings
    await select("S");
    await page.locator('#edpanel select[data-stk="primary"]').selectOption("se_r");
    const out = await page.evaluate(() => { const s = slotById("S"); return BOX.pack(s, smods(s).length, smods(s)); });
    assert.equal(out.mode, "ctx"); assert.equal(out.primary, 1); assert.equal(out.every, 600); assert.equal(out.ev, 30);
    console.log("✓ the settings are written to a layout");

    // 8b. time windows: a row per tile except the resting one, set from and to and days, stored on the box, read by the box's rules
    await select("S");
    const [rt, tg] = await page.evaluate(() => { const s = slotById("S"), L = smods(s); s.mode = "ctx"; s.primary = L[1]; delete s.rest; relayout(); return [L[1], L[0]]; });
    await select("S");
    const hhmm = off => { const d = new Date(Date.now() + off * 3600e3), z = n => String(n).padStart(2, "0"); return z(d.getHours()) + ":" + z(d.getMinutes()); };
    assert.equal(await page.locator('#edpanel select[data-stk="win"]').count(), (await page.locator("#edpanel .stkm").count()) - 1, "the resting tile has no window row");
    await page.locator('#edpanel select[data-stk="win"][data-id="' + tg + '"]').selectOption("window");
    assert.deepEqual(await page.evaluate(() => slotById("S").win), [{ t: tg, from: "08:00", to: "10:00" }]);
    await page.locator('#edpanel input[data-w="from"][data-id="' + tg + '"]').fill(hhmm(-1)); await page.locator('#edpanel input[data-w="to"][data-id="' + tg + '"]').fill(hhmm(1));
    const w1 = await page.evaluate(() => slotById("S").win[0]); assert.equal(w1.from, hhmm(-1)); assert.equal(w1.to, hhmm(1));
    const tgName = await page.evaluate(id => titleOf(id), tg);
    const wline = await page.locator("#edpanel .stknow").innerText(); assert.ok(wline.includes(tgName + " is scheduled for now"), "the live line says it is scheduled: " + wline);
    await page.locator('#edpanel button[data-act="windays"][data-id="' + tg + '"][data-v="0"]').click();
    assert.equal((await page.evaluate(() => slotById("S").win[0].days)).includes(0), false); assert.equal(await page.locator('#edpanel button[data-act="windays"][data-v="0"]').first().getAttribute("aria-pressed"), "false");
    assert.ok((await page.locator('#edpanel button[data-act="windays"]').count()) === 7);
    await page.locator('#edpanel button[data-act="windays"][data-id="' + tg + '"][data-v="0"]').click();
    assert.equal(await page.evaluate(() => slotById("S").win[0].days), undefined, "all seven days is no day limit");
    await page.locator('#edpanel input[data-w="from"][data-id="' + tg + '"]').fill(hhmm(2)); await page.locator('#edpanel input[data-w="to"][data-id="' + tg + '"]').fill(hhmm(3));
    assert.doesNotMatch(await page.locator("#edpanel .stknow").innerText(), /scheduled for now/, "outside its window the tile is not scheduled");
    const packed = await page.evaluate(() => { const s = slotById("S"); return BOX.pack(s, smods(s).length, smods(s)).win; });
    assert.deepEqual(packed, [{ t: 0, from: hhmm(2), to: hhmm(3) }], "the window is written by position");
    await page.locator('#edpanel select[data-stk="win"][data-id="' + tg + '"]').selectOption("always");
    assert.equal(await page.evaluate(() => slotById("S").win), undefined, "Always removes it");
    console.log("✓ time windows");

    // 9. touch size (a window is left on so its fields are measured too)
    await page.locator('#edpanel select[data-stk="win"][data-id="' + tg + '"]').selectOption("window");
    const small = await page.evaluate(() => [...document.querySelectorAll("#edpanel .stkmode button, #edpanel .stkm button, #edpanel .stkm .kv, #edpanel .stkm [data-pick], #edpanel .ap-row select, #edpanel .ap-row input, #edpanel .grip, #edpanel .stkm .winrow select")].filter(e => e.getBoundingClientRect().height < 43.5).map(e => e.outerHTML.slice(0, 80)));
    assert.deepEqual(small, [], "every stack control is at least 44 px tall");
    console.log("✓ 44 px controls");

    assert.deepEqual(errors, [], "no script errors");
    console.log("stack-editor-check passed");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
