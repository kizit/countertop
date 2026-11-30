#!/usr/bin/env python3
"""Builds the Stage 3 gallery:  python3 build-stage3.py <captures dir> <out dir>
   out/index.html (gallery with approve/revise/reject), out/explorer.html (self-contained interactive explorer), out/img/*.jpg"""
import sys, os, json, base64, re, subprocess, html
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from manifests import COMPS
src, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__)); repo = os.path.abspath(os.path.join(here, "../../.."))
os.makedirs(out + "/img", exist_ok=True)
M = json.load(open(src + "/manifest.json"))
E = html.escape

# ---- images -> jpg
def conv(name, maxw=1920):
    p = f"{src}/{name}.png"
    if not os.path.exists(p): return None
    im = Image.open(p).convert("RGB")
    if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(f"{out}/img/{name}.jpg", quality=80, optimize=True); return f"img/{name}.jpg"
for k, v in M["shots"].items(): conv(v["file"][:-4], 1500 if "close" in k else 1920)
def img(key, cap, label=None, cls=""):
    f = conv(key) if not os.path.exists(f"{out}/img/{key}.jpg") else f"img/{key}.jpg"
    if not f: return ""
    kind = M["shots"].get(key, {}).get("kind", "proto"); lab = {"real": ("Actual Countertop render (current main, v" + str(M.get("baselineVersion", "")) + ")", "real"), "ref": ("Closest design reference: Wildcard standalone prototype (not Countertop)", "ref"), "proto": ("Stage 3 prototype: speculative, not Countertop code", "proto")}[kind]
    return f'<figure class="{cls}"><a href="{f}" target="_blank"><img loading="lazy" src="{f}" alt="{E(cap)}"></a><figcaption><span class="tag {lab[1]}">{E(lab[0])}</span> {E(cap)}</figcaption></figure>'

# ---- data from the model
tiles = json.loads(subprocess.check_output(["node", "-e", "console.log(JSON.stringify(require('%s/kit/model.js').TILES))" % here]))
tests = subprocess.run(["node", here + "/test-model.js"], capture_output=True, text=True).stdout.strip().splitlines()
def audit_rows(cid):
    a = M["audits"].get(cid + "-land") or {}
    rows = "".join(f'<tr><td>{E(b["id"])}</td><td>{E(b["tile"])}</td><td>{E(tiles[b["tile"]]["styles"].get(b["style"], b["style"]))}</td><td><span class="via {b["via"]}">{ {"follow":"Follow theme","default":"Default (no answer in this family)","explicit":"Explicit","fallback":"Fallback"}.get(b["via"], b["via"]) }</span></td><td>{b["w"]}x{b["h"]}</td><td>{E(b["room"])}</td></tr>' for b in a.get("boxes", []))
    return f'<table class="t"><tr><th>Box</th><th>Tile</th><th>Resolved style</th><th>How</th><th>Inner px</th><th>Room classes</th></tr>{rows}</table>'
def counts(cid):
    a = (M["audits"].get(cid + "-land") or {}).get("boxes", []); n = len(a); ex = sum(1 for b in a if b["via"] == "explicit"); fo = sum(1 for b in a if b["via"] == "follow"); de = n - ex - fo
    return n, fo, de, ex
def overflow_note(cid):
    bad = [f"{k.split('-',1)[1]}: {', '.join(v['overflow'])}" for k, v in M["audits"].items() if k.startswith(cid + "-") and v["overflow"]]
    return "Fit audit (content taller or wider than its box): " + ("none in any of this composition's captures" if not bad else "; ".join(bad))

# ---- composition sections
def comp_section(c):
    cid = c["id"]; n, fo, de, ex = counts(cid)
    shots = [(f"{cid}-land", "Landscape, normal household"), (f"{cid}-busy", "Landscape, busy household: long titles, 20 grocery items, 9 events today"), (f"{cid}-sparse", "Landscape, nearly empty content"), (f"{cid}-port", "Portrait"), (f"{cid}-small", "Small screen (Echo Show 8 class, 1280x800), same layout, only adaptive composition")]
    if cid + "-night" in M["shots"]: shots.append((f"{cid}-night", "Night (22:10): the theme's night appearance"))
    for k in M["shots"]:
        if k.startswith(cid + "-bg-"): shots.append((k, "Another background: " + k.split("-bg-")[1] + ". Ink, accent and surfaces flip with brightness; busy scenes get a panel instead of a scrim."))
    big = "".join(img(k, cap, cls="w2" if "port" in k else "") for k, cap in shots[:3])
    rest = "".join(img(k, cap, cls="w3" if "port" in k else "w2") for k, cap in shots[3:])
    closes = "".join(img(k, "Close-up of the " + k.split("-close-")[1] + " box (2x)", cls="w2") for k in M["shots"] if k.startswith(cid + "-close-"))
    comp = "".join(img(k, "Today's Countertop for comparison: the real Everyday layout" + (" in the Newspaper theme" if "newspaper" in k else ""), cls="w2") for k in c["real"] if k in M["shots"])
    comp += "".join(img(k, "Closest design reference", cls="w2") for k in M["shots"] if k.startswith(cid + "-ref-"))
    li = lambda xs: "<ul>" + "".join(f"<li>{E(x)}</li>" for x in xs) + "</ul>"
    lv = c["levels"]
    return f'''<section class="comp" id="{cid}"><h2><span class="code">{c["code"]}</span> {E(c["name"])} <small>{E(c["tagline"])}</small></h2>
<p class="intent">{E(c["intent"])}</p>
<div class="dec" data-id="{cid}"></div>
<h3>Pictures</h3><div class="grid">{big}</div><div class="grid">{rest}</div>
<h3>Close-ups of distinctive tiles</h3><div class="grid">{closes}</div>
<h3>Compared with</h3><div class="grid">{comp}</div>
<h3>Architecture manifest</h3>
<table class="t m"><tr><th>Theme</th><td>{E(c["theme"])}</td></tr><tr><th>Presentation family</th><td>{E(c["family"])}</td></tr><tr><th>Layout</th><td>{E(c["layout"])}</td></tr><tr><th>Existing tiles used</th><td>{E(c["tiles"])}</td></tr>
<tr><th>Style selections</th><td>{n} boxes: <b>{fo}</b> follow the theme's family, <b>{de}</b> use the tile's default (the family has no answer), <b>{ex}</b> are explicit. {E(c["styles"])}</td></tr>
<tr><th>Per-box appearance overrides</th><td>{E(c["boxes"])}</td></tr><tr><th>Adaptive composition</th><td>{E(c["adaptive"])}</td></tr><tr><th>Tile Designer designs</th><td>{E(c["designs"])}</td></tr>
<tr><th>New tile styles required</th><td>{E(c["newstyles"])}</td></tr><tr><th>New drawing primitives</th><td>{E(c["primitives"])}</td></tr><tr><th>New tiles required</th><td>{E(c["newtiles"])}</td></tr>
<tr><th>Unsupported or experimental</th><td>{E(c["experimental"])}</td></tr><tr><th>Deferred to the roadmap</th><td>{E(c["deferred"])}</td></tr>
<tr><th>Capability levels</th><td><b>1 Existing:</b> {E(lv["1"])}<br><b>2 Proposed extensions:</b> {E(lv["2"])}<br><b>3 More architecture:</b> {E(lv["3"])}<br><b>4 Speculative:</b> {E(lv["4"])}</td></tr></table>
<details><summary>Box-by-box resolution (generated from the prototype)</summary>{audit_rows(cid)}<p class="note">{E(overflow_note(cid))}</p></details>
<div class="cols"><div><h3>Known limitations and tradeoffs</h3>{li(c["limits"])}</div><div><h3>Implementation feasibility</h3><p>{E(c["feas"])}</p><h3>Versus current Countertop</h3><p>{E(c["vs"])}</p><h3>Design reference</h3><p>{E(c["ref"])}</p><h3>My assessment</h3><p>{E(c["eval"])}</p></div></div></section>'''

# ---- Part E
def esec():
    cap = {"e1": "Dark Sky + Standard", "e2": "Newspaper + Editorial", "e3": "Instrument dark + Instrument", "e4": "Warm Japandi + Editorial", "e5": "Instrument light + Instrument", "e6": "Newspaper colors with the Instrument family (family chosen independently)", "e7": "Newspaper + Editorial, with one explicit style (Forecast = Range bars) and box overrides (Agenda tinted and outlined, Chart clear)"}
    g = "".join(img(f"{k}-land", f"{k.upper()}: {v}", cls="w2") for k, v in cap.items())
    more = "".join(img(k, d, cls="w3") for k, d in [("e2-port", "Same layout, portrait, Editorial"), ("e3-port", "Same layout, portrait, Instrument"), ("e2-busy", "Busy fixture, Editorial"), ("e3-busy", "Busy fixture, Instrument"), ("e1-small", "1280x800, Standard"), ("e3-small", "1280x800, Instrument"), ("e3-night", "Night, Instrument"), ("e2-icons-emoji", "Newspaper recommends line icons, but this user's explicit Emoji choice is kept"), ("e2-icons-words", "Words only: informational icons hide; functional Home icons stay")])
    return f'''<section id="parte"><h2>Part E: one layout, seven experiences</h2>
<p>This is the experiment that matters most. <b>The same layout</b> (the Evolutionary Everyday arrangement with every per-box setting removed, same data, same tile sizes) is drawn with seven different theme and family combinations. In e1 to e6 <b>no tile has an explicit style and no box has an override</b>; everything is Follow theme. Use the <a href="explorer.html" target="_blank">interactive explorer</a> to change theme, family, a tile's style and a box's appearance yourself.</p>
<div class="grid">{g}</div><h3>More views of the same layout</h3><div class="grid">{more}</div>
<div class="cols"><div><h3>What this shows</h3><ul>
<li><b>Meaningful transformation with no per-tile work.</b> Switching theme+family changed the clock, date, weather, forecast, agenda, next event, dinner, list, home controls, sun arc and week presentation without touching a single tile.</li>
<li><b>Independence works.</b> e6 keeps Newspaper's colors and type but uses Instrument presentations. A family is not welded to a theme.</li>
<li><b>Explicit choices survive.</b> In e7 Forecast keeps Range bars while its neighbours follow the Editorial family; box overrides (tint, outline, clear) apply on top of the theme.</li>
<li><b>Existing preferences survive.</b> The Emoji picture shows a user's explicit icon choice beating the theme's recommendation.</li>
<li><b>Responsive composition</b> was exercised at three sizes and two orientations with the same layout data.</li></ul></div>
<div><h3>What it exposed (limits of the model)</h3><ul>
<li><b>Two new theme tokens appeared.</b> Range-bar tracks and rings need a <code>track</code> color (in Newspaper the hairline color is full ink, so tracks went black); photo backgrounds need a <code>scrim</code>. Neither is a new concept, but each is a theme property to add.</li>
<li><b>Families can leave tiles behind.</b> Tiles with no style for a family (Tip, Countdown in Editorial) keep their default; the mix looks fine here, but a curated starter should check it.</li>
<li><b>Light + Instrument and Newspaper + Instrument need contrast review</b> (accent on cream, blue on white) before they ship as built-ins.</li>
<li><b>Compositions with standard family need explicit styles</b> for refined options (Day periods, Today wash, Clean grid) because making them follow the Standard family would change existing users' screens. See the family verdict.</li></ul></div></div></section>'''

# ---- backward compatibility
COMPAT = [
 ("Existing user updates Countertop", "Existing presentation retained", "Unit test: with every theme on Standard, new style-enabled tiles resolve to today's default style (all 19 tile types)", "Verified in prototype logic. Needs an app test with a real saved config."),
 ("Existing user changes an accent color", "Presentation retained", "Unit test: style resolution depends only on the setting and the theme family, not colors", "Verified in logic."),
 ("User intentionally applies a new Editorial theme", "Follow-theme tiles adopt recommended presentations", "Unit test + e2/e3 pictures; tiles with no answer keep defaults", "Verified in logic and pictures."),
 ("User explicitly selects a tile style", "Selection survives theme changes", "Unit test across all three families; e7 picture; explorer", "Verified in logic."),
 ("Scheduled theme changes", "Follow-theme tiles respond predictably", "Same resolution function runs per render (night pictures show a theme variant)", "Needs an app test: the real page reloads on schedule changes, so resolution happens on every load."),
 ("Existing Tile Designer design", "Keeps precedence and appearance", "Unit test: a design beats both Follow theme and an explicit style", "Verified in logic; confirm in the app."),
 ("Older layout imported", "Existing visual intent preserved", "Unit test: missing box appearance imports as Follow theme; missing style stays unset", "Verified in logic."),
 ("New curated starter installed", "Receives the complete designed experience", "A starter would carry theme (with family) + layout + explicit styles + box appearance, all existing mechanisms", "Design check only; no installer was built."),
 ("Newer layout opened by older Countertop", "Graceful fallback", "Unit test: unknown style id falls back to the default; box appearance is dropped by the export allowlist and ignored", "Verified in logic. Confirm against the real libRead."),
 ("Saved theme snapshots, built-in defaults, community/Studio tiles", "No surprises", "Not exercised: needs the real theme store and sandbox", "Open. See risks."),
]
def compat():
    rows = "".join(f"<tr><td>{E(a)}</td><td>{E(b)}</td><td>{E(c)}</td><td>{E(d)}</td></tr>" for a, b, c, d in COMPAT)
    tl = "".join(f"<li>{E(t)}</li>" for t in tests)
    return f'''<section id="compat"><h2>Backward compatibility, tested where it can be</h2><p>The presentation rules are pure functions (<code>stage3/kit/model.js</code>) with a unit test file (<code>stage3/test-model.js</code>). They run in under a second and never touch a browser. They cover resolution and the "never save the resolved style" rule, not the real config store, so each row says what is and is not proven.</p>
<table class="t"><tr><th>Scenario</th><th>Expected</th><th>Evidence</th><th>Status</th></tr>{rows}</table><details><summary>Unit test output</summary><ul class="tests">{tl}</ul></details></section>'''

# ---- inventory
def inventory():
    rows = ""
    for k, t in tiles.items():
        fam = ", ".join(f"{f}: {t['styles'][s]}" for f, s in t["fam"].items()) or "no family styles"
        rows += f"<tr><td>{k}{' <b>(new tile)</b>' if t.get('isNew') else ''}</td><td>{E(t['styles'][t['def']])} (today's look)</td><td>{E(', '.join(v for s, v in t['styles'].items() if s != t['def']) or '-')}</td><td>{E(fam)}</td></tr>"
    return f'<table class="t"><tr><th>Tile</th><th>Default</th><th>Additional styles shown in Stage 3</th><th>Family answers</th></tr>{rows}</table>'

CSS = open(here + "/gallery.css").read(); JS = open(here + "/gallery.js").read()
summary = open(here + "/summary.html").read().replace("{{INVENTORY}}", inventory()).replace("{{COMPAT}}", compat()).replace("{{PARTE}}", esec())
nav = "".join(f'<a href="#{c["id"]}">{c["code"]} {E(c["name"])}</a>' for c in COMPS)
page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Countertop Visual Lab, Stage 3</title><style>{CSS}</style></head><body>
<header><h1>Countertop Visual Lab, Stage 3</h1><nav><a href="#summary">Summary</a><a href="#parte">Part E</a>{nav}<a href="#findings">Findings</a><a href="#decisions">My decisions</a><a href="explorer.html" target="_blank">Explorer</a></nav></header><main>
{summary}
{"".join(comp_section(c) for c in COMPS)}
{open(here + "/findings.html").read().replace("{{INVENTORY}}", inventory())}
<section id="decisions"><h2>My decisions</h2><p class="note">Saved as you click (in this page's shared store so Claude can read it, and in this browser). Copy if you prefer to paste it back.</p><div id="sumout" class="out"></div><p><button class="btn" id="cp">Copy decisions</button></p></section></main>
<script>const DATA={json.dumps([{"id": c["id"], "title": c["code"] + " " + c["name"]} for c in COMPS] + [{"id": "parte", "title": "Part E: same layout, different experiences"}, {"id": "families", "title": "Presentation families (Standard, Editorial, Instrument)"}, {"id": "boxes", "title": "Per-box appearance"}, {"id": "newtiles", "title": "New tiles: Date/Today and Daily briefing"}, {"id": "scope", "title": "Scope: core visual release vs roadmap"}])};{JS}</script></body></html>'''
open(out + "/index.html", "w").write(page)

# ---- self-contained explorer
def inline(path, kind):
    s = open(os.path.join(repo, path)).read()
    return s
ex = open(here + "/explorer.html").read()
def b64(p, mime): return f"data:{mime};base64," + base64.b64encode(open(os.path.join(repo, p), "rb").read()).decode()
css = open(here + "/kit/render.css").read() + open(repo + "/demo/visual-lab/wildcard/shared/base.css").read()
for f in re.findall(r"url\(/tools/fonts/([A-Za-z0-9-]+\.woff2)\)", css): css = css.replace(f"/tools/fonts/{f}", b64("tools/fonts/" + f, "font/woff2"))
scripts = re.findall(r'<script src="([^"]+)"></script>', ex)
js = ""
for s in scripts:
    t = open(repo + s).read().replace("/demo/fixtures/food/chicken.jpg", b64("demo/fixtures/food/chicken.jpg", "image/jpeg")); js += t.replace("</script>", "<\\/script>") + "\n"
ex = re.sub(r'<link rel="stylesheet"[^>]*>', "", ex); ex = re.sub(r'<script src="[^"]+"></script>', "", ex)
ex = ex.replace("</head>", "<style>" + css + "</style></head>").replace("<script>\nconst st", "<script>" + js + "</script><script>\nconst st", 1)
open(out + "/explorer.html", "w").write(ex)
print("built", out, os.path.getsize(out + "/index.html") // 1024, "KB index,", os.path.getsize(out + "/explorer.html") // 1024, "KB explorer")
