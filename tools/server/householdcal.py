"""The household calendar: events made on the phone and kept on this dashboard (work/calendar.json).

They sit beside calendars read from links and are shown the same way. Repeating events are expanded by the same code
that reads iCal feeds, so repeats, skipped days and moved days behave the same everywhere.
"""
import json
import re
import threading
import time
import uuid
from datetime import datetime, timedelta
from server.core import WORK
from server.feeds.calendar import parse_ics

CAL_FILE = WORK / "calendar.json"
LOCK = threading.Lock()
MAX_EVENTS, MAX_EXCEPTIONS = 1000, 400
FREQS = {"daily": "DAILY", "weekly": "WEEKLY", "monthly": "MONTHLY", "yearly": "YEARLY"}
DAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"]
CAL_ID = "household"


def _d(s):
    return datetime.strptime(str(s), "%Y-%m-%d").date()


def _dt(s):
    s = str(s)
    return datetime.strptime(s, "%Y-%m-%dT%H:%M") if "T" in s else datetime.strptime(s, "%Y-%m-%d")


def _txt(v, n):
    return " ".join(str(v or "").split())[:n]


def _times(b, old=None):
    """start, end and allDay from a request, checked: an end before the start is refused."""
    all_day = bool(b.get("allDay"))
    try:
        start = _d(str(b.get("start"))[:10]) if all_day else _dt(str(b.get("start"))[:16])
        end = b.get("end")
        end = (_d(str(end)[:10]) if all_day else _dt(str(end)[:16])) if end else None
    except ValueError:
        raise ValueError("the date or time doesn't look right")
    if end is not None and end < start:
        raise ValueError("The end can't be before the start.")
    if all_day:
        return start.isoformat(), (end.isoformat() if end and end != start else None), True
    return start.strftime("%Y-%m-%dT%H:%M"), (end.strftime("%Y-%m-%dT%H:%M") if end else None), False


def _repeat(r):
    if not isinstance(r, dict) or r.get("freq") not in FREQS:
        return None
    out = {"freq": r["freq"], "interval": max(1, min(12, int(r.get("interval") or 1)) if str(r.get("interval") or "1").isdigit() else 1)}
    if r["freq"] == "weekly":
        out["byDay"] = sorted({int(x) for x in (r.get("byDay") or []) if isinstance(x, int) and not isinstance(x, bool) and 0 <= x <= 6})
    if r.get("until"):
        try:
            out["until"] = _d(str(r["until"])[:10]).isoformat()
        except ValueError:
            raise ValueError("the last day of the repeat doesn't look right")
    return out


def clean_event(b, old=None):
    old = old or {}
    title = _txt(b.get("title"), 120)
    if not title:
        raise ValueError("an event needs a title")
    start, end, all_day = _times(b)
    return {"id": old.get("id") or "ev_" + uuid.uuid4().hex[:8], "title": title, "start": start, "end": end, "allDay": all_day,
            "location": _txt(b.get("location"), 120), "repeat": _repeat(b.get("repeat")), "exceptions": old.get("exceptions") or {},
            "updated": int(time.time())}


def _load():
    try:
        d = json.loads(CAL_FILE.read_text())
        return d if isinstance(d, dict) else {}
    except Exception:
        return {}


def _save(d):
    CAL_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = CAL_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(d, ensure_ascii=False, indent=1))
    tmp.chmod(0o600)
    tmp.replace(CAL_FILE)


def calendar_view():
    with LOCK:
        return {"events": _load().get("events") or []}


def calendar_rev():
    """Changes whenever an event is added, changed or deleted, so the screen can look often without loading every calendar."""
    try:
        return {"rev": CAL_FILE.stat().st_mtime_ns // 1000000}
    except OSError:
        return {"rev": 0}


# ---------- turning events into what the dashboard shows ----------
def _esc(t):
    return str(t).replace("\\", "\\\\").replace(",", "\\,").replace(";", "\\;")


def _ics_time(start, all_day, key="DTSTART"):
    t = _dt(start)
    return "%s;VALUE=DATE:%s" % (key, t.strftime("%Y%m%d")) if all_day else "%s:%s" % (key, t.strftime("%Y%m%dT%H%M%S"))


def _vevent(title, location, start, end, all_day, extra=()):
    lines = ["BEGIN:VEVENT", "UID:x", "SUMMARY:" + _esc(title), _ics_time(start, all_day)]
    if end:
        lines.append(_ics_time(end, all_day, "DTEND"))
    if location:
        lines.append("LOCATION:" + _esc(location))
    return "\n".join(["BEGIN:VCALENDAR"] + lines + list(extra) + ["END:VEVENT", "END:VCALENDAR"])


def _rrule(r, all_day):
    parts = ["FREQ=" + FREQS[r["freq"]], "INTERVAL=%d" % r.get("interval", 1)]
    if r["freq"] == "weekly" and r.get("byDay"):
        parts.append("BYDAY=" + ",".join(DAYS[i] for i in r["byDay"]))
    if r.get("until"):
        parts.append("UNTIL=" + r["until"].replace("-", "") + ("" if all_day else "T235959"))
    return "RRULE:" + ";".join(parts)


def _days_after(start, end):
    return max(0, min(60, (_d(str(end)[:10]) - _d(str(start)[:10])).days)) if end else 0


def _each_day(e, days):
    """An all-day event over several days shows on each of them; `first` and `last` tell the phone the whole of it."""
    if not days:
        return [e]
    first = _d(e["start"][:10])
    span = {"first": first.isoformat(), "last": (first + timedelta(days=days)).isoformat()}
    return [dict(e, start=(first + timedelta(days=i)).isoformat(), **span, **({"cont": True} if i else {})) for i in range(days + 1)]


def household_events(horizon_days=45, past_days=35):
    """Every event in the shape /events uses, each with `eid` and `occ` (the day it repeats from) so a phone can edit it."""
    out = []
    for ev in _load().get("events") or []:
        try:
            all_day, ex = bool(ev["allDay"]), ev.get("exceptions") or {}
            days = _days_after(ev["start"], ev.get("end")) if all_day else 0
            extra = []
            if ev.get("repeat"):
                extra.append(_rrule(ev["repeat"], all_day))
                for day in ex:
                    base = _dt(ev["start"])
                    when = _d(day) if all_day else datetime.combine(_d(day), base.time())
                    extra.append("EXDATE;VALUE=DATE:" + when.strftime("%Y%m%d") if all_day else "EXDATE:" + when.strftime("%Y%m%dT%H%M%S"))
            for e in parse_ics(_vevent(ev["title"], ev.get("location"), ev["start"], ev.get("end"), all_day, extra), horizon_days, past_days, each_day=False):
                out.extend(_each_day(dict(e, eid=ev["id"], occ=e["start"][:10], repeats=bool(ev.get("repeat")), cal=CAL_ID), days))
            for day, o in ex.items():                          # a day that was moved or changed on its own
                if o.get("deleted"):
                    continue
                s, en, ad = o["start"], o.get("end"), bool(o.get("allDay", all_day))
                for e in parse_ics(_vevent(o.get("title") or ev["title"], o.get("location", ev.get("location")), s, en, ad), horizon_days, past_days, each_day=False):
                    out.extend(_each_day(dict(e, eid=ev["id"], occ=day, repeats=True, cal=CAL_ID), _days_after(s, en) if ad else 0))
        except (KeyError, ValueError):
            continue                                           # a damaged event is skipped, never breaks the page
    return out


# ---------- edits ----------
def calendar_apply(body):
    op, scope = str(body.get("op") or ""), str(body.get("scope") or "series")
    with LOCK:
        d = _load()
        evs = d.setdefault("events", [])
        cur = next((e for e in evs if e.get("id") == body.get("id")), None)
        if op == "add":
            if len(evs) >= MAX_EVENTS:
                raise ValueError("too many events")
            evs.append(clean_event(body.get("event") or {}))
        elif cur is None:
            raise ValueError("that event is no longer here")
        elif op == "update" and scope == "this" and cur.get("repeat"):
            occ = _d(str(body.get("occ"))[:10]).isoformat()
            if len(cur["exceptions"]) >= MAX_EXCEPTIONS and occ not in cur["exceptions"]:
                raise ValueError("too many changes to one repeating event")
            n = clean_event(body.get("event") or {}, cur)
            cur["exceptions"][occ] = {"title": n["title"], "start": n["start"], "end": n["end"], "allDay": n["allDay"], "location": n["location"]}
        elif op == "update":
            n = clean_event(body.get("event") or {}, cur)
            if n["repeat"] and cur.get("repeat") and (n["start"][:10] != cur["start"][:10] or n["allDay"] != cur["allDay"]):
                n["exceptions"] = {}                          # the series moved, so changes to single days no longer line up
            evs[evs.index(cur)] = n
        elif op == "delete" and scope == "this" and cur.get("repeat"):
            occ = _d(str(body.get("occ"))[:10]).isoformat()
            if len(cur["exceptions"]) >= MAX_EXCEPTIONS and occ not in cur["exceptions"]:
                raise ValueError("too many changes to one repeating event")
            cur["exceptions"][occ] = {"deleted": True}
        elif op == "delete":
            evs.remove(cur)
        else:
            raise ValueError("expected op add, update or delete")
        _save(d)
    return calendar_view()
