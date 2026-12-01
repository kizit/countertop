// Month's Clean grid and Week ahead's Today wash, in Chromium (tools/tiles/month.js, week.js):
//   - Follow theme gives Classic (today's look) in every family; Classic is drawn without any style classes or new markup
//   - an explicit style wins; the saved style is never changed
//   - at small, usual, large, wide and tall boxes, in dark and in the light themes (Light, Newspaper, Japandi, Nordic, Mid-century):
//     nothing overflows, no text is under 15px, no event title is cut with "…", an event is either whole or counted (+N)
//   - every calendar event keeps its calendar's color
//   - text has at least 4.5:1 contrast against what is really drawn behind it (the tile is drawn with its text hidden and the pixels behind each word measured)
// Needs Node, Python 3 and Playwright with Chromium. Run with: node tests/calendar-styles-check.js
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { until, makeDataDir, startServer, runSuite } = require("./pw-helper");

const SHAPES = [["small", "&w=8&h=10"], ["usual", ""], ["large", "&w=24&h=20"], ["wide", "&w=24&h=8"], ["tall", "&w=8&h=24"]];
const THEMES = ["dark", "light", "newspaper", "japandi", "nordic", "mid-century"];
const CASES = [["month", "Clean grid", ".cs-clean"], ["week", "Today wash", ".cs-wash"]];

// a busy stretch: several events a day over the next days, long titles, an all-day event
const BUSY = () => {
  const day = (n, h, m) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return new Date(d.getTime() + (h * 60 + (m || 0)) * 60e3).toISOString(); };
  const titles = ["School drop-off", "Parent-teacher conference with Ms. Alvarez", "Piano lesson", "Soccer practice at Riverside Park", "Dinner with the Parks", "Book club"], cols = ["#7cb7ff", "#ff8a5c", "#c792ea", "#3ba55d", "#ffd166", "#ff6b81"];
  const out = [];
  [0, 1, 2, 3, 4, 5, 6, 9, 12, 15, 18, 21].forEach((n, k) => titles.slice(0, 2 + (k % 5)).forEach((t, i) => out.push({ summary: t, start: day(n, 8 + i * 2, 15), color: cols[(i + k) % 6], cal: "x" })));
  out.push({ summary: "Picture day", start: day(0, 0).slice(0, 10), allDay: true, color: "#ffd166", cal: "x" });
  return out;
};

async function main() {
  await runSuite("calendar-styles-check", async ({ openContext, watchErrors, onCleanup }) => {
    const data = makeDataDir("calstyles"); onCleanup(() => fs.rmSync(data, { recursive: true, force: true }));
    const srv = await startServer(data); onCleanup(() => srv.stop());
    const ctx = await openContext({ base: srv.base, viewport: { width: 1920, height: 1080 }, useFixtures: true, label: "calstyles" });
    const page = await ctx.newPage(); const errors = []; watchErrors(page, errors, { prefix: "calstyles" });
    const failures = [];

    for (const [type, style, cls] of CASES) {
      for (const theme of THEMES) for (const [shape, size] of SHAPES) {
        const tag = type + " " + theme + " " + shape;
        await page.goto(srv.base + "/dash/content?preview=1&solo=" + type + size + "&theme=builtin-" + theme + "&still=1", { waitUntil: "load" });
        await until(() => page.evaluate(() => typeof MODULES === "object" && Object.keys(MODULES).length && document.querySelector("[data-type]:not(.tc)")?.clientWidth), tag, 10000);
        await page.addStyleTag({ content: "#hint,#gear,#dots{display:none!important}" });
        const r = await page.evaluate(async ([type, style, evs]) => {
          STATE.events = JSON.parse(evs).filter(e => !isNaN(evDate(e)));
          const m = Object.values(MODULES).find(x => x.type === type), out = {};
          const draw = async () => { render(m.id); await new Promise(res => setTimeout(res, 150)); render(m.id); await new Promise(res => setTimeout(res, 150)); return document.querySelector("[data-type=" + type + "]:not(.tc)"); };
          out.saved = m.s.style;
          for (const fam of ["Standard", "Editorial", "Instrument"]) {
            THEMEV.tileStyle = fam; document.documentElement.dataset.family = fam.toLowerCase();
            const c = await draw();
            out["follow" + fam] = { style: styleOf(m), cls: c.className, html: c.innerHTML };
          }
          THEMEV.tileStyle = "Standard"; document.documentElement.dataset.family = "standard";
          m.s.style = "Classic"; out.classic = (await draw()).innerHTML;
          m.s.style = style;
          const c = await draw();
          out.style = styleOf(m); out.cls = c.className;
          out.over = c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1;
          const bad = { small: [], clip: [], color: [] };
          const leaves = [...c.querySelectorAll("*")].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length);
          for (const e of leaves) { const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 14.95) bad.small.push(e.className + " " + fs + " " + e.textContent.trim().slice(0, 20)); }
          const pills = [...c.querySelectorAll(".e,.ev")];
          for (const e of pills) {
            if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 || getComputedStyle(e).textOverflow === "ellipsis") bad.clip.push(e.textContent.trim().slice(0, 30));
            const cols = STATE.events.filter(x => x.summary && x.color && e.textContent.includes(x.summary)).map(x => parseInt(x.color.slice(1), 16));
            if (cols.length && !e.classList.contains("team") && !e.classList.contains("hol")) {
              const cs = getComputedStyle(e), edge = type === "week" ? cs.borderLeftColor : cs.boxShadow;
              if (!cols.some(n => edge.includes("rgb(" + [n >> 16, (n >> 8) & 255, n & 255].join(", ") + ")"))) bad.color.push(e.textContent.trim().slice(0, 20) + " " + edge);
            }
          }
          out.pills = pills.length; out.bad = bad;
          // words to measure: where each is, and its color
          out.words = leaves.filter(e => !e.closest(".mh")).map(e => { const b = e.getBoundingClientRect(), cs = getComputedStyle(e); return { x: b.left, y: b.top, w: b.width, h: b.height, color: cs.color, t: e.textContent.trim().slice(0, 18), op: +cs.opacity }; }).filter(w => w.w > 2 && w.h > 2);
          const box = c.getBoundingClientRect(); out.box = { x: box.left, y: box.top, w: box.width, h: box.height };
          return out;
        }, [type, style, JSON.stringify(BUSY())]);

        if (theme === "dark") {
          assert.equal(r.saved, "Follow theme", tag + ": saved style stays Follow theme");
          for (const fam of ["Standard", "Editorial", "Instrument"]) {
            assert.equal(r["follow" + fam].style, "Classic", tag + ": Follow theme is Classic under " + fam);
            assert.doesNotMatch(r["follow" + fam].cls, /cs-/, tag + ": Classic has no style classes");
            assert.doesNotMatch(r["follow" + fam].html, /class="(tm|dh|de)"/, tag + ": Classic keeps its usual markup");
          }
          assert.doesNotMatch(r.classic, /class="(tm|dh|de)"/, tag + ": explicit Classic keeps its usual markup");
        }
        assert.equal(r.style, style); assert.ok(r.cls.includes(cls.slice(1)), tag + ": " + r.cls);
        if (r.over) failures.push(tag + ": overflows");
        if (r.bad.small.length) failures.push(tag + ": text under 15px: " + r.bad.small.slice(0, 4).join("; "));
        if (r.bad.clip.length) failures.push(tag + ": event cut off: " + r.bad.clip.slice(0, 3).join("; "));
        if (r.bad.color.length) failures.push(tag + ": calendar color missing: " + r.bad.color.slice(0, 2).join("; "));

        // contrast against what is really behind each word: draw the tile again with its text invisible and read the pixels
        await page.addStyleTag({ content: "[data-type]:not(.tc) *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important}" });
        const png = await page.screenshot({ clip: { x: r.box.x, y: r.box.y, width: r.box.w, height: r.box.h } });
        const worst = await page.evaluate(async ([b64, words, box]) => {
          const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
          const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g = cv.getContext("2d"); g.drawImage(img, 0, 0);
          const k = img.width / box.w, lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
          let worst = { ratio: 99 };
          for (const w of words) {
            const fg = (w.color.match(/[\d.]+/g) || [0, 0, 0, 1]).map(Number); const a = (fg.length > 3 ? fg[3] : 1) * (w.op == null ? 1 : w.op);
            if (a === 0) continue;
            for (const [fx, fy] of [[.15, .5], [.5, .5], [.85, .5], [.5, .2], [.5, .8]]) {
              const px = Math.round((w.x - box.x + w.w * fx) * k), py = Math.round((w.y - box.y + w.h * fy) * k);
              if (px < 0 || py < 0 || px >= img.width || py >= img.height) continue;
              const bg = g.getImageData(px, py, 1, 1).data, c = [0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a)), l1 = lum(c), l2 = lum([bg[0], bg[1], bg[2]]), ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
              if (ratio < worst.ratio) worst = { ratio, t: w.t, bg: [bg[0], bg[1], bg[2]].join(","), fg: w.color };
            }
          }
          return worst;
        }, [png.toString("base64"), r.words, r.box]);
        if (worst.ratio < 4.5) failures.push(tag + ": contrast " + worst.ratio.toFixed(2) + " for “" + worst.t + "” (" + worst.fg + " on rgb(" + worst.bg + "))");
      }
    }
    assert.deepEqual(failures, [], "problems:\n  " + failures.join("\n  "));
    assert.deepEqual(errors, [], "no script errors");
    console.log("calendar-styles-check: ok");
  });
}
main().catch(e => { console.error(e); process.exit(1); });
