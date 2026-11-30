// node demo/visual-lab/stage3c/test-engine.js
// 1. Parity: extract the real stackPick/stackNext text from tools/dash/grid.js, run it in a VM, compare with CTX.real on random situations.
// 2. Behaviour of the experimental rules.
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path"), assert = require("node:assert");
const CTX = require("./engine.js"), src = fs.readFileSync(path.join(__dirname, "../../../tools/dash/grid.js"), "utf8");
const a = src.indexOf("const STKPICK"), b = src.indexOf("function stackTick"), c = src.indexOf("function stackNext"), d = src.indexOf("// called from layout()");
assert(a > 0 && b > a && c > b && d > c, "could not find stackPick/stackNext in tools/dash/grid.js (did it move?)");
const code = src.slice(a, b) + "\n" + src.slice(c, d).replace("stackTick();", "");
let tests = 0; const ok = n => { tests++; console.log("ok  " + n); };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let mism = 0, runs = 0;
for (let i = 0; i < 4000; i++) {
  const n = 1 + Math.floor(rnd() * 5), ids = [...Array(n)].map((_, k) => "t" + k), has = {}, urg = {}; ids.forEach(id => { has[id] = rnd() > .3; urg[id] = rnd() > .75; });
  const every = [undefined, 5, 8, 20, 45][Math.floor(rnd() * 5)], now = Math.floor(rnd() * 1e9), slot = { id: "s1", every };
  const sandbox = { Date: { now: () => now }, EDIT: { on: false }, tileUrgent: id => !!urg[id], tileHas: id => !!has[id], slotById: () => slot, live: () => ids, MOUNTED: {}, stackTick() {}, Math, console };
  vm.createContext(sandbox); vm.runInContext(code + "\nthis.stackPick=stackPick; this.stackNext=stackNext; this.STKPICK=STKPICK;", sandbox);
  const st = {}, env = { now, has: id => has[id], urgent: id => urg[id] };
  // optionally start with a manual pick made a moment earlier
  const dEl = { dataset: { slot: "s1" }, _cur: ids[0], parentNode: null }; sandbox.MOUNTED = {}; ids.forEach(id => sandbox.MOUNTED[id] = { parentNode: dEl });
  if (rnd() > .5) { vm.runInContext("1", sandbox); sandbox.live = () => ids; sandbox.stackNext(dEl); CTX.real.next(slot, ids, dEl._cur, env, st); }
  const real = sandbox.stackPick(slot, ids), mine = CTX.real.pick(slot, ids, env, st).id;
  runs++; if (real !== mine) { mism++; if (mism < 4) console.log("MISMATCH", { ids, has, urg, every, now, real, mine, pick: st.pick }); }
}
assert.strictEqual(mism, 0); ok("parity: CTX.real equals the real stackPick/stackNext source on " + runs + " random situations");

// ---- experimental rules
const E = CTX.exp, mem = (spec) => spec.map(([id, o]) => Object.assign({ id, has: () => true, urgent: () => false }, o || {}));
const slot = { id: "x", every: 20, mode: "context", primary: "photos" };
let st = {}, now = 0;
const env = (o) => Object.assign({ now, min: 12 * 60, hold: null }, o);
let ms = mem([["sensor", { urgent: e => e.sensor }], ["event", { urgent: e => e.event }], ["photos"]]);
assert.strictEqual(E.pick(slot, ms, env(), st).id, "photos"); ok("context-only: primary stays indefinitely when nothing is urgent (even after an hour)");
now = 3600e3; assert.strictEqual(E.pick(slot, ms, env(), st).id, "photos");
let r = E.pick(slot, ms, env({ event: true, sensor: true }), st); assert.strictEqual(r.id, "sensor"); assert.strictEqual(r.of, 2); ok("two urgent: first in stack order wins, and the reason says 1 of 2");
now += 1000; r = E.pick(slot, ms, env({ event: true }), st); assert.strictEqual(r.id, "event"); ok("higher-priority clears: lower urgent member takes the box");
now += 1000; r = E.pick(slot, ms, env({}), st); assert.strictEqual(r.why, "settling"); assert.strictEqual(r.id, "event"); ok("settling: a takeover that just cleared stays for the minimum time");
now += 21000; assert.strictEqual(E.pick(slot, ms, env({}), st).id, "photos"); ok("then the primary returns");
// fluctuation
st = {}; let flips = 0, last = null; for (let t = 0; t < 120; t++) { now += 1000; const r2 = E.pick(slot, ms, env({ sensor: t % 6 < 3 }), st); if (last && r2.id !== last) flips++; last = r2.id; }
assert(flips <= 2, "flips " + flips); ok("fluctuating sensor (3 s on, 3 s off for 2 min): " + flips + " changes with settling");
st = {}; flips = 0; last = null; for (let t = 0; t < 120; t++) { now += 1000; const r2 = E.pick(slot, ms, env({ sensor: t % 6 < 3 }), st, { settle: false }); if (last && r2.id !== last) flips++; last = r2.id; }
assert(flips > 30); ok("same signal without settling (what today does): " + flips + " changes in 2 minutes");
// hold
st = {}; ms = mem([["ha"], ["sensor", { urgent: e => e.sensor }]]); const s2 = { id: "h", every: 20, mode: "context", primary: "ha" };
now += 1000; E.pick(s2, ms, env(), st); st.cur = "ha";
r = E.pick(s2, ms, env({ sensor: true, hold: { kind: "confirm" } }), st); assert.strictEqual(r.id, "ha"); assert.strictEqual(r.pending, "sensor"); ok("interaction hold: an alert during a confirmation waits (pending badge) instead of swapping");
now += 1000; r = E.pick(s2, ms, env({ sensor: true }), st); assert.strictEqual(r.why, "grace"); ok("after the interaction there is a grace period");
now += 9000; assert.strictEqual(E.pick(s2, ms, env({ sensor: true }), st).id, "sensor"); ok("then the pending takeover is shown");
// windows
const w = [["brief", { win: [5 * 60, 11 * 60] }], ["dinner", { win: [15 * 60, 21 * 60] }], ["late", { win: [21 * 60, 2 * 60] }], ["fallback"]];
ms = mem(w); const s3 = { id: "w", every: 20, mode: "context", primary: "fallback" }; st = {};
const at = h => E.pick(s3, ms, env({ min: Math.round(h * 60) }), {}).id;
assert.deepStrictEqual([at(7), at(12), at(17), at(22), at(1), at(3)], ["brief", "fallback", "dinner", "late", "late", "fallback"]); ok("windows: morning, none, afternoon, crossing midnight (22:00 and 01:00), then fallback at 03:00");
ms = mem([["a", { win: [8 * 60, 12 * 60] }], ["b", { win: [10 * 60, 14 * 60] }], ["fallback"]]); assert.strictEqual(E.pick(s3, ms, env({ min: 11 * 60 }), {}).id, "a"); ok("overlapping windows: stack order decides");
ms = mem([["a", { win: [8 * 60, 12 * 60], has: () => false }], ["fallback"]]); assert.strictEqual(E.pick(s3, ms, env({ min: 9 * 60 }), {}).id, "fallback"); ok("an open window with nothing to show falls back");
ms = mem([["a", { has: () => false }], ["b", { has: () => false }]]); assert.strictEqual(E.pick(s3, ms, env(), {}).id, null); ok("nothing to show: the box is empty (hidden, like today)");
ms = mem([["urgent", { urgent: () => true, win: [1, 2] }], ["fallback"]]); assert.strictEqual(E.pick(s3, ms, env({ min: 600 }), {}).id, "urgent"); ok("a time window never blocks a genuine takeover");
console.log(tests + " tests passed");
