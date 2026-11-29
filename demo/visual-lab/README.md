# Visual Lab (experimental, not for merging)

Tools for reviewing visual changes before they are built. Everything runs against a throwaway data folder and the
made-up demo data; no real settings are read or changed.

- `capture-baseline.js`: reproducible screenshots of the current implementation (every built-in tile at three sizes in
  four themes, the Everyday and starter layouts in landscape and portrait, and the Home, Sensor and Picture tiles set up
  against the test Home Assistant). Fixed date and time, fixed time zone, no network.
- `probe-bugs.js`, `probe-more.js`: measured evidence for the bug list.
- `build-review.py`: builds the browsable review page from the captures.

```sh
node demo/visual-lab/capture-baseline.js visual-lab-out/baseline
node demo/visual-lab/probe-bugs.js visual-lab-out/bugs && node demo/visual-lab/probe-more.js visual-lab-out/bugs
python3 demo/visual-lab/build-review.py visual-lab-out/baseline visual-lab-out/bugs visual-lab-out/review
```
