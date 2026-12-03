// Time windows for tiles in a box (tools/shared/timewin.js, tools/dash/stack.js, tools/shared/boxfields.js). Needs only Node.
// The clock is the device's local time, so this runs in a time zone that is not UTC and has daylight saving.
// Run with: node tests/stack-window-check.js
process.env.TZ = "America/New_York";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const root = path.join(__dirname, "..", "tools");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const ctx = { Math, Date, JSON, Set, Number, Array, Object, String, BOXLOOK: { norm: v => v } };
vm.createContext(ctx);
vm.runInContext(read("shared/timewin.js") + "\n" + read("shared/boxfields.js") + "\n" + read("dash/stack.js") + "\nthis.TW = TIMEWIN; this.BOX = BOX; this.sel = stackSelect;", ctx);
const { TW, BOX, sel } = ctx;
const J = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
let n = 0; const ok = name => { n++; console.log("✓ " + name); };
const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h, mi || 0);
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+v)));
assert.equal(new Date(2026, 0, 1, 12).getTimezoneOffset(), 300, "the test runs in New York time");

// ---- the shared matching
{
  const w = { from: "08:00", to: "10:30" };
  assert.equal(TW.match(w, at(2026, 12, 2, 8, 0)), true); assert.equal(TW.match(w, at(2026, 12, 2, 10, 29)), true);
  assert.equal(TW.match(w, at(2026, 12, 2, 10, 30)), false); assert.equal(TW.match(w, at(2026, 12, 2, 7, 59)), false);
  ok("from is included, to is not");
  const night = { from: "22:00", to: "06:00" };
  for (const [h, mi, e] of [[22, 0, true], [23, 59, true], [0, 0, true], [5, 59, true], [6, 0, false], [12, 0, false], [21, 59, false]]) assert.equal(TW.match(night, at(2026, 12, 2, h, mi)), e, h + ":" + mi);
  ok("a window that crosses midnight");
  const wk = { days: [1, 2, 3, 4, 5] };               // 2026-12-02 is a Wednesday, 12-05 a Saturday
  assert.equal(TW.match(wk, at(2026, 12, 2, 3)), true); assert.equal(TW.match(wk, at(2026, 12, 5, 3)), false);
  assert.equal(TW.match({ days: [6], from: "09:00", to: "11:00" }, at(2026, 12, 5, 10)), true);
  assert.equal(TW.match({ days: [6], from: "09:00", to: "11:00" }, at(2026, 12, 6, 10)), false);
  ok("days of the week, alone and with times");
  assert.equal(TW.match({}, at(2026, 12, 2, 3)), true); assert.equal(TW.match(undefined, at(2026, 12, 2, 3)), true);
  assert.equal(TW.match({ from: "09:00", to: "09:00" }, at(2026, 12, 2, 3)), true);
  ok("an empty window, or one with the same start and end, limits nothing");
  // the same function decides for a scheduled theme (dates too)
  assert.equal(TW.match({ dFrom: "12-20", dTo: "01-05" }, at(2026, 12, 31, 3)), true); assert.equal(TW.match({ dFrom: "12-20", dTo: "01-05" }, at(2026, 6, 1, 3)), false);
  ok("scheduled themes use the same matching, date ranges included");
  // daylight saving: the clock jumps 02:00 to 03:00 on 2026-03-08 and 02:00 back to 01:00 on 2026-11-01
  const sp = { from: "02:00", to: "03:00" };
  assert.equal(TW.match(sp, new Date("2026-03-08T06:59:00Z")), false);     // 01:59 EST
  assert.equal(TW.match(sp, new Date("2026-03-08T07:00:00Z")), false);     // 03:00 EDT: the hour 02:xx does not exist that day
  const fb = { from: "01:00", to: "02:00" };
  assert.equal(TW.match(fb, new Date("2026-11-01T05:30:00Z")), true);      // 01:30 EDT
  assert.equal(TW.match(fb, new Date("2026-11-01T06:30:00Z")), true);      // 01:30 EST, the repeated hour
  assert.equal(TW.match(fb, new Date("2026-11-01T07:00:00Z")), false);     // 02:00 EST
  const late = { from: "06:00", to: "07:00" };
  assert.equal(TW.match(late, new Date("2026-03-08T10:30:00Z")), true);    // 06:30 EDT, local wall time, not UTC
  assert.equal(TW.match(late, new Date("2026-03-08T11:30:00Z")), false);   // 07:30 EDT
  ok("daylight saving follows the device's clock (America/New_York)");
}

// ---- checking a window
{
  assert.deepEqual(J(TW.norm({ from: "7:5", to: "9:00" })), undefined, "a malformed time limits nothing");
  assert.deepEqual(J(TW.norm({ from: "7:05", to: "9:00", days: [3, 1, 1, 9, "x"] })), { from: "07:05", to: "09:00", days: [1, 3] });
  assert.deepEqual(J(TW.norm({ days: [0, 1, 2, 3, 4, 5, 6] })), undefined);
  assert.deepEqual(J(TW.norm({ from: "09:00", to: "09:00" })), undefined);
  assert.equal(TW.norm("x"), undefined); assert.equal(TW.norm(null), undefined);
  assert.equal(TW.say({ from: "08:00", to: "10:00", days: [1, 2] }), "08:00 to 10:00, Mon Tue"); assert.equal(TW.say({}), "Always");
  ok("a window is checked and described");
}

// ---- the box fields: export by position, import remapped, hostile values dropped
{
  const ids = ["t_a", "t_b", "t_c"];
  const box = { win: [{ t: "t_b", from: "08:00", to: "10:00", days: [1, 2] }, { t: "gone", from: "01:00", to: "02:00" }, { t: "t_c", from: "bad", to: "x" }] };
  const out = BOX.pack(box, 3, ids);
  assert.deepEqual(JSON.parse(JSON.stringify(out.win)), [{ t: 1, from: "08:00", to: "10:00", days: [1, 2] }]);
  assert.equal(BOX.pack({ win: box.win }, 1, ids).win, undefined, "a one-tile box has none");
  const back = BOX.read(JSON.parse(JSON.stringify(out)), 3, num);
  const placed = BOX.install({}, back, 3, i => ["n_a", "n_b", "n_c"][i - 0] ? ["n_a", "n_b", "n_c"][i] : null);
  assert.deepEqual(JSON.parse(JSON.stringify(placed.win)), [{ t: "n_b", from: "08:00", to: "10:00", days: [1, 2] }]);
  const hostile = BOX.read({ win: [{ t: 7, from: "08:00", to: "09:00" }, { t: -1 }, { t: 1, from: "99:00", to: "10:00" }, null, "x", { t: 0, from: "08:00", to: "09:00" }, { t: 0, from: "10:00", to: "11:00" }], every: 30 }, 3, num);
  assert.deepEqual(JSON.parse(JSON.stringify(hostile.win)), [{ t: 0, from: "08:00", to: "09:00" }], "out of range, malformed and repeated entries are dropped");
  assert.equal(BOX.read({ win: "x" }, 3, num).win, undefined); assert.equal(BOX.read({ every: 30 }, 3, num).win, undefined, "a file from before windows has none");
  // a copy (duplicate box, page copy) maps old tile ids to new ones; a tile that was not copied loses its window
  const copy = BOX.copy({}, box, id => ({ t_b: "c_b" }[id]), true);
  assert.deepEqual(JSON.parse(JSON.stringify(copy.win)), [{ t: "c_b", from: "08:00", to: "10:00", days: [1, 2] }]);
  assert.equal(BOX.copy({}, { win: [{ t: "t_a", from: "08:00", to: "10:00" }] }, () => null, true).win, undefined);
  ok("export by position, import and copy remapped to the new tile ids, hostile values dropped, old files have none");
}

// ---- what a window does in the selector
const S = 1000, Hour = 3600 * S;
function box(o = {}) {
  const b = Object.assign({ ids: ["a", "b", "c"], primary: undefined, rest: undefined, hasNot: new Set(), live: new Set(), win: {}, busy: false, manual: null, state: {}, turn: {}, mode: "ctx", every: 20, current: undefined }, o);
  b.at = (t, extra = {}) => { b.now = t * S; return sel(Object.assign({ mode: b.mode, ids: b.ids, every: b.every, now: b.now, state: b.state, turn: b.turn, primary: b.primary, rest: b.rest, editing: false, editTile: null,
    manual: b.manual, has: id => !b.hasNot.has(id), urgent: id => b.live.has(id), open: (id, now) => b.win[id] ? TW.match(b.win[id], new Date(now)) : undefined, busy: () => b.busy, pass: false, current: b.current }, extra)); };
  return b;
}
const T = (h, mi) => at(2026, 12, 2, h, mi || 0).getTime() / S;      // seconds, Wednesday 2026-12-02 in New York
{
  const b = box({ win: { b: { from: "08:00", to: "10:00" } } });
  assert.deepEqual([b.at(T(7, 59)).id, b.at(T(7, 59)).why], ["a", "rest"]);
  assert.deepEqual([b.at(T(8)).id, b.at(T(8)).why], ["b", "window"]);
  assert.equal(b.at(T(10)).id, "a");
  ok("a scheduled tile displaces the resting tile inside its window and the box returns to rest when it closes");
  assert.equal(b.at(T(9)).id, "b"); b.busy = true;
  assert.equal(b.at(T(10, 1)).id, "b", "someone is using the box: it keeps the tile after the window closes");
  assert.equal(b.at(T(10, 1)).why, "hold"); b.busy = false; assert.equal(b.at(T(10, 2)).id, "a");
  ok("a window that closes while someone is using the box waits until they are done");
  const c = box({ win: { b: { from: "08:00", to: "10:00" } }, primary: null });
  assert.equal(c.at(T(7)).id, null); assert.equal(c.at(T(9)).id, "b"); assert.equal(c.at(T(11)).id, null);
  ok("with no resting tile the box is empty outside the window");
}
{
  const b = box({ win: { b: { from: "08:00", to: "10:00" }, c: { from: "09:00", to: "11:00" } } });
  assert.equal(b.at(T(8, 30)).id, "b"); assert.equal(b.at(T(9, 30)).id, "b", "overlap: stack order decides"); assert.equal(b.at(T(10, 30)).id, "c");
  b.hasNot.add("b"); assert.equal(b.at(T(9, 30) + 100).id, "c", "an open window with nothing to show falls through");
  b.hasNot = new Set(["b", "c"]); assert.equal(b.at(T(9, 30) + 200).id, "a");
  ok("overlapping windows follow stack order; an open window with nothing to show falls through to rest");
  const f = box({ hasNot: new Set(["a"]), win: { b: { from: "08:00", to: "10:00" } } });
  assert.equal(f.at(T(7)).id, "c", "fallback skips a tile in a closed window"); assert.equal(f.at(T(8, 30)).id, "b");
  ok("fallback members respect their windows");
  const u = box({ win: { b: { from: "08:00", to: "10:00" } }, live: new Set(["b"]) });
  assert.deepEqual([u.at(T(7)).id, u.at(T(7)).why], ["b", "urgent"]);
  const m = box({ win: { b: { from: "08:00", to: "10:00" } }, manual: { id: "b", until: (T(7) + 60) * S } });
  assert.deepEqual([m.at(T(7)).id, m.at(T(7)).why], ["b", "manual"]);
  ok("a takeover and a pick by hand bypass a closed window");
  const p = box({ win: { a: { from: "08:00", to: "10:00" } } });         // a window on the resting tile is ignored
  assert.deepEqual([p.at(T(12)).id, p.at(T(12)).why], ["a", "rest"]); assert.deepEqual([p.at(T(9)).id, p.at(T(9)).why], ["a", "rest"]);
  const q = box({ win: { b: { from: "09:00", to: "10:00" } }, primary: "a" }); assert.equal(q.at(T(9, 30)).why, "window");
  ok("a window on the resting tile changes nothing");
}
{
  // a box that takes turns: a tile in a closed window is out of the turns
  const b = box({ mode: undefined, win: { b: { from: "08:00", to: "10:00" } }, every: 20 });
  const seen = new Set(); for (let t = 0; t < 600; t += 20) seen.add(b.at(T(7) + t).id); assert.deepEqual([...seen].sort(), ["a", "c"]);
  const seen2 = new Set(); for (let t = 0; t < 600; t += 20) seen2.add(b.at(T(8, 30) + t).id); assert.deepEqual([...seen2].sort(), ["a", "b", "c"]);
  const w = box({ mode: undefined, win: { b: { from: "08:00", to: "10:00" } }, live: new Set(["b"]) }); assert.equal(w.at(T(7)).id, "b", "takeover bypasses a closed window in turns too");
  const none = box({ mode: undefined, win: { a: { days: [0] }, b: { days: [0] }, c: { days: [0] } } }); assert.equal(none.at(T(12)).id, null);
  ok("in a box that takes turns a tile joins the turn order only inside its window");
}
console.log("\n" + n + " window checks passed");
