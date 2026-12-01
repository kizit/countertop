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
