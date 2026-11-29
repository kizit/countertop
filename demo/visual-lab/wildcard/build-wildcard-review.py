#!/usr/bin/env python3
"""Builds the Wildcard gallery page (one self-contained index.html).
   node demo/visual-lab/wildcard/export-meta.js > meta.json
   python3 demo/visual-lab/wildcard/build-wildcard-review.py meta.json <out-dir> <capture-dir>      (needs Pillow)"""
import base64, io, json, os, sys
from PIL import Image
meta = json.load(open(sys.argv[1])); out = os.path.abspath(sys.argv[2]); cap = os.path.abspath(sys.argv[3]); os.makedirs(out, exist_ok=True)
info = json.load(open(os.path.join(cap, "manifest.json")))
def uri(path, maxw):
    im = Image.open(path).convert("RGB")
    if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "WEBP", quality=72, method=4); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
for c in meta:
    keep = []
    for s in c["shots"]:
        p = os.path.join(cap, c["id"], s["id"] + ".png")
        if os.path.exists(p):
            s["img"] = uri(p, 1000 if not s["portrait"] else 520 if not s["close"] else 760); keep.append(s)
    c["shots"] = keep
here = os.path.dirname(os.path.abspath(__file__))
page = open(os.path.join(here, "wildcard-template.html"), encoding="utf8").read()
page = page.replace("/*DATA*/null", json.dumps(meta).replace("<", "\\u003c")).replace("/*INFO*/null", json.dumps({k: info.get(k) for k in ("baselineShort", "baselineVersion", "fixedTime", "timeZone")}))
open(os.path.join(out, "index.html"), "w", encoding="utf8").write(page); print("wrote", out, len(page) // 1024, "KB")
