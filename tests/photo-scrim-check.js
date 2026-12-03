// Text printed over a picture stays readable on the worst picture there is: pure white. The layer under the text on a
// picture (Photo frame's caption, Meal ideas' title, the full-screen stage's captions and Picture's caption) is the theme's
// scrim color faded in from transparent; this works out, from the page's own styles, the contrast of the text's top edge
// over a white picture with the default scrim and with a lighter scrim a theme might choose. Needs Node and Playwright with Chromium.
// Run with: node tests/photo-scrim-check.js
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

(async () => {
  await runSuite("photo-scrim-check", async ({ openContext, watchErrors, onCleanup }) => {
    const srv = await startServer(makeDataDir("photo-scrim", {})); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "scrim" });
    const page = await ctx.newPage(); const errs = []; watchErrors(page, errs, { prefix: "scrim" });
    for (const type of ["photos", "dinner"]) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=" + type + "&still=1");
      await until(() => page.evaluate(t => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=" + t + "]:not(.tc)")?.clientWidth, type), type, 10000);
      const out = await page.evaluate(async type => {
        const white = (() => { const k = document.createElement("canvas"); k.width = 800; k.height = 500; const g = k.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 800, 500); return k.toDataURL("image/jpeg", .9); })();
        window.tileData = () => ({ ideas: [{ id: "1", title: "Spaghetti alla puttanesca", area: "Italian", cat: "Pasta", thumb: white, why: "", steps: [], ingredients: [] }], list: {} });
        const m = Object.values(MODULES).find(x => x.type === type);
        m.s.style = type === "photos" ? "Full bleed" : "Classic"; THEMEV.tileStyle = "Standard"; document.documentElement.dataset.family = "standard";
        if (type === "photos") { m.s.captions = true; STATE.albums[""] = { album: "Summer at the lake", photos: [{ url: white, w: 800, h: 500, caption: "Summer at the lake", date: "2026-07-04T12:00:00" }] }; }
        render(m.id); await new Promise(r => setTimeout(r, 500)); render(m.id); await new Promise(r => setTimeout(r, 500));
        const c = document.querySelector("[data-type=" + type + "]:not(.tc)");
        const overlay = type === "photos" ? c.querySelector(".cap") : c.querySelector(".ph div");
        const text = type === "photos" ? c.querySelector(".cap") : c.querySelector(".ph b");
        if (!overlay || !text) return { missing: true };
        const lum = v => { const l = v.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
        const rgbOf = col => col.match(/[\d.]+/g).slice(0, 3).map(Number);
        const res = {};
        for (const [name, rgbv] of [["default", "0,0,0"], ["lighter", "68,68,68"]]) {
          document.documentElement.style.setProperty("--scrim-rgb", rgbv);
          const bg = getComputedStyle(overlay).backgroundImage;
          // the last color stop is the scrim at full strength, and where the ramp reaches it
          const stops = bg.match(/rgba?\([^)]*\)(?:\s+[\d.]+(?:%|px))?/g), last = stops[stops.length - 1], a = +(last.match(/rgba?\(([^)]*)\)/)[1].split(",")[3] || 1);
          const pm = last.match(/([\d.]+)(%|px)$/), pos = !pm ? 1 : pm[2] === "%" ? parseFloat(pm[1]) / 100 : parseFloat(pm[1]) / overlay.getBoundingClientRect().height;
          const o = overlay.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(text); const t = rg.getBoundingClientRect();      // the text itself, not its box
          const at = Math.min(1, Math.max(0, (t.top - o.top) / o.height) / pos);       // how far along the ramp the text's top edge is
          const alpha = a * at, sc = rgbOf(last);
          const back = sc.map(x => Math.round(x * alpha + 255 * (1 - alpha)));
          const ink = rgbOf(getComputedStyle(text).color), l1 = lum(ink), l2 = lum(back);
          res[name] = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
        }
        return res;
      }, type);
      assert.ok(!out.missing, type + ": its overlay and text are on the screen");
      assert.ok(out.default >= 4.5, type + " over a white picture, default scrim: " + out.default.toFixed(2));
      assert.ok(out.lighter >= 4.5, type + " over a white picture, lighter scrim: " + out.lighter.toFixed(2));
      console.log("✓ " + type + ": " + out.default.toFixed(1) + ":1 with the default scrim, " + out.lighter.toFixed(1) + ":1 with a lighter one, over a white picture");
    }
    // real photographs: a very bright one, a very dark one and a busy one, measured from the pixels actually drawn behind the text
    // (the tile is screenshot with its text made invisible, and the brightest pixel under each line of text is used)
    const fs = require("node:fs"), path = require("node:path");
    const PH = { bright: "risotto", dark: "shakshuka", busy: "coffee-cake" };
    const url = n => "data:image/jpeg;base64," + fs.readFileSync(path.join(__dirname, "..", "demo", "fixtures", "food", n + ".jpg")).toString("base64");
    for (const type of ["photos", "dinner"]) for (const [kind, name] of Object.entries(PH)) {
      await page.goto(srv.base + "/dash/content?preview=1&solo=" + type + "&still=1");
      await until(() => page.evaluate(t => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type=" + t + "]:not(.tc)")?.clientWidth, type), type, 10000);
      const info = await page.evaluate(async ([type, u]) => {
        window.tileData = () => ({ ideas: [{ id: "1", title: "Spaghetti alla puttanesca with olives and capers", area: "Italian", cat: "Pasta", thumb: u, why: "", steps: [], ingredients: [] }], list: {} });
        const m = Object.values(MODULES).find(x => x.type === type);
        m.s.style = type === "photos" ? "Full bleed" : "Classic"; THEMEV.tileStyle = "Standard"; document.documentElement.dataset.family = "standard";
        if (type === "photos") { m.s.captions = true; STATE.albums[""] = { album: "Summer at the lake", photos: [{ url: u, w: 800, h: 534, caption: "Summer at the lake", date: "2026-07-04T12:00:00" }] }; }
        render(m.id); await new Promise(r => setTimeout(r, 600)); render(m.id); await new Promise(r => setTimeout(r, 600));
        const c = document.querySelector("[data-type=" + type + "]:not(.tc)");
        const texts = type === "photos" ? [...c.querySelectorAll(".cap, .cap span")] : [...c.querySelectorAll(".ph b, .ph small, .ph span")];
        const rects = texts.filter(e => e.textContent.trim()).map(e => { const rg = document.createRange(); rg.selectNodeContents(e); const r = rg.getBoundingClientRect(), o = c.getBoundingClientRect(); return { x: r.x - o.x, y: r.y - o.y, w: r.width, h: r.height, color: getComputedStyle(e).color }; });
        const st = document.createElement("style"); st.id = "hideink"; st.textContent = "[data-type=" + type + "] *{color:transparent !important;text-shadow:none !important}"; document.head.appendChild(st);
        return rects;
      }, [type, url(name)]);
      const shot = await (await page.$("[data-type=" + type + "]:not(.tc)")).screenshot();
      const worst = await page.evaluate(async ([b64, rects]) => {
        const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
        const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const cx = cv.getContext("2d"); cx.drawImage(img, 0, 0);
        const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
        let min = 99;
        for (const r of rects) {
          const x = Math.max(0, Math.floor(r.x)), y = Math.max(0, Math.floor(r.y)), w = Math.max(1, Math.min(img.width - x, Math.ceil(r.w))), h = Math.max(1, Math.min(img.height - y, Math.ceil(r.h)));
          const d = cx.getImageData(x, y, w, h).data, ink = r.color.match(/[\d.]+/g).slice(0, 3).map(Number); let hi = 0;
          for (let i = 0; i < d.length; i += 4) hi = Math.max(hi, lum([d[i], d[i + 1], d[i + 2]]));
          const li = lum(ink); min = Math.min(min, (Math.max(li, hi) + .05) / (Math.min(li, hi) + .05));
        }
        document.getElementById("hideink").remove();
        return min;
      }, [shot.toString("base64"), info]);
      assert.ok(info.length > 0, type + " " + kind + ": text found");
      assert.ok(worst >= 4.5, type + " over a " + kind + " photo (" + name + "): " + worst.toFixed(2) + ":1");
      console.log("✓ " + type + " over a " + kind + " photo: " + worst.toFixed(1) + ":1 at the brightest pixel behind the text");
    }
    assert.deepEqual(errs, [], "page errors");
  });
})().catch(e => { console.error(e); process.exit(1); });
