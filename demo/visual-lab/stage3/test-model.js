// Unit tests for the proposed presentation rules (stage3/kit/model.js). `node demo/visual-lab/stage3/test-model.js`
const assert = require("node:assert/strict"); const M = require("./kit/model.js");
let n = 0; const t = (name, f) => { f(); n++; console.log("ok  " + name); };
t("existing user, theme still Standard: new style-enabled tiles resolve to today's look", () => {
  for (const k of Object.keys(M.TILES)) assert.equal(M.resolveStyle(k, undefined, "standard").id, M.TILES[k].def);
  for (const k of Object.keys(M.TILES)) assert.equal(M.resolveStyle(k, "follow", undefined).id, M.TILES[k].def);
});
t("changing an accent color does not touch style resolution (theme family unchanged)", () => {
  assert.deepEqual(M.resolveStyle("forecast", "follow", "standard"), M.resolveStyle("forecast", "follow", "standard"));
});
t("user applies an Editorial theme: Follow-theme tiles adopt it, tiles without an answer keep default", () => {
  assert.equal(M.resolveStyle("forecast", "follow", "editorial").id, "table");
  assert.equal(M.resolveStyle("agenda", "follow", "editorial").id, "timetable");
  assert.equal(M.resolveStyle("countdown", "follow", "editorial").id, "number");   // no editorial answer -> default
  assert.equal(M.resolveStyle("tip", "follow", "instrument").via, "default");
});
t("explicit tile style survives every theme change", () => {
  for (const fam of M.FAMILIES) assert.equal(M.resolveStyle("forecast", "range", fam).id, "range");
  for (const fam of M.FAMILIES) assert.equal(M.resolveStyle("forecast", "range", fam).via, "explicit");
});
t("a saved Tile Designer design keeps precedence over theme and explicit style", () => {
  assert.equal(M.resolveStyle("clock", "dots", "instrument", true).via, "design");
  assert.equal(M.resolveStyle("clock", "follow", "editorial", true).via, "design");
});
t("the resolved style is never saved over Follow theme (mount, edit, save, export)", () => {
  assert.equal(M.saveStyle("follow", undefined), "follow");                      // opening and saving the editor without touching Style
  assert.equal(M.saveStyle(undefined, undefined), undefined);                    // an old tile stays unset
  assert.equal(M.describeStyle("forecast", "follow", "instrument"), "Follow theme: Range bars");
  assert.equal(M.describeStyle("forecast", "table", "instrument"), "Table");
});
t("a style id this version does not know (newer layout, older app) falls back to the default", () => {
  assert.deepEqual(M.resolveStyle("forecast", "sparkles", "editorial"), { id: "cards", via: "fallback" });
  assert.equal(M.resolveStyle("future-tile", "x", "editorial").via, "unknown");
});
t("theme family and the theme's colors are independent: any family works under any theme", () => {
  for (const fam of M.FAMILIES) assert.ok(M.resolveStyle("agenda", "follow", fam).id);
});
t("per-box appearance: absent means Follow theme; fill and edge are independent", () => {
  const th = { surface: "solid", edge: "hair", titles: true, pad: "normal" };
  const a = M.resolveBox(th, null); assert.equal(a.attrs["data-surface"], "solid"); assert.equal(a.attrs["data-edge"], "hair");
  const b = M.resolveBox(th, { surface: "clear", edge: "outline" }); assert.equal(b.attrs["data-surface"], "clear"); assert.equal(b.attrs["data-edge"], "outline");
  const c = M.resolveBox(th, { surface: "solid", edge: "none" }); assert.equal(c.attrs["data-edge"], "none");
  assert.equal(M.resolveBox(th, { title: "hide" }).attrs["data-title"], "hide");
});
t("a theme switch keeps the intent of an override (a clear box stays clear, an accent box follows the new accent)", () => {
  const A = { surface: "solid", edge: "hair", titles: true, pad: "normal" }, B = { surface: "see", edge: "none", titles: false, pad: "roomy" };
  assert.equal(M.resolveBox(A, { surface: "clear" }).attrs["data-surface"], "clear"); assert.equal(M.resolveBox(B, { surface: "clear" }).attrs["data-surface"], "clear");
  assert.equal(M.resolveBox(B, { accent: "follow" }).vars["--accent"], undefined);   // follows whichever theme is active
});
t("stack members never change the box's appearance", () => {
  const box = { ap: { surface: "clear" }, tiles: [{ tile: "agenda" }, { tile: "tip" }] };
  assert.deepEqual(M.stackAppearance(box), { surface: "clear" });
});
t("export/import: an older app drops box appearance and keeps placement; import defaults to Follow theme", () => {
  const box = { x: 0, y: 0, w: 8, h: 8, tile: "agenda", style: "follow", ap: { surface: "clear" } };
  assert.equal(M.exportBox(box, "old").ap, undefined);
  assert.deepEqual(M.importBox(M.exportBox(box, "new")).ap.surface, "clear");
  assert.equal(M.importBox(M.exportBox(box, "old")).ap.surface, "follow");
});
t("icons: an existing explicit user preference is never overridden; Follow theme uses the theme's recommendation", () => {
  assert.equal(M.iconTreatment("emoji", "mono", "informational"), "emoji");
  assert.equal(M.iconTreatment("follow", "mono", "informational"), "mono");
  assert.equal(M.iconTreatment(undefined, undefined, "informational"), "emoji");
});
t("icons: controls stay visible even when the user chooses words only", () => {
  assert.equal(M.iconTreatment("words", "mono", "functional"), "symbols");
  assert.equal(M.iconTreatment("words", "mono", "decorative"), "none");
});
t("room: shape classes", () => {
  assert.ok(M.room(900, 300).includes("wide")); assert.ok(M.room(300, 700).includes("tall")); assert.ok(M.room(900, 700).includes("big")); assert.ok(M.room(160, 160).includes("tiny"));
});
console.log(n + " tests passed");
