// Prints the experiments' descriptions (no code) as JSON for build-lab-review.py:  node demo/visual-lab/export-meta.js > meta.json
const fs = require("node:fs"), path = require("node:path");
const dir = path.join(__dirname, "experiments");
const out = fs.readdirSync(dir).filter(f => /^(\d|r\d).*\.js$/.test(f)).sort().map(f => require("./experiments/" + f)).map(e => ({
  id: e.id, order: e.order, track: e.track || null, refines: e.refines || null, playground: e.playground || null, title: e.title, label: e.label, affects: e.affects, summary: e.summary, groups: e.groups || null, alternatives: e.alternatives,
  tradeoffs: e.tradeoffs, recommendation: e.recommendation, echo: e.echo,
  scenes: e.scenes.map(s => ({ id: s.id, name: s.name, note: s.note || null, metrics: !!s.metrics, group: s.group || null, themes: s.themes || ["dark"], viewport: s.viewport || [1920, 1080] })),
  variants: [{ id: "base", name: "Current (baseline)" }].concat(e.variants.map(v => ({ id: v.id, name: v.name, group: v.group || null })))
}));
console.log(JSON.stringify(out, null, 1));
