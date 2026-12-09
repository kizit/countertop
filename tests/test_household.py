"""People (members) and retry-safe list edits for the phone companion.

Run with: python3 tests/test_household.py
"""

import importlib.util
import json
import os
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

SRC = {"lists": [{"id": "groc", "name": "Grocery", "kind": "This dashboard"},
                 {"id": "chores", "name": "Chores", "kind": "This dashboard", "daily": True}],
       "members": [{"id": "m1", "name": "sam", "color": "#e67"}, {"id": "m2", "name": "Alex", "color": ""}, {"id": "m3", "name": " "}]}


class HouseholdTest(unittest.TestCase):
    def setUp(self):
        ct.LISTS_FILE.unlink(missing_ok=True)
        ct.NOTES.parent.mkdir(parents=True, exist_ok=True)
        ct.NOTES.write_text(json.dumps({"items": [], "note": "", "updated": 0}))
        ct._OPS.clear()
        p = ct.patch_everywhere("sources_load", lambda *a, **k: SRC)
        p.start()
        self.addCleanup(p.stop)

    def add(self, list_id, text, **kw):
        out = ct.list_apply(list_id, dict({"op": "add", "text": text}, **kw))
        return next(i for i in out["items"] if i["text"] == text)

    def test_members_public_has_names_and_badges_only(self):
        self.assertEqual(ct.members_public(), [{"id": "m1", "name": "sam", "color": "#e67", "initial": "S"},
                                                {"id": "m2", "name": "Alex", "color": "", "initial": "A"}])

    def test_set_done_is_idempotent_and_records_who(self):
        i = self.add("groc", "Milk")
        for _ in range(2):
            out = ct.list_apply("groc", {"op": "set_done", "id": i["id"], "done": True, "actor": "m1"})
        self.assertEqual((out["items"][0]["done"], out["items"][0]["doneBy"]), (True, "m1"))
        out = ct.list_apply("groc", {"op": "set_done", "id": i["id"], "done": False})
        self.assertFalse(out["items"][0]["done"])
        self.assertNotIn("doneBy", out["items"][0])

    def test_actor_must_be_a_member(self):
        i = self.add("groc", "Milk")
        out = ct.list_apply("groc", {"op": "set_done", "id": i["id"], "done": True, "actor": "ghost"})
        self.assertNotIn("doneBy", out["items"][0])
        out = ct.list_apply("groc", {"op": "set_assignee", "id": i["id"], "assignee": "ghost"})
        self.assertNotIn("assignee", out["items"][0])
        out = ct.list_apply("groc", {"op": "set_assignee", "id": i["id"], "assignee": "m2"})
        self.assertEqual(out["items"][0]["assignee"], "m2")
        out = ct.list_apply("groc", {"op": "set_assignee", "id": i["id"], "assignee": ""})
        self.assertNotIn("assignee", out["items"][0])

    def test_the_same_opId_is_applied_once(self):
        for _ in range(3):
            out = ct.list_apply("groc", {"op": "add", "text": "Milk", "opId": "o1"})
        self.assertEqual(len(out["items"]), 1)
        i = out["items"][0]
        t = {"op": "toggle", "id": i["id"], "opId": "o2"}
        ct.list_apply("groc", t)
        out = ct.list_apply("groc", t)
        self.assertTrue(out["items"][0]["done"])          # the retry did not flip it back
        # the same opId on another list is a different edit
        ct.list_apply("chores", {"op": "add", "text": "Bins", "opId": "o1"})
        self.assertEqual(len(ct.list_view("chores")["items"]), 1)

    def test_a_client_item_id_makes_an_add_safe_to_repeat(self):
        for _ in range(2):
            out = ct.list_apply("groc", {"op": "add", "text": "Eggs", "clientItemId": "c-1"})
        self.assertEqual([i["id"] for i in out["items"]], ["c-1"])
        ct.list_apply("groc", {"op": "set_done", "id": "c-1", "done": True})
        out = ct.list_apply("groc", {"op": "add", "text": "Eggs again", "clientItemId": "c-1"})
        self.assertEqual(len(out["items"]), 1)             # same id: not added twice

    def test_edit_sets_details_and_validates_them(self):
        i = self.add("groc", "Lemons", qty="4", unit="lb")
        self.assertEqual((i["qty"], i["unit"]), ("4", "lb"))
        out = ct.list_apply("groc", {"op": "edit", "id": i["id"], "text": "Limes", "qty": "", "dueDays": [5, 1, 9, "x", True, 1]})
        it = out["items"][0]
        self.assertEqual((it["text"], it["dueDays"]), ("Limes", [1, 5]))
        self.assertNotIn("qty", it)
        out = ct.list_apply("groc", {"op": "edit", "id": i["id"], "text": "  ", "dueDays": []})
        self.assertEqual(out["items"][0]["text"], "Limes")
        self.assertNotIn("dueDays", out["items"][0])

    def test_unknown_item_and_old_ops_still_behave(self):
        out = ct.list_apply("groc", {"op": "set_done", "id": "nope", "done": True})
        self.assertEqual(out["items"], [])
        i = self.add("groc", "Milk")
        out = ct.list_apply("groc", {"op": "toggle", "id": i["id"]})
        self.assertTrue(out["items"][0]["done"])
        out = ct.list_apply("groc", {"op": "remove", "id": i["id"]})
        self.assertEqual(out["items"], [])

    def test_the_daily_reset_forgets_who_did_it(self):
        i = self.add("chores", "Bins")
        ct.list_apply("chores", {"op": "set_done", "id": i["id"], "done": True, "actor": "m2"})
        rec = ct._lists_load()["chores"]
        rec["date"] = "2000-01-01"
        ct._lists_save(dict(ct._lists_load(), chores=rec))
        it = ct.list_view("chores")["items"][0]
        self.assertFalse(it["done"])
        self.assertNotIn("doneBy", it)

    def test_the_opId_memory_is_capped(self):
        for n in range(ct.OP_CAP + 20):
            ct.op_seen("groc", "x%d" % n)
        self.assertEqual(len(ct._OPS["groc"]), ct.OP_CAP)

    def test_diagnostics_hide_names(self):
        import io
        import zipfile
        out = ct.diagnostics_zip()
        data = out[0] if isinstance(out, tuple) else out
        text = zipfile.ZipFile(io.BytesIO(data)).read("sources.json").decode()
        self.assertIn("Person 1", text)
        self.assertNotIn("Alex", text)


if __name__ == "__main__":
    unittest.main(verbosity=2)
