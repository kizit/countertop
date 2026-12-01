// The box appearance editor, in the dashboard's editor panel (tools/dash/editor.js, panelLook):
//   - a box with no appearance shows "Follow theme" everywhere and no Reset button
//   - each control writes its field to the box (and only that field), and the box is redrawn
//   - the strength slider only appears for See-through, Tint and Scrim; the tint color only for Tint; "Accent fill" fills with the accent
//   - Padding "None" is not offered for a box that holds an input list
//   - a stack's tiles share one look
//   - Reset appearance removes the object and leaves each tile's own style alone
//   - the controls are at least 44 px tall (touch)
// Set BOXEDIT_SHOTS=/some/folder to also save pictures at a PC and an Echo Show size.
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/box-editor-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");
const shots = process.env.BOXEDIT_SHOTS;

async function main() {
  await runSuite("box-editor-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("boxedit", {
      setup(dir, cfg) {
        const m = cfg.modules;
        m.look.settings.use = ""; m.look.settings.rules = [];
        const t = (id, type, settings, name) => ({ id, type, name, settings: settings || {} });
        m.tiles.settings.items.push(t("be_a", "note", { text: ["Alpha box"] }, "Alpha"), t("be_l", "list", {}, "Groceries"),
          t("be_s1", "note", { text: ["Stack one"] }, "One"), t("be_s2", "note", { text: ["Stack two"] }, "Two"), t("be_k", "clock", {}, "Clock"));
        const main = m.pages.settings.items.find(p => p.id === "main");
        main.slots = [{ id: "A", mod: "be_a", x: 0, y: 0, w: 16, h: 12 }, { id: "L", mod: "be_l", x: 16, y: 0, w: 16, h: 12 },
          { id: "S", mod: "be_s1", more: ["be_s2"], every: 5, x: 32, y: 0, w: 16, h: 12 }, { id: "K", mod: "be_k", x: 0, y: 12, w: 16, h: 12 }];
      },
    });
    onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data);
    onCleanup(() => srv.stop());
    const errors = [];
    const ctx = await openContext({ base: srv.base, viewport: { width: 1280, height: 800 }, useFixtures: true, label: "boxedit" });
    const page = await ctx.newPage();
    watchErrors(page, errors, { prefix: "dash" });
    await page.goto(srv.base + "/dash/content?still=1");
    await until(() => page.evaluate(() => ["A", "L", "S", "K"].every(id => document.querySelector('.slot[data-slot="' + id + '"] > [data-mod]'))), "boxes", 20000);
    await page.evaluate(() => dashEdit(true));
    const select = async id => { await page.evaluate(id => { EDIT.sel = id; EDIT.tile = null; EDIT.panel = null; edPaint(true); }, id); await until(() => page.locator("#edpanel .ap-more").count(), "look section"); };
    const app = id => page.evaluate(id => slotById(id).appearance || null, id);
    const click = (k, v) => page.locator('#edpanel button[data-act="ap"][data-k="' + k + '"][data-v="' + v + '"]').click();
    const more = async () => { if (!(await page.locator("#edpanel .ap-more").getAttribute("aria-expanded").then(v => v === "true"))) await page.locator("#edpanel .ap-more").click(); };
    const cs = id => page.evaluate(id => { const sl = document.querySelector('.slot[data-slot="' + id + '"]'), c = sl.querySelector(":scope > [data-mod]:not([hidden])"), x = getComputedStyle(c);
      return { bg: x.backgroundColor, bgImg: x.backgroundImage, ink: x.color, attrs: sl.getAttributeNames().filter(n => n.startsWith("data-ap-")), pad: x.paddingTop, accent: getComputedStyle(sl).getPropertyValue("--accent").trim() }; }, id);

    // 1. a box with nothing set: Follow theme everywhere, no Reset
    await select("A");
    assert.equal(await app("A"), null);
    assert.equal(await page.locator('#edpanel button[data-act="apreset"]').count(), 0, "no Reset when nothing is set");
    assert.equal(await page.locator('#edpanel button[data-act="ap"][data-k="surface"].on').textContent(), "Theme");
    assert.match(await page.locator("#edpanel .ap-row select").first().innerText(), /Follow theme \(Hairline\)/);
    assert.equal(await page.locator('#edpanel .ap-row input[data-ap="opacity"]').count(), 0, "More is closed");
    console.log("✓ a box with nothing set follows the theme");

    // 2. each control writes only its own field
    await click("surface", "tint"); assert.deepEqual(await app("A"), { surface: "tint" });
    await page.locator('#edpanel select[data-ap="edge"]').selectOption("rule-top"); assert.deepEqual(await app("A"), { surface: "tint", edge: "rule-top" });
    await click("title", "show"); await click("titleAlign", "center");
    assert.deepEqual(await app("A"), { surface: "tint", edge: "rule-top", title: "show", titleAlign: "center" });
    await click("title", "hide"); assert.equal(await page.locator('#edpanel button[data-k="titleAlign"]').count(), 0, "no title position while the title is hidden");
    await click("title", "");
    assert.equal((await app("A")).title, undefined, "Follow theme removes the field");
    console.log("✓ surface, edge and title each set their own field");

    // 3. More: strength shows for tint and writes; padding, align, tint color, accent
    await more();
    assert.equal(await page.locator('#edpanel input[data-ap="opacity"]').count(), 1);
    await page.locator('#edpanel input[data-ap="opacity"]').fill("55"); await page.locator('#edpanel input[data-ap="opacity"]').dispatchEvent("change");
    assert.equal((await app("A")).opacity, 55);
    await click("pad", "roomy"); await click("align", "bottom");
    await page.locator('#edpanel input[data-ap="tint"]').fill("#ff7a1a"); await page.locator('#edpanel input[data-ap="accent"]').fill("#2ec4b6");
    assert.deepEqual(await app("A"), { surface: "tint", edge: "rule-top", titleAlign: "center", opacity: 55, pad: "roomy", align: "bottom", tint: "#ff7a1a", accent: "#2ec4b6" });
    assert.equal(await page.locator("#edpanel .ap-more").getAttribute("aria-expanded"), "true", "More stays open while you work");
    await click("surface", "solid");
    assert.equal(await page.locator('#edpanel input[data-ap="opacity"]').count(), 0, "no strength for Solid");
    assert.equal(await page.locator('#edpanel input[data-ap="tint"]').count(), 0, "no tint color unless Tint");
    assert.equal((await app("A")).opacity, undefined, "the strength went with the surface it was set for");
    await click("surface", "clear"); assert.equal(await page.locator('#edpanel input[data-ap="opacity"]').count(), 0, "no strength for Clear");
    for (const s of ["see-through", "scrim"]) { await click("surface", s); assert.equal(await page.locator('#edpanel input[data-ap="opacity"]').count(), 1, "strength for " + s); }
    console.log("✓ More: strength only where it applies, padding, align, tint, accent");

    // 4. Accent fill: the box is the accent, the ink reads on it, and the accent inside it is the ink
    await click("surface", "accent");
    await until(async () => (await cs("A")).attrs.includes("data-ap-surface"), "redraw");
    const f = await cs("A");
    assert.equal(f.bg, "rgb(46, 196, 182)", "filled with this box's accent: " + f.bg);
    const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
    const ratio = (a, b) => { const x = lum(a) + .05, y = lum(b) + .05; return x > y ? x / y : y / x; };
    assert.ok(ratio(f.ink, f.bg) >= 4.5, "ink on the accent fill reads: " + f.ink + " on " + f.bg);
    assert.equal(await page.locator('#edpanel input[data-ap="opacity"]').count(), 0, "no strength for Accent fill");
    await click("accent", "");                                                                       // back to the theme's accent: still filled, and still readable
    const g = await cs("A"); assert.ok(ratio(g.ink, g.bg) >= 4.5, "readable on the theme accent too");
    console.log("✓ Accent fill");

    // 5. padding None is not offered for an input list; a stack shares one look
    await select("L"); await more();
    assert.equal(await page.locator('#edpanel button[data-k="pad"][data-v="none"]').count(), 0, "no None padding for a list");
    await select("K"); await more(); assert.equal(await page.locator('#edpanel button[data-k="pad"][data-v="none"]').count(), 1);
    await select("S"); await click("surface", "scrim");
    const st = await page.evaluate(() => { const sl = document.querySelector('.slot[data-slot="S"]'); return [...sl.querySelectorAll(":scope > [data-mod]")].map(c => c.dataset.mod + ":" + getComputedStyle(c).backgroundColor); });
    assert.ok(st.length === 2 && st[0].split(":")[1] === st[1].split(":")[1], "both stack members share the look: " + st);
    assert.match(await page.locator("#edpanel .pd", { hasText: "shares this look" }).innerText(), /Every tile in this box shares this look/);
    console.log("✓ list padding, stack sharing");

    // 6. Reset appearance: the object goes, the tile's style stays
    await select("K");
    const style0 = await page.evaluate(() => { MODULES.be_k.s.style = "Serif"; return MODULES.be_k.s.style; });
    await click("surface", "tint"); assert.ok(await app("K"));
    await page.locator('#edpanel button[data-act="apreset"]').click();
    assert.equal(await app("K"), null);
    assert.equal(await page.evaluate(() => MODULES.be_k.s.style), style0, "the tile's own style is untouched");
    assert.deepEqual((await cs("K")).attrs, []);
    assert.equal(await page.locator('#edpanel button[data-act="apreset"]').count(), 0);
    await page.evaluate(() => dashHostUndo(1)); await page.waitForTimeout(150);
    assert.ok(await app("K"), "Reset can be undone");
    console.log("✓ Reset appearance");

    // 7. touch size
    await select("A"); await more();
    const small = await page.evaluate(() => [...document.querySelectorAll("#edpanel .seg2.ap button, #edpanel .ap-row select, #edpanel .ap-row input, #edpanel .ap-more")].filter(e => e.getBoundingClientRect().height < 43.5).map(e => e.outerHTML.slice(0, 80)));
    assert.deepEqual(small, [], "every look control is at least 44 px tall");
    console.log("✓ 44 px controls");

    if (shots) {
      fs.mkdirSync(shots, { recursive: true });
      await page.evaluate(() => { for (const id of ["A", "L", "S", "K"]) delete slotById(id).appearance; slotById("A").appearance = { surface: "tint", tint: "#ff7a1a", opacity: 40, edge: "rule-top", accent: "#2ec4b6" }; slotById("L").appearance = { surface: "accent", accent: "#2ec4b6" }; slotById("K").appearance = { surface: "scrim", opacity: 80 }; relayout(); });
      const snap = async (name, vp, open) => {
        await page.setViewportSize(vp); await select("A");
        if (open) { await more(); } else if ((await page.locator("#edpanel .ap-more").getAttribute("aria-expanded")) === "true") await page.locator("#edpanel .ap-more").click();
        await page.waitForTimeout(300);
        await page.evaluate(() => { const p = document.getElementById("edpanel"), h = [...p.querySelectorAll(".sh")].find(e => /Look of this box/.test(e.textContent)); p.scrollTop = h.offsetTop - 70; });
        await page.waitForTimeout(150); await page.screenshot({ path: shots + "/" + name + ".png" });
      };
      await snap("pc-1920x1080-common", { width: 1920, height: 1080 }, false);
      await snap("pc-1920x1080-more", { width: 1920, height: 1080 }, true);
      await snap("echo-1280x800-common", { width: 1280, height: 800 }, false);
      await snap("echo-1280x800-more", { width: 1280, height: 800 }, true);
    }
    assert.deepEqual(errors, [], "no script errors");
    console.log("box-editor-check passed");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
