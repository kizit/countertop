// Prints the concepts' text (no code) as JSON for build-wildcard-review.py:  node demo/visual-lab/wildcard/export-meta.js > meta.json
const fs = require("node:fs"), path = require("node:path"), dir = path.join(__dirname, "concepts");
console.log(JSON.stringify(fs.readdirSync(dir).filter(f => /^w\d.*\.js$/.test(f)).sort().map(f => require("./concepts/" + f)).map(c => Object.assign({}, c, {
  shots: c.shots.map(s => ({ id: s.id, kind: s.kind, level: s.level, title: s.title, cap: s.cap, close: !!s.close, interaction: !!s.interaction, portrait: !!(s.vp && s.vp[0] < s.vp[1]) || s.id === "portrait" })) })), null, 1));
