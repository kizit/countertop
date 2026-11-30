# Visual Lab (experimental, not for merging)

Tools for reviewing visual changes before they are built. Everything runs against a throwaway data folder and the
made-up demo data; no real settings are read or changed, and nothing in `tools/` is edited.

## Stage 1: baseline and bug evidence
- `capture-baseline.js`: reproducible screenshots of the current implementation (every built-in tile at three sizes in
  four themes, the Everyday and starter layouts in landscape and portrait, and the Home, Sensor and Picture tiles set up
  against the test Home Assistant). Fixed date and time, fixed time zone, no network.
- `probe-bugs.js`, `probe-more.js`: measured evidence for the bug list.
- `build-review.py`: builds the browsable stage 1 page from the captures.

## Stage 2: individual experiments
- `experiments/NN-name.js`: one file per experiment: its description, the **scenes** (a tile in a box of a given size, a
  whole layout at a screen size, or the Home Assistant tiles), the **variants** (a little CSS and/or JavaScript), who it
  affects, tradeoffs and a recommendation.
- `capture-experiments.js`: draws every scene with the real renderer, once without changes (the baseline) and once per
  variant. A variant is added to `/tiles.js` by a test-only route, so the app's files stay untouched. Same fixed clock,
  seeded `Math.random`, no network as the baseline. Records the baseline commit and version in `manifest.json`.
- `lab-core.js`: the shared pieces (frozen clock, offline browser context, overlay route, screenshots).
- `export-meta.js` + `build-lab-review.py` + `review-template.html`: build the review page (compare alternatives per scene
  and theme, record approve / reject / revise per experiment).

```sh
node demo/visual-lab/capture-baseline.js visual-lab-out/baseline
LAB_EXP=nexthours,calendar node demo/visual-lab/capture-experiments.js visual-lab-out/experiments    # LAB_EXP optional
node demo/visual-lab/export-meta.js > visual-lab-out/meta.json
python3 demo/visual-lab/build-lab-review.py visual-lab-out/meta.json visual-lab-out/review visual-lab-out/experiments
```

Adding an experiment: copy a file in `experiments/`, change the scenes and variants, run it with `LAB_EXP=<id>`.
Icons used by the iconography experiment are Lucide (ISC license), copied to `experiments/icons/lucide/` with its license.

## Stage 2W: Wildcard designs
`wildcard/` holds eight top-down design concepts (one file each in `wildcard/concepts/`, with the design notes and the list of pictures) drawn two ways: standalone HTML prototypes in `wildcard/protos/` that share one made-up household (`wildcard/shared/household.js`, bundled fonts and Lucide icons, no network), and real Countertop renders of the Everyday layout with a theme made from today's settings. `capture-wildcard.js` draws them (`LAB_W=w1,w4` to pick some); `export-meta.js` and `build-wildcard-review.py` build the single-file review gallery.

## Stage 3: architecture-guided compositions
`stage3/` holds seven compositions (plus Part E: one layout drawn in seven theme and presentation-family combinations) built as a standalone prototype that makes the proposed model executable, drawn with the lab's frozen clock and demo household. `kit/model.js` holds the pure rules (Follow theme resolution, per-box appearance, icon treatments, shape classes) with `test-model.js` unit tests; `kit/tiles-*.js` and `kit/render.js` draw tiles and boxes; `comps/index.js` defines the compositions; `capture-stage3.js` renders them (and today's Countertop for comparison); `build-stage3.py` builds the gallery and a self-contained interactive explorer. The prototype is not Countertop code.

```sh
node demo/visual-lab/stage3/test-model.js
node demo/visual-lab/stage3/capture-stage3.js visual-lab-out/stage3        # LAB_S=s1a,s2,e,real to pick
python3 demo/visual-lab/stage3/build-stage3.py visual-lab-out/stage3 visual-lab-out/stage3-site
```
