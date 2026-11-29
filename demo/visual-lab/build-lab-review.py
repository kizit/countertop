#!/usr/bin/env python3
"""Builds the stage 2 review page: one folder (index.html + assets/*.webp) from the experiment captures.
   node demo/visual-lab/export-meta.js > meta.json
   python3 demo/visual-lab/build-lab-review.py meta.json <out-dir> <capture-dir> [<capture-dir> ...]
Needs Pillow. Each capture dir is the output of capture-experiments.js (manifest.json + one folder per experiment)."""
import html, json, os, sys
from PIL import Image

meta = json.load(open(sys.argv[1])); out = os.path.abspath(sys.argv[2]); caps = [os.path.abspath(p) for p in sys.argv[3:]]
A = os.path.join(out, "assets"); os.makedirs(A, exist_ok=True)
shots = {}; mets = {}; info = {}
for c in caps:
    m = json.load(open(os.path.join(c, "manifest.json")))
    info = {k: m[k] for k in ("baselineCommit", "baselineShort", "baselineVersion", "baselineDate", "fixedTime", "timeZone") if k in m} or info
    for eid, rec in m["experiments"].items():
        for s in rec["shots"]:
            shots[(eid, s["scene"], s["theme"], s["variant"])] = os.path.join(c, s["file"])
            if s.get("metrics"): mets[(eid, s["scene"], s["theme"], s["variant"])] = s["metrics"]

def webp(src, name, maxw):
    dst = os.path.join(A, name + ".webp")
    if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
        im = Image.open(src).convert("RGB")
        if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
        im.save(dst, "WEBP", quality=66, method=4)
    return "assets/" + name + ".webp"

data = []
for e in meta:
    sc = []
    for s in e["scenes"]:
        wide = s["viewport"][0] >= s["viewport"][1]
        themes = {}; mt = {}
        for t in s["themes"]:
            row = {}
            for v in e["variants"]:
                p = shots.get((e["id"], s["id"], t, v["id"]))
                m = mets.get((e["id"], s["id"], t, v["id"]))
                if m: mt.setdefault(t, {})[v["id"]] = m
                if p and os.path.exists(p): row[v["id"]] = webp(p, "%s-%s-%s-%s" % (e["id"], s["id"], t, v["id"]), 900 if wide else 520)
            if row: themes[t] = row
        if themes: sc.append(dict(id=s["id"], name=s["name"], group=s["group"], portrait=not wide, themes=themes, metrics=mt))
    data.append(dict(e, scenes=sc))
n = sum(len(t) for e in data for s in e["scenes"] for t in s["themes"].values())
print("pictures:", n)
PAGE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "review-template.html"), encoding="utf8").read()
PAGE = PAGE.replace("/*DATA*/null", json.dumps(data).replace("<", "\\u003c")).replace("/*INFO*/null", json.dumps(info))
if os.environ.get("LAB_INLINE"):      # one self-contained file: pictures as data: URIs (for publishing as a single page)
    import base64, re
    PAGE = re.sub(r"assets/[\w.-]+\.webp", lambda m: "data:image/webp;base64," + base64.b64encode(open(os.path.join(out, m.group(0)), "rb").read()).decode(), PAGE)
open(os.path.join(out, "index.html"), "w", encoding="utf8").write(PAGE)
print("wrote", out)
