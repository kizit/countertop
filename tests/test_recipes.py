"""Saved recipes and the weekly meal plan for the phone companion.

Run with: python3 tests/test_recipes.py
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
P = ct.parse_ingredient


class IngredientTest(unittest.TestCase):
    def test_amounts_units_names_and_notes(self):
        self.assertEqual(P("2 lb bone-in chicken thighs, skin on"), {"qty": 2, "unit": "lb", "name": "bone-in chicken thighs", "note": "skin on", "originalText": "2 lb bone-in chicken thighs, skin on"})
        self.assertEqual((P("1 1/2 cups flour")["qty"], P("1 1/2 cups flour")["unit"]), (1.5, "cup"))
        self.assertEqual(P("½ tsp salt")["qty"], 0.5)
        self.assertEqual(P("1½ cups milk")["qty"], 1.5)
        self.assertEqual((P("2-3 cloves garlic")["qty"], P("2-3 cloves garlic")["unit"]), (2, "clove"))
        self.assertEqual(P("3 eggs")["unit"], "")
        self.assertEqual(P("1 can (14 oz) tomatoes")["note"], "14 oz")
        self.assertEqual(P("1 can (14 oz) tomatoes")["name"], "tomatoes")

    def test_times_in_a_step(self):
        for text, want in [("Roast for 35 to 40 minutes", 35), ("Simmer 1 hour 30 minutes", 90), ("Bake 1 1/2 hours", 90), ("Rest 1.5 hours", 90),
                           ("Cook 1½ hours", 90), ("Wait ½ hour", 30), ("A 30-minute rest", 30), ("Heat to 425. Cook 5 minutes", 5), ("Add 2 eggs", None)]:
            self.assertEqual(ct._timer(text), want, text)

    def test_what_it_cannot_read_stays_as_the_name(self):
        r = P("Salt and pepper")
        self.assertEqual((r["qty"], r["unit"], r["name"]), (None, "", "Salt and pepper"))
        self.assertEqual(P("")["name"], "")


class RecipeStoreTest(unittest.TestCase):
    def setUp(self):
        ct.RECIPES_FILE.unlink(missing_ok=True)
        ct.PLAN_FILE.unlink(missing_ok=True)

    def save(self, **kw):
        return ct.recipes_apply({"op": "save", "recipe": dict({"title": "Roast chicken", "servings": 4, "ingredients": ["2 lb chicken", "1 lemon"],
                                                           "steps": ["Heat the oven.", "Roast for 35 minutes until golden."]}, **kw)})["recipes"]

    def test_save_parses_and_finds_timers(self):
        r = self.save()[0]
        self.assertTrue(r["id"].startswith("rec_"))
        self.assertEqual([i["name"] for i in r["ingredients"]], ["chicken", "lemon"])
        self.assertEqual([s["timerMinutes"] for s in r["steps"]], [None, 35])

    def test_update_keeps_the_id_and_a_title_is_needed(self):
        r = self.save()[0]
        out = ct.recipes_apply({"op": "save", "id": r["id"], "recipe": {"title": "Better chicken", "ingredients": "1 lemon\n2 lb chicken"}})["recipes"]
        self.assertEqual((len(out), out[0]["id"], out[0]["title"]), (1, r["id"], "Better chicken"))
        with self.assertRaises(ValueError):
            ct.recipes_apply({"op": "save", "recipe": {"title": " "}})

    def test_editing_keeps_favorite_source_and_link(self):
        r = ct.recipes_apply({"op": "save", "recipe": {"title": "Soup", "ingredients": "1 onion", "source": "Ideas", "link": "https://example.com/soup", "favorite": True}})["recipes"][0]
        e = ct.recipes_apply({"op": "save", "recipe": {"id": r["id"], "title": "Better soup", "ingredients": "1 onion"}})["recipes"][0]
        self.assertEqual((e["favorite"], e["source"], e["link"]), (True, "Ideas", "https://example.com/soup"))

    def test_limits(self):
        r = self.save(title="x" * 500, ingredients=["1 cup a"] * 200, steps=["s"] * 200, link="javascript:alert(1)", servings=99999)
        r = r[0]
        self.assertEqual((len(r["title"]), len(r["ingredients"]), len(r["steps"]), r["link"], r["servings"]), (120, 60, 60, "", 200))

    def test_favorite_and_delete_which_frees_planned_days(self):
        r = self.save()[0]
        self.assertTrue(ct.recipes_apply({"op": "favorite", "id": r["id"], "favorite": True})["recipes"][0]["favorite"])
        today = date.today().isoformat()
        ct.plan_apply({"op": "set", "date": today, "recipeId": r["id"]})
        self.assertEqual(ct.plan_view()["plan"][today], {"recipeId": r["id"]})
        ct.recipes_apply({"op": "delete", "id": r["id"]})
        self.assertEqual((ct.recipes_view()["recipes"], ct.plan_view()["plan"]), ([], {}))

    def test_plan_days_titles_and_checks(self):
        today = date.today().isoformat()
        ct.plan_apply({"op": "set", "date": today, "title": "Pizza night"})
        self.assertEqual(ct.plan_view()["plan"][today], {"title": "Pizza night"})
        for bad in ({"op": "set", "date": "tomorrow", "title": "x"}, {"op": "set", "date": today}, {"op": "set", "date": today, "recipeId": "nope"}, {"op": "nuke", "date": today}):
            with self.assertRaises(ValueError):
                ct.plan_apply(bad)
        ct.plan_apply({"op": "clear", "date": today})
        self.assertEqual(ct.plan_view()["plan"], {})

    def test_old_days_are_dropped(self):
        old = (date.today() - timedelta(days=200)).isoformat()
        ct.PLAN_FILE.write_text('{"%s": {"title": "Old"}}' % old)
        self.assertEqual(ct.plan_view()["plan"], {})


if __name__ == "__main__":
    unittest.main(verbosity=2)
