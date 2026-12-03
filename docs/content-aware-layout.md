# Content-aware tile layout

Countertop runs on wall-mounted and countertop screens viewed from across a room. Showing six comfortably readable events is better than showing ten cramped ones, and leaving half a large tile blank while truncating titles wastes the display.

This note documents the content-aware layout pattern introduced in **Agenda** ([`tools/tiles/agenda.js`](../tools/tiles/agenda.js)) as a reference for future content-heavy tiles (Forecast, lists, tasks, sports). It is intentionally kept local to Agenda for now rather than extracted into a universal layout engine.

## Principle

| Width-only responsive layout | Content-aware layout |
| --- | --- |
| What size is the box? | What information needs to be displayed? |
| How many columns fit? | How many columns are useful? |
| What font size fits this width? | What font size makes this content readable? |
| Does the content overflow? | Is this the best arrangement of the content? |

## How Agenda decides its layout

Agenda's three newer styles (**Day periods**, **Timetable** and **Timeline**) run a four-stage pass in `layoutAg(el)` over the complete filtered event list (`el._agData`):

### 1. Measure the real usable area and theme context

- Clear any transient `zoom` left by the dashboard's `cardFit` before reading dimensions.
- Measure `.ag`'s actual inner box (`clientWidth`, `clientHeight`). Because `.ag` sits inside `var(--pad-x)` / `var(--pad-y)` and responds to `html.notitles`, this automatically accounts for tile size, theme density, per-box padding overrides and `Titles off`.
- Keep `.ag`'s top offset tied to `var(--ts)` rather than `.ag`'s own dynamic `em` (`--au`), so font-size changes never shift the container height after measurement.
- Read the active computed `fontFamily`, `--ts` (`textScale`) and effective padding (`paddingTop`) to derive a density multiplier (`Compact` ≈ 0.78, `Normal` = 1.0, `Roomy` ≈ 1.22). Vertical spacing scales with this multiplier so sparse-schedule polish works *within* the user's density choice instead of overriding it.
- Measure real text widths synchronously with a cached offscreen Canvas 2D context (`measureText`) using the tile's actual computed font.

### 2. Evaluate a small set of layout candidates

Rather than picking fixed pixel breakpoints or stopping at the first layout that fits, `layoutAg` evaluates a small candidate grid across:

- **Font size (`au`)**: a comfortable base size (floored so every text element stays `>= 15px` even when `textScale < 1`), plus a slightly larger sparse size when there are `<= 5` events and spare vertical space.
- **Columns (`1`–`3`)**: only considered when each column has enough `em` width to read cleanly.
- **Row orientation**: side-by-side (time beside title) vs. stacked (time above title, with repeat badges relocated beneath titles so narrow boxes give titles full width).
- **Title wrapping**: `1` or `2` lines normally, and up to `4` lines in sparse schedules (`<= 2` events) when vertical space allows long titles to read in full.

Each candidate is simulated against the measured font widths and scored in priority order:

1. **No empty columns**: a multi-column candidate that leaves a column unused is heavily penalized, so sparse schedules stay full-width in one column.
2. **Title readability first**: rewards visible title fraction and zero truncation; penalizes side-by-side rows when timestamps would leave less than `max(9.2em, 54%)` for titles.
3. **Completeness**: rewards showing more events and fitting the full list.
4. **Chronological clarity & sparse polish**: prefers one column when everything fits comfortably, prefers wrapping when titles are long and fit, and only upscales sparse typography when it causes zero avoidable truncation.

### 3. Pack explicit columns with group continuity

Instead of CSS `columns`, the winning candidate is packed column by column into explicit `.ag-col` containers:

- **No arbitrary event cap**: iterates the complete filtered list and stops as soon as the last column is full; `+{n} more` is computed from `all.length - shown`.
- **Group continuity**: when a group (`Today`, `Afternoon`, `Tomorrow`, etc.) spans into the next column, the new column opens with a translated continuation heading (`"{t} (cont.)"`). Headings are added atomically with their first event so no orphan heading is left at the bottom of a column.
- **Guaranteed overflow indicator**: reserves the measured height of `+{n} more` in the last column before accepting the final event, tightening vertical padding in extreme small boxes rather than removing the count.
- **Clean line trimming**: trims wrapped titles that still exceed their line limit with `"…"` so `scrollHeight <= clientHeight`, preventing the dashboard's `cardFit` from mistaking intentional clamping for overflow.

### 4. Stay reactive and clean up

- A `requestAnimationFrame`-coalesced `ResizeObserver` on the tile card (`el`) and `document.fonts.ready` re-run `layoutAg` from the cached full event list whenever the box resizes, a Smart Stack reveals a hidden tile (`stk-off` removed), or fonts/density change.
- A layout signature (`el._agKey`) skips redundant work when nothing changed.
- `cleanupAg(el)` cancels any pending animation frame, disconnects the `ResizeObserver`, and clears cached state when switching back to Standard **List**, when the list is empty, or when the tile is disconnected from the DOM.

## Notes

- Only the first 60 events are laid out; any beyond that are counted in `+N more`.
- A longer title line limit is tried first (up to 4 lines when there are few events), and truncation is weighted heavily in the scoring, so `…` appears only when no candidate can show a title in full. When a stacked row wraps, the "every Tue" pill follows the last line of the title.
- Continuation headings (`(cont.)`) use the normal heading color, so they keep the theme's contrast.
- The layout pass measures the real box and text (`document`, `getComputedStyle`, `ResizeObserver`, canvas). That suits a built-in tile but is outside the `api:1` sandbox; a tile API text-measure helper is a follow-up for the `api:1` migration.

## List (Ruled and Compact)

The **List** tile ([`tools/tiles/list.js`](../tools/tiles/list.js)) uses a lighter version of the same idea for its **Ruled** and **Compact** styles (Classic, the usual look, is unchanged and does none of this):

- Every item is drawn as a row inside `.lx > .lr`, a CSS multi-column box. `lxFit` then chooses a text size (from a comfortable size down to about 74% of it, never below 15px after the box's own text-size scaling) and a column count (up to three, each at least ten ems wide). It measures every row once per candidate and counts how many fit by filling the columns in order, so it does one layout per candidate rather than one per row.
- The first candidate that shows every row wins (larger text first, fewer columns first). The progress and count bar is dropped before the text is shrunk further, and only when nothing fits does it settle for the candidate that shows the most rows. The real layout has the last word: rows come off the end until nothing overflows.
- Rows that are left out are hidden and counted in `+N more`, together with anything past "Items to show". Long items wrap; nothing is cut with `…`.
- The Add field is never rebuilt on a redraw (`keepForm` keeps the same element), so typed text, the cursor, a keyboard on the screen and the dashboard's "unsent text" protection all survive a refresh. While the Add field has the cursor, or a finger is down on the tile, the chosen text size and column count are held; rows may still come and go.

## Home (Whole rows) and Sensor (Hero reading)

Both are styles only: the same rows, buttons and two-tap confirmation are drawn, and every control sends the same call as in Classic (`tests/home-styles-check.js` checks a toggle, a lock's two taps and the Sensor's − / +). Classic is unchanged and does none of this.

- **Whole rows** ([`tools/tiles/ha.js`](../tools/tiles/ha.js), `hxFit`): rows are laid out in a column-wrapping flex box sized in ems from `--hu`. `hxFit` tries text sizes (about 26px down to 21px, after the box's own text scaling) and one to three columns, and takes the first that shows every row. When nothing does, it keeps the most rows that fit and counts the rest in `+N more`; rows that need a look (`.alert`) are kept first. Names, states and sub-lines wrap instead of using `…`.
- **Hero reading** ([`tools/tiles/hasensor.js`](../tools/tiles/hasensor.js), `heroFit`): the reading takes the largest size at which it fits its space without wrapping inside a word. A number and its unit are split so the unit can sit smaller beside it. In a box at least twice as wide as tall the controls move beside the reading.
- Both measure the real box and text, which is outside the `api:1` sandbox (see the note under Agenda).
## Note and Day timeline (Heading, Divider, Ruler, Horizon)

- **Note** ([`tools/tiles/note.js`](../tools/tiles/note.js)): Heading and Divider treat the first line as the headline and the rest as smaller text. `ntFit` picks the headline size by bisection, from a floor up to the Text size setting (a roomy box may go up to 1.8 times that), and keeps every line unless that would cost the headline more than 30% of the size it could have alone; then the last lines are left out. Lines wrap, a long word shrinks the text rather than breaking, and nothing is cut with `…`. Plain is the unchanged original.
- **Day timeline** ([`tools/tiles/timeline.js`](../tools/tiles/timeline.js)): Ruler and Horizon measure every title (canvas, in the real font), wrap it to the width of the tile, pack titles into lanes by their text extent, and choose the biggest text size (down to 15px) that fits. When the day is too busy the events least useful now (already over, then the furthest away) are dropped and counted as `+N more`. Classic is the unchanged original.
