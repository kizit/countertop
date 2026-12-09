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
        for (const tab of ["today", "calendar", "lists"]) {
          await page.locator('nav button[data-tab="' + tab + '"]').click();
          await until(async () => (await page.evaluate(() => location.hash)) === "#" + tab, tab + " tab");
          await sleep(200);
          const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          assert.ok(over <= 0, w + "px " + scale + "% " + tab + ": sideways scroll by " + over + "px");
        }
      }
      await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
      for (const b of await page.locator("nav button, #me").all()) {
        const box = await b.boundingBox();
        assert.ok(box.height >= 44 && box.width >= 44, w + "px: a control is smaller than 44px");
      }

      // who is using this phone, and appearance
      await page.locator("#me").click();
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
  });
}
main().catch(e => { console.error(e); process.exit(1); });
