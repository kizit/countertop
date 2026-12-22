"""The household calendar: events made on the phone, repeats, and single days changed or skipped.

Run with: python3 tests/test_householdcal.py
"""

import importlib.util
import os
from datetime import date, timedelta
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parent.parent
TMP = TemporaryDirectory()
os.environ["COUNTERTOP_DATA"] = TMP.name
spec = importlib.util.spec_from_file_location("countertop", ROOT / "tools" / "countertop.py")
ct = importlib.util.module_from_spec(spec)
sys.argv = ["countertop.py"]
spec.loader.exec_module(ct)

TODAY = date.today()
D = lambda n: (TODAY + timedelta(days=n)).isoformat()


def mine():
    return sorted(ct.household_events(), key=lambda e: e["start"])


class HouseholdCalendarTest(unittest.TestCase):
    def setUp(self):
        ct.CAL_FILE.unlink(missing_ok=True)

    def add(self, **kw):
        ev = dict({"title": "Dentist", "start": D(2) + "T09:30", "end": D(2) + "T10:15", "location": "Main St"}, **kw)
        return ct.calendar_apply({"op": "add", "event": ev})["events"][-1]

    def test_one_event_shows_with_its_details(self):
        ev = self.add()
        (e,) = mine()
        self.assertEqual((e["summary"], e["start"], e["end"], e["location"], e["eid"], e["occ"], e["cal"], e["allDay"]),
                         ("Dentist", D(2) + "T09:30:00", D(2) + "T10:15:00", "Main St", ev["id"], D(2), "household", False))

    def test_all_day_and_commas_survive(self):
        self.add(title="Mia, Sam; trip", start=D(3), end=None, allDay=True)
        (e,) = mine()
        self.assertEqual((e["summary"], e["start"], e["allDay"]), ("Mia, Sam; trip", D(3), True))

    def test_the_revision_changes_with_every_edit(self):
        self.assertEqual(ct.calendar_rev(), {"rev": 0})
        self.add()
        self.assertGreater(ct.calendar_rev()["rev"], 0)

    def test_an_all_day_event_shows_on_each_of_its_days(self):
        ev = self.add(title="Trip", start=D(3), end=D(5), allDay=True, location="Lake, cabin 4")
        got = mine()
        self.assertEqual([e["start"] for e in got], [D(3), D(4), D(5)])
        self.assertEqual({(e["eid"], e["occ"], e["first"], e["last"], e["location"]) for e in got}, {(ev["id"], D(3), D(3), D(5), "Lake, cabin 4")})

    def test_a_weekly_repeat_gives_one_per_week_until_the_last_day(self):
        self.add(title="Bins", start=D(1) + "T18:00", end=None, repeat={"freq": "weekly", "byDay": [(TODAY + timedelta(days=1)).weekday()], "until": D(15)})
        days = [e["start"][:10] for e in mine()]
        self.assertEqual(days, [D(1), D(8), D(15)])

    def test_one_day_can_be_skipped_or_moved_and_the_rest_stay(self):
        ev = self.add(title="Piano", start=D(1) + "T16:00", end=D(1) + "T17:00", repeat={"freq": "daily", "until": D(4)})
        ct.calendar_apply({"op": "delete", "id": ev["id"], "scope": "this", "occ": D(2)})
        ct.calendar_apply({"op": "update", "id": ev["id"], "scope": "this", "occ": D(3),
                           "event": {"title": "Piano (late)", "start": D(3) + "T19:00", "end": D(3) + "T20:00"}})
        got = [(e["summary"], e["start"][:16], e["occ"]) for e in mine()]
        self.assertEqual(got, [("Piano", D(1) + "T16:00", D(1)), ("Piano (late)", D(3) + "T19:00", D(3)), ("Piano", D(4) + "T16:00", D(4))])

    def test_changing_the_series_keeps_other_fields_and_ending_it_removes_it(self):
        ev = self.add(repeat={"freq": "daily", "until": D(4)})
        ct.calendar_apply({"op": "update", "id": ev["id"], "scope": "series", "event": {"title": "Dentist 2", "start": D(2) + "T09:30", "repeat": {"freq": "daily", "until": D(3)}}})
        self.assertEqual([e["summary"] for e in mine()], ["Dentist 2", "Dentist 2"])
        ct.calendar_apply({"op": "delete", "id": ev["id"], "scope": "series"})
        self.assertEqual(mine(), [])

    def test_this_day_on_a_one_off_event_means_the_event(self):
        ev = self.add()
        ct.calendar_apply({"op": "delete", "id": ev["id"], "scope": "this", "occ": D(2)})
        self.assertEqual(ct.calendar_view()["events"], [])

    def test_bad_requests_are_refused(self):
        for bad in ({"title": " ", "start": D(1) + "T09:00"}, {"title": "x", "start": "soon"}, {"title": "x", "start": D(1) + "T09:00", "end": D(1) + "T08:00"},
                    {"title": "x", "start": D(1) + "T09:00", "repeat": {"freq": "daily", "until": "later"}}):
            with self.assertRaises(ValueError):
                ct.calendar_apply({"op": "add", "event": bad})
        with self.assertRaises(ValueError):
            ct.calendar_apply({"op": "delete", "id": "ev_nope"})
        with self.assertRaises(ValueError):
            ct.calendar_apply({"op": "nuke"})

    def test_a_damaged_event_does_not_break_the_rest(self):
        self.add()
        d = ct._load()
        d["events"].append({"id": "ev_bad", "title": "Broken", "start": "garbage", "allDay": False})
        ct._save(d)
        self.assertEqual([e["summary"] for e in mine()], ["Dentist"])

    def test_events_endpoint_merges_with_no_links_set_up(self):
        self.add()
        with ct.patch_everywhere("sources_load", lambda *a, **k: {"calendars": []}):
            from http.server import ThreadingHTTPServer
            import json
            import threading
            from urllib.request import urlopen
            srv = ThreadingHTTPServer(("127.0.0.1", 0), ct.Handler)
            threading.Thread(target=srv.serve_forever, daemon=True).start()
            try:
                j = json.load(urlopen("http://127.0.0.1:%d/events?month=1" % srv.server_address[1]))
            finally:
                srv.shutdown()
        self.assertEqual([e["summary"] for e in j["events"]], ["Dentist"])
        self.assertNotIn("error", j)


if __name__ == "__main__":
    unittest.main(verbosity=2)
