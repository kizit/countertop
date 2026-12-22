"""Saved recipes and the weekly meal plan, kept on this dashboard (work/recipes.json and work/mealplan.json)."""
import json
import re
import threading
import time
import uuid
from datetime import date, datetime, timedelta
from server.core import WORK

RECIPES_FILE = WORK / "recipes.json"
PLAN_FILE = WORK / "mealplan.json"
LOCK = threading.Lock()
MAX_RECIPES, MAX_LINES, PLAN_KEEP_DAYS = 300, 60, 60

FRACTIONS = {"¼": .25, "½": .5, "¾": .75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875, "⅕": .2, "⅖": .4, "⅗": .6, "⅘": .8, "⅙": 1 / 6, "⅚": 5 / 6}
UNITS = {"cup": "cup", "cups": "cup", "c": "cup", "tbsp": "tbsp", "tablespoon": "tbsp", "tablespoons": "tbsp", "tbs": "tbsp", "tsp": "tsp",
         "teaspoon": "tsp", "teaspoons": "tsp", "lb": "lb", "lbs": "lb", "pound": "lb", "pounds": "lb", "oz": "oz", "ounce": "oz", "ounces": "oz",
         "g": "g", "gram": "g", "grams": "g", "kg": "kg", "kilogram": "kg", "kilograms": "kg", "ml": "ml", "l": "l", "liter": "l", "litre": "l",
         "liters": "l", "litres": "l", "clove": "clove", "cloves": "clove", "can": "can", "cans": "can", "pinch": "pinch", "dash": "dash",
         "slice": "slice", "slices": "slice", "stick": "stick", "sticks": "stick", "bunch": "bunch", "dozen": "dozen", "pint": "pint",
         "pints": "pint", "quart": "quart", "quarts": "quart", "package": "package", "packages": "package", "jar": "jar", "head": "head"}
_NUM = r"(?:\d+\s+\d+/\d+|\d+/\d+|\d+(?:[.,]\d+)?)"
_QTY = re.compile(r"^\s*(?:(\d+)\s*)?([¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚])|^\s*(" + _NUM + r")(?:\s*(?:-|–|to)\s*" + _NUM + r")?")


def _num(t):
    t = t.replace(",", ".").strip()
    if " " in t:
        w, f = t.split(None, 1)
        return float(w) + _num(f)
    if "/" in t:
        a, b = t.split("/", 1)
        return float(a) / float(b) if float(b) else 0.0
    return float(t)


def parse_ingredient(text):
    """'2 lb bone-in chicken thighs, skin on' -> qty 2, unit lb, name, note. Anything it can't read stays as the name."""
    orig = " ".join(str(text or "").split())[:200]
    rest, qty, unit, note = orig, None, "", ""
    m = _QTY.match(rest)
    if m:
        qty = (float(m.group(1) or 0) + FRACTIONS[m.group(2)]) if m.group(2) else _num(m.group(3))
        rest = rest[m.end():].strip()
    if qty is not None:
        w = re.match(r"([A-Za-z]+)\.?\s*(.*)", rest)
        if w and w.group(1).lower() in UNITS:
            unit, rest = UNITS[w.group(1).lower()], w.group(2)
        rest = re.sub(r"^of\s+", "", rest)
    paren = re.search(r"\(([^)]*)\)", rest)
    if paren:
        note = paren.group(1).strip()
        rest = (rest[:paren.start()] + rest[paren.end():]).strip()
    if "," in rest:
        rest, extra = rest.split(",", 1)
        note = ", ".join(x for x in (note, extra.strip()) if x)
    name = rest.strip(" ,;") or orig
    return {"qty": round(qty, 3) if qty is not None else None, "unit": unit, "name": name[:100], "note": note[:100], "originalText": orig}


TIMER_FRACTIONS = {"¼": "1/4", "½": "1/2", "¾": "3/4", "⅓": "1/3", "⅔": "2/3"}


def _timer(text):
    """Minutes for the first time a step mentions: '35 to 40 minutes' is 35, '1½ hours' and '1 hour 30 minutes' are 90."""
    text = re.sub("[%s]" % "".join(FRACTIONS), lambda f: " " + TIMER_FRACTIONS.get(f.group(0), f.group(0)), text)
    m = re.search(r"(?<![\d./,])(" + _NUM + r")(?:\s*(?:-|–|to)\s*" + _NUM + r")?[\s-]*(minutes?|mins?|hours?|hrs?)\b", text, re.I)
    if not m:
        return None
    n = _num(m.group(1))
    if m.group(2).lower().startswith("h"):
        n *= 60
        more = re.match(r"\s*(?:and\s+|,\s*)?(\d+)\s*(?:minutes?|mins?)\b", text[m.end():], re.I)
        n += int(more.group(1)) if more else 0
    n = int(round(n))
    return n if 0 < n <= 600 else None


def _lines(v, n=MAX_LINES):
    out = []
    for x in v if isinstance(v, list) else str(v or "").splitlines():
        if isinstance(x, dict):
            x = x.get("originalText") or x.get("text") or ""
        elif isinstance(x, list):
            x = " ".join(str(p) for p in x if p)
        x = " ".join(str(x).split())
        if x:
            out.append(x)
    return out[:n]


def _int(v, hi):
    try:
        return max(0, min(hi, int(float(v))))
    except (TypeError, ValueError):
        return 0


def clean_recipe(b, old=None):
    old = old or {}
    title = " ".join(str(b.get("title") or "").split())[:120]
    if not title:
        raise ValueError("a recipe needs a title")
    steps = []
    for s in (b.get("steps") if isinstance(b.get("steps"), list) else str(b.get("steps") or "").splitlines()):
        t = s.get("text") if isinstance(s, dict) else s
        t = " ".join(str(t or "").split())[:600]
        if t:
            steps.append({"text": t, "timerMinutes": (s.get("timerMinutes") if isinstance(s, dict) and s.get("timerMinutes") else _timer(t))})
    return {"id": old.get("id") or "rec_" + uuid.uuid4().hex[:8], "title": title, "servings": _int(b.get("servings"), 200) or 4,
            "prepMinutes": _int(b.get("prepMinutes"), 2000), "cookMinutes": _int(b.get("cookMinutes"), 2000),
            "tags": [t[:24] for t in _lines(b.get("tags") if isinstance(b.get("tags"), list) else str(b.get("tags") or "").split(","))][:10],
            "favorite": bool(b["favorite"]) if "favorite" in b else bool(old.get("favorite")), "ingredients": [parse_ingredient(x) for x in _lines(b.get("ingredients"))],
            "steps": steps[:MAX_LINES], "source": " ".join(str(b.get("source", old.get("source")) or "").split())[:200], "link": (lambda k: k[:300] if k.startswith(("http://", "https://")) else "")(str(b.get("link", old.get("link")) or "")),
            "updated": int(time.time())}


def _load(f, default):
    try:
        d = json.loads(f.read_text())
        return d if isinstance(d, type(default)) else default
    except Exception:
        return default


def _save(f, d):
    f.parent.mkdir(parents=True, exist_ok=True)
    tmp = f.with_suffix(".tmp")
    tmp.write_text(json.dumps(d, ensure_ascii=False, indent=1))
    tmp.chmod(0o600)
    tmp.replace(f)


def recipes_view():
    with LOCK:
        return {"recipes": _load(RECIPES_FILE, {}).get("recipes") or []}


def recipes_apply(body):
    op = str(body.get("op") or "")
    with LOCK:
        d = _load(RECIPES_FILE, {})
        rs = d.setdefault("recipes", [])
        cur = next((r for r in rs if r.get("id") == body.get("id")), None)
        if op == "save":
            if cur is None and len(rs) >= MAX_RECIPES:
                raise ValueError("too many recipes saved")
            new = clean_recipe(body.get("recipe") if isinstance(body.get("recipe"), dict) else body, cur)
            if cur is None:
                rs.append(new)
            else:
                rs[rs.index(cur)] = new
        elif op == "favorite" and cur is not None:
            cur["favorite"] = bool(body.get("favorite"))
        elif op == "delete" and cur is not None:
            rs.remove(cur)
            plan = _load(PLAN_FILE, {})
            for k in [k for k, v in plan.items() if isinstance(v, dict) and v.get("recipeId") == cur["id"]]:
                del plan[k]                       # a deleted recipe leaves its days open
            _save(PLAN_FILE, plan)
        else:
            raise ValueError("expected op save, favorite or delete")
        _save(RECIPES_FILE, d)
    return recipes_view()


def _day(s):
    try:
        return datetime.strptime(str(s), "%Y-%m-%d").date().isoformat()
    except ValueError:
        raise ValueError("a day looks like 2026-12-24")


def plan_view():
    with LOCK:
        plan = _load(PLAN_FILE, {})
    lo = (date.today() - timedelta(days=PLAN_KEEP_DAYS)).isoformat()
    return {"plan": {k: v for k, v in plan.items() if k >= lo and isinstance(v, dict)}}


def plan_apply(body):
    op, day = str(body.get("op") or ""), _day(body.get("date"))
    with LOCK:
        plan = _load(PLAN_FILE, {})
        lo = (date.today() - timedelta(days=PLAN_KEEP_DAYS)).isoformat()
        plan = {k: v for k, v in plan.items() if k >= lo}
        if op == "set":
            rid = str(body.get("recipeId") or "")
            title = " ".join(str(body.get("title") or "").split())[:120]
            if rid:
                if not any(r.get("id") == rid for r in _load(RECIPES_FILE, {}).get("recipes") or []):
                    raise ValueError("no such recipe")
                plan[day] = {"recipeId": rid}
            elif title:
                plan[day] = {"title": title}
            else:
                raise ValueError("pick a recipe or write what's planned")
        elif op == "clear":
            plan.pop(day, None)
        else:
            raise ValueError("expected op set or clear")
        _save(PLAN_FILE, plan)
    return plan_view()
