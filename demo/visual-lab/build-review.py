#!/usr/bin/env python3
"""Builds the Visual Lab review page (one folder: index.html + assets/) from the baseline captures.
   python3 demo/visual-lab/build-review.py <baseline-dir> <bugs-dir> <out-dir>
Needs Pillow."""
import html, json, os, sys
from PIL import Image

base, bugs, out = [os.path.abspath(p) for p in sys.argv[1:4]]
A = os.path.join(out, "assets"); os.makedirs(A, exist_ok=True)
man = json.load(open(os.path.join(base, "manifest.json")))

def webp(src, name, maxw=None, crop=None, q=78):
    im = Image.open(src).convert("RGB")
    if crop: im = im.crop(crop)
    if maxw and im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(os.path.join(A, name + ".webp"), "WEBP", quality=q, method=4)
    return "assets/" + name + ".webp"

def fig(src, caption, **kw):
    return '<figure><a href="%s" target="_blank"><img loading="lazy" src="%s" alt=""></a><figcaption>%s</figcaption></figure>' % (src, src, html.escape(caption))

# ---- evidence pictures for the bug list ----
E = {}
B = lambda n: os.path.join(bugs, n + ".png")
D = lambda n: os.path.join(base, n)
E["dry"] = webp(D("dashboards/everyday.newspaper.landscape.png"), "ev-dry-pill", crop=(1380, 20, 1900, 230))
E["nh"] = webp(D("dashboards/everyday.newspaper.landscape.png"), "ev-nexthours-newspaper", crop=(30, 440, 1080, 1060), maxw=900)
E["sun"] = webp(B("light-light-sunmoon"), "ev-sunmoon-light")
E["stk"] = webp(B("light-light-stocks"), "ev-stocks-light")
E["wk"] = webp(B("light-light-week"), "ev-week-light", maxw=1200)
E["mo"] = webp(B("light-light-month"), "ev-month-light", maxw=800)
E["pl"] = webp(B("icons-no-emoji-planes"), "ev-planes-no-emoji")
E["plE"] = webp(B("icons-emoji-planes"), "ev-planes-emoji")
E["sm"] = webp(B("icons-no-emoji-sunmoon"), "ev-sunmoon-no-emoji")
cfg = {c["theme"]: c["file"] for c in man.get("configured", [])}
for t in ("light", "dark", "japandi"):
    if t in cfg: E["cfg-" + t] = webp(D(cfg[t]), "ev-home-" + t, maxw=1500)

facts = json.load(open(os.path.join(bugs, "facts.json")))
facts.update(json.load(open(os.path.join(bugs, "facts-more.json"))))

BUGS = [
 dict(id="B1", title="Home and Sensor controls are nearly invisible on light themes", sev="High", who="Everyone on a light theme who uses Home Assistant",
  what="Toggles, steppers, chips, buttons and the row dividers in the Home and Sensor tiles are drawn with white-on-transparent colors (rgba(255,255,255,…) and #fff). On a light card they disappear.",
  where="tools/tiles/ha.js (CSS block ~L306-330), tools/tiles/hasensor.js (~L37-51)",
  repro="Light, Nordic, Japandi or Newspaper theme, any Home tile with a light or lock. See the picture below (test Home Assistant with five things).",
  imgs=[("cfg-light","Light theme: off switches and the − / + buttons are white on white"),("cfg-dark","Dark theme: the same tile, for comparison")], 
  pr="PR 1: Home and Sensor controls use theme colors", test="Playwright check against the test Home Assistant: for each light theme, every control's text and fill reach 3:1 against the card (computed colors, no screenshots). Extends tests/theme-contrast-check.js.",
  look="Fixes only things that are unreadable today; dark themes look the same."),
 dict(id="B2", title="Light themes keep the dark theme's pale status colors", sev="High", who="Light theme users",
  what="html.light only redefines the green (--ok). Blue rain %, orange warnings and red drops stay pastel (#8fc3ff, #ffc850, #ff8a80) on white cards: low contrast. Red down-arrows in Stocks and the 60% rain line in Week ahead are examples.",
  where="tools/dash/style.css L6 and L576",
  repro="Light theme; Week ahead rain %, Stocks down move, Sensor/Home warnings.",
  imgs=[("stk","Stocks on Light: the pale red for a down move is hard to read")],
  pr="PR 2: Light-theme chrome and status colors", test="Playwright: on every light built-in theme, --info/--warn/--bad against the card color reach 4.5:1. tests/theme-contrast-check.js already does this for text, so it grows three more tokens.",
  look="Rain %, warnings and drops get a darker shade on light themes only."),
 dict(id="B3", title="\"Dry for the next 12 hours\" turns into a blue box on light themes", sev="Medium", who="Light theme users",
  what="html.light .pill (blue box) is more specific than .pill.dry (no box), so the calm 'dry' note is drawn like a rain alert.",
  where="tools/dash/style.css L114 vs L582",
  repro="Any light theme with a dry forecast. Pictured: Newspaper, top right.",
  imgs=[("dry","Newspaper theme, top right: the calm note drawn as a blue alert box")], pr="PR 2 (same PR as B2)", test="Computed-style check: .pill.dry has no background or border on a light theme.", look="The dry note is plain text again, as on dark themes."),
 dict(id="B4", title="Other hard-coded white in light themes: Sun & Moon arc, Stocks dashed line, Tempo cycle text, page dots, gear and stack dots", sev="Medium", who="Light theme users",
  what="The Sun & Moon arc and horizon (white strokes, nothing visible), the Stocks previous-close line, Tempo's white/pale-blue/pale-red cycle text, the page dots at the bottom, the settings gear and the stack dots are white. The Picture tile's caption text is dark on a dark gradient.",
  where="tiles/sunmoon.js L18-19, tiles/stocks.js L59, tiles/tempo.js L37, dash/style.css L341-343 and L366, tiles/image.js L13",
  repro="Light theme, Sun & Moon tile (the arc is missing in the picture).", imgs=[("sun","Sun & Moon on Light: the arc and horizon are white, so they are missing"),("cfg-light","Picture caption (Coffee cake, bottom left) is dark on a dark gradient")],
  pr="PR 2 (same PR as B2)", test="Computed-style/contrast check per tile on light themes. The Picture caption is checked with a picture set.", look="Same shapes, darker ink on light themes."),
 dict(id="B5", title="With Simple symbols or No emoji, working icons disappear", sev="High", who="Anyone using No emoji or Simple symbols",
  what="Those modes strip every emoji, including ones that are controls or map markers. Measured here: the Space station marker is empty in both modes, and Sun & Moon reads 'Sunrise 6:52 AM … Sunrise' (the word is added twice). By the code: Home's play, pause, start and press buttons (▶ ⏸), the Planes map markers (✈️) and refresh buttons lose their glyphs and draw blank.",
  where="tools/dash/looks.js (EMOX, lookText), tiles/iss.js L7, tiles/planes.js L56, tiles/ha.js L204-225, tiles/sunmoon.js L20",
  repro="Controls → Settings → Icons → No emoji, then look at Planes, Space station, Home, Sun & Moon. Pictured: Planes in No emoji (left) and Emoji (right).",
  imgs=[("pl","Planes with No emoji: no plane icons"),("plE","Planes with Emoji"),("sm","Sun & Moon with No emoji: the label appears twice")],
  pr="PR 3: Functional icons stay when emoji are off", test="Playwright with Icons = No emoji and Simple symbols: no button, chip or marker in Home, Sensor, Planes or Space station is empty, and Sun & Moon shows each label once. A small 'functional glyph' exemption, independent of any future icon set.",
  look="Only fixes missing controls. Emoji mode is untouched."),
 dict(id="B6", title="Calendar colors are ignored in Week ahead, Month and Next hours", sev="Medium", who="Anyone with more than one calendar",
  what="Agenda, Next event and Timeline use each calendar's color; Week ahead, Month and Next hours don't. Measured in Week ahead: every event uses the theme accent except the team match, whichever calendar it is on.",
  where="dash/style.css L124 (.day .ev), tiles/week.js, tiles/month.js, tiles/nexthours.js",
  repro="Demo data has two calendars (Family blue, School orange). Week ahead shows all events in the accent color.", imgs=[("wk","Week ahead on Light: every event is the same blue, whichever calendar it is on")],
  pr="PR 4: Calendar colors in Week ahead, Month and Next hours", test="Playwright: with two calendars of different colors, each event in these three tiles carries its calendar's color.",
  look="Smallest change: reuse the existing color mark (a colored edge or dot). How event pills should look is a lab experiment, not part of this PR."),
 dict(id="B7", title="Exporting a layout loses per-box text size and the portrait arrangement", sev="Medium", who="Anyone sharing a layout or submitting it to Community",
  what="A box keeps h, id, loff, mod, p, ts, w, x, y; the exported box keeps only x, y, w, h, tiles (and every). Text size (ts) is lost, and so is the portrait arrangement (p) with the 'left off portrait' flag (loff). Importing the file gives different text sizes and a re-flowed portrait screen.",
  where="tools/control/library.js libPack (~L230-257) and libRead (~L347)",
  repro="Measured: a box with ts 1.25, p and loff set exports as h, tiles, w, x, y.", imgs=[],
  pr="PR 5: Layout export keeps text size and portrait arrangement", test="Round-trip test in browser-check.js: export a page with ts/p/loff, read it back, compare. Old files (no ts/p) still import.",
  look="Files exported earlier simply lack the new keys, so nothing changes for them. Format stays 1 (the keys are optional)."),
 dict(id="B8", title="The Today highlight is a fixed warm peach on every light theme", sev="Low", who="Light theme users",
  what="html.light .day.today and .cell.today use rgba(255,248,240,.95) whatever the accent. On Nordic, Japandi or Newspaper this is a peach box that matches nothing. (Making sub-cards follow the theme's edges and corners is a design choice, kept for the lab.)",
  where="tools/dash/style.css L581", repro="Pictured: Week ahead, Light theme, Today.", imgs=[("wk","Today is a peach box")],
  pr="PR 6: Today highlight follows the theme accent", test="theme-compat-check fixture regenerated with this one intentional difference noted; computed background on Today uses the accent.",
  look="Visible change for existing light-theme users, small. Needs your OK."),
]
UNVERIFIED = [
 ("Planes and Next hours headings ignore 'Titles off'", "html.notitles only hides .card > h3; Planes' heading sits inside .side and Next hours uses its own overlay title. Not yet reproduced with titles off. Will confirm inside whichever PR touches those tiles."),
 ("Text scaling selector is stale", "style.css L573 exempts [data-mod=\"stage\"] but data-mod holds a tile id, so Radar, Space station and Photos may be scaled when they should not be. Not reproduced yet."),
]
DROPPED = [
 ("List tile unreadable on light themes, List vs Daily differing", "Fixed by #124 (still open; the List tile moves to theme colors and Daily becomes a List). Not repeated here."),
 ("Sales tile hard-coded green (#9be38f)", "Already gone from tiles/sales.js on main."),
 ("'Big numbers' font does not reach Countdown, Sensor, World clock, Hourly", "By design: docs/theming.md says it applies to Clock and Weather designs and to community tiles. Moved to the lab as a possible change."),
 ("Everything about the Next hours chart (dark slab on light themes, font, event pills)", "The black slab is real (measured: the tile is rgb(11,15,22) on Light) but fixing it means choosing colors for the curve and events, so it is a lab experiment (picture below), not a bug-fix PR."),
 ("Heading styles, tabular numerals, type scale, icons as line icons, per-box styles, new starters", "Design decisions: stage 2 and 3 of the lab."),
]

def bug_html(b):
    imgs = "".join(fig(E[k], c) for k, c in b["imgs"])
    return ('<section class="bug" id="%(id)s"><h3><span class="id">%(id)s</span> %(title)s <span class="sev %(sev)s">%(sev)s</span></h3>'
            '<p>%(what)s</p><dl><dt>Where</dt><dd>%(where)s</dd><dt>Repro</dt><dd>%(repro)s</dd><dt>Proposed PR</dt><dd><b>%(pr)s</b></dd>'
            '<dt>Regression test</dt><dd>%(test)s</dd><dt>Who sees a change</dt><dd>%(look)s</dd><dt>Affects</dt><dd>%(who)s</dd></dl><div class="figs">%(imgs)s</div></section>') % {**{k: html.escape(v) for k, v in b.items() if isinstance(v, str)}, "imgs": imgs}

# ---- gallery: webp copies of the baseline ----
THEMES = man["themes"]; NAMES = {"dark": "Dark", "light": "Light", "newspaper": "Newspaper (editorial)", "japandi": "Japandi (clear)"}
tiles = {}
for t in man["tiles"]:
    ims = [Image.open(os.path.join(base, x["file"])).convert("RGBA") for x in t["shots"]]
    gap = 16; tot = sum(i.width for i in ims) + gap * (len(ims) - 1)
    k = min(1.0, 1800 / tot)
    ims = [i.resize((max(1, round(i.width * k)), max(1, round(i.height * k))), Image.LANCZOS) for i in ims]
    strip = Image.new("RGBA", (sum(i.width for i in ims) + round(gap * k) * (len(ims) - 1), max(i.height for i in ims)), (0, 0, 0, 0)); x = 0
    for i in ims: strip.paste(i, (x, 0)); x += i.width + round(gap * k)
    name = "t-%s.%s" % (t["type"], t["theme"]); strip.save(os.path.join(A, name + ".webp"), "WEBP", quality=72, method=4)
    tiles.setdefault(t["type"], {})[t["theme"]] = ("assets/" + name + ".webp", " · ".join("%s %s" % (x["size"], x["grid"]) for x in t["shots"]))

dash = []
for d in man["dashboards"]:
    n = os.path.basename(d["file"])[:-4]
    dash.append(dict(d, web=webp(os.path.join(base, d["file"]), "d-" + n, maxw=1280 if d["orientation"] == "landscape" else 760, q=74)))
conf = [dict(c, web=E.get("cfg-" + c["theme"]) or webp(os.path.join(base, c["file"]), "c-" + c["theme"], maxw=1500)) for c in man.get("configured", [])]

def tile_rows(theme):
    h = []
    for ty in sorted(tiles):
        w, cap = tiles[ty][theme]
        h.append('<div class="trow" data-t="%s"><h4>%s</h4><figure><a href="%s" target="_blank"><img loading="lazy" src="%s" alt="%s"></a><figcaption>%s (grid units)</figcaption></figure></div>' % (ty, ty, w, w, ty, cap))
    return "".join(h)

panes = "".join('<div class="pane" id="th-%s" hidden>%s</div>' % (t, tile_rows(t)) for t in THEMES)
dash_html = ""
for key in sorted({d["layout"] for d in dash}, key=lambda k: ["everyday", "atmospheric", "minimal", "kitchen", "weather", "planner"].index(k)):
    items = [d for d in dash if d["layout"] == key]
    dash_html += '<h4>%s</h4><div class="dgrid">%s</div>' % (key.capitalize(), "".join(
        '<figure class="%s"><a href="%s" target="_blank"><img loading="lazy" src="%s" alt=""></a><figcaption>%s · %s</figcaption></figure>' % (d["orientation"], d["web"], d["web"], "its own theme" if d["theme"] == "own" else NAMES.get(d["theme"], d["theme"]), d["orientation"]) for d in items))
conf_html = "".join('<figure><a href="%s" target="_blank"><img loading="lazy" src="%s" alt=""></a><figcaption>%s</figcaption></figure>' % (c["web"], c["web"], NAMES.get(c["theme"], c["theme"])) for c in conf)

CSS = """
:root{color-scheme:light dark;--bg:#fafaf7;--fg:#1c1b19;--dim:#6a665f;--line:#d9d5cc;--card:#fff;--acc:#2f6a8c}
@media (prefers-color-scheme:dark){:root{--bg:#141516;--fg:#ececea;--dim:#9a9a94;--line:#2c2e30;--card:#1c1e20;--acc:#7cb7ff}}
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;background:var(--bg);color:var(--fg)}
header,main{max-width:1280px;margin:0 auto;padding:20px 24px}header h1{margin:.2em 0 .1em;font-size:28px}.sub{color:var(--dim);margin:0}
nav{position:sticky;top:0;background:var(--bg);border-bottom:1px solid var(--line);z-index:5}nav div{max-width:1280px;margin:0 auto;padding:8px 24px;display:flex;gap:8px;flex-wrap:wrap}
nav a,button.tab{padding:6px 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;color:var(--fg);background:var(--card);font:inherit;cursor:pointer}
button.tab.on{background:var(--acc);color:#fff;border-color:var(--acc)}
h2{margin:1.6em 0 .4em;font-size:22px}h3{font-size:18px;margin:0 0 6px}h4{margin:1.2em 0 .3em;font-size:15px}
.note{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 16px;margin:12px 0}
.bug{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 20px;margin:14px 0}
.sev{font-size:12px;border-radius:999px;padding:1px 9px;margin-left:6px;vertical-align:2px;color:#fff;background:#888}.sev.High{background:#c0392b}.sev.Medium{background:#c77d12}.sev.Low{background:#5b7aa6}
.id{display:inline-block;min-width:2em;color:var(--dim)}
dl{display:grid;grid-template-columns:130px 1fr;gap:4px 12px;margin:10px 0;font-size:14.5px}dt{color:var(--dim)}dd{margin:0}
figure{margin:0}figcaption{font-size:12.5px;color:var(--dim);margin-top:3px}img{max-width:100%;height:auto;border:1px solid var(--line);border-radius:8px;display:block}
.figs{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}.figs figure{max-width:46%}
.trow{border-top:1px solid var(--line);padding:6px 0 14px}.sz{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap}.sz figure{flex:0 1 auto;max-width:33%}.sz img{max-height:420px;width:auto}
.dgrid{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}.dgrid figure.landscape{width:calc(50% - 7px)}.dgrid figure.portrait{width:calc(25% - 11px)}
ul{padding-left:1.2em}code{font:13px ui-monospace,monospace;background:var(--line);padding:1px 5px;border-radius:4px}
pre{background:var(--card);border:1px solid var(--line);padding:12px;border-radius:8px;overflow:auto;font-size:13px}
@media(max-width:800px){.figs figure,.sz figure,.dgrid figure.landscape{max-width:100%;width:100%}.dgrid figure.portrait{width:48%}dl{grid-template-columns:1fr}}
"""
JS = """
const tabs=[...document.querySelectorAll('button.tab')],panes=[...document.querySelectorAll('.pane')];
function show(id){tabs.forEach(b=>b.classList.toggle('on',b.dataset.p===id));panes.forEach(p=>p.hidden=p.id!==id)}
tabs.forEach(b=>b.onclick=()=>show(b.dataset.p));show('th-dark');
const f=document.getElementById('f');f.oninput=()=>document.querySelectorAll('.trow').forEach(r=>r.style.display=!f.value||r.dataset.t.includes(f.value.toLowerCase())?'':'none');
"""
page = """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Countertop Visual Lab · Stage 1: baseline and bugs</title><style>%(CSS)s</style></head><body>
<header><h1>Visual Lab · Stage 1</h1><p class="sub">Baseline of current Countertop (%(ver)s, main as of 29 Nov 2026) and the list of objective bugs. No redesigns here.</p>
<div class="note"><b>How to read this page.</b> The <a href="#bugs">bug list</a> holds things that are plainly broken, each with a proposed focused PR and regression test. Nothing is opened until you approve it. The <a href="#baseline">baseline</a> is the look today, kept as the fixed reference for every later experiment: made-up demo data, fixed time (Thu 19 Nov 2026, 9:24 AM, Denver), no network, so it can be re-captured identically with <code>node demo/visual-lab/capture-baseline.js</code> from the lab branch.</div></header>
<nav><div><a href="#bugs">Bugs</a><a href="#unverified">Unverified and dropped</a><a href="#baseline">Baseline: tiles</a><a href="#dash">Baseline: dashboards</a><a href="#setup">Baseline: Home and Picture</a></div></nav><main>
<h2 id="bugs">Objective bugs (re-checked against main)</h2>
<p class="sub">Proposed order is the PR order. PR 1 to 5 fix things that are unreadable, missing or lost, with no change to how anything looks when it works. PR 6 changes a look and needs your explicit OK.</p>
%(bugs)s
<h2 id="unverified">Not yet reproduced</h2><ul>%(unv)s</ul>
<h2>Left out of the bug list</h2><ul>%(drop)s</ul>
<h2>Measured facts</h2><pre>%(facts)s</pre>
<h2 id="baseline">Baseline: all %(n)s built-in tiles</h2>
<p class="sub">Each tile at its smallest, usual and double-usual size (grid units shown), landscape 1920×1080, in four themes. Click a theme. Home, Sensor, Picture, Camera, Tempo and some other tiles show their "set up" state because the demo has no source for them; Home, Sensor and Picture are shown set up in the last section. Space station needs a live position service, so it shows its no-data message (its text mentions this lab's blocked network; ignore it).</p>
<p><button class="tab" data-p="th-dark">Dark</button> <button class="tab" data-p="th-light">Light</button> <button class="tab" data-p="th-newspaper">Newspaper (editorial)</button> <button class="tab" data-p="th-japandi">Japandi (clear)</button> &nbsp; <input id="f" placeholder="filter tiles" style="padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--fg)"></p>
%(panes)s
<h2 id="dash">Baseline: whole dashboards</h2><p class="sub">Everyday and the five starter layouts, landscape 1920×1080 and portrait 1080×1920. Everyday in all four themes; the others in their own theme plus Dark and Light.</p>%(dash)s
<h2 id="setup">Baseline: Home, Sensor and Picture tiles, set up</h2><p class="sub">Against the repository's test Home Assistant (a few lights, a switch, a lock, a garage door) and a drawn picture.</p><div class="figs">%(conf)s</div>
</main><script>%(JS)s</script></body></html>"""
open(os.path.join(out, "index.html"), "w").write(page % dict(CSS=CSS, JS=JS, ver=html.escape(man["version"] or ""), bugs="".join(bug_html(b) for b in BUGS),
  unv="".join("<li><b>%s.</b> %s</li>" % (html.escape(a), html.escape(b)) for a, b in UNVERIFIED), drop="".join("<li><b>%s.</b> %s</li>" % (html.escape(a), html.escape(b)) for a, b in DROPPED),
  facts=html.escape(json.dumps(facts, indent=1)), n=len(tiles), panes=panes, dash=dash_html, conf=conf_html))
print("wrote", out, sum(os.path.getsize(os.path.join(A, f)) for f in os.listdir(A)) // 1024, "KB of pictures")

# one self-contained file (for publishing as a single page): pictures inlined as data: URIs
if len(sys.argv) > 4 and sys.argv[4] == "--inline":
    import base64, re
    h = open(os.path.join(out, "index.html")).read()
    h = re.sub(r'<a href="assets/[^"]+" target="_blank">', '', h).replace('</a><figcaption>', '<figcaption>')      # no link to a second copy of the picture
    h = re.sub(r'assets/[\w.\-]+\.webp', lambda m: "data:image/webp;base64," + base64.b64encode(open(os.path.join(out, m.group(0)), "rb").read()).decode(), h)
    open(os.path.join(out, "review.html"), "w").write(h); print("wrote review.html", len(h) // 1024, "KB")
