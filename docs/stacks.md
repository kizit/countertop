# Stacked tiles

Several tiles in one box share it. A box either **takes turns** (the default) or is a **context box**, which stays on one tile and changes only when something matters. The rules live in one function, `tools/dash/stack.js`, with no page in it, so tests run it on its own (`tests/stack-selector-check.js` for turns, `tests/stack-context-check.js` for context boxes).

## Context boxes

Strongest first, on every tick:

1. **Editing:** the tile selected in the editor.
2. **In use:** while someone touches, scrolls, types in or answers a question in the box, it keeps its tile. Nothing is remembered about what was held back, so an alert that has cleared never takes over afterwards. A waiting alert shows as a small dot beside the box's dots.
3. **Picked by hand:** a tile picked with the dots holds for 60 seconds and ignores windows. An alert that arrives meanwhile waits (the dot), and is applied when the pick ends if it still holds.
4. **Takeover:** a tile whose takeover is on and whose signal is live. The first in stack order wins. Ignores windows.
5. **Open window:** a tile whose time window is open and that has something to show; it displaces the primary. See *Time windows* below.
6. **Rest:** the primary tile, if it has something to show; otherwise the first tile that is not flagged *only show when active or scheduled* and has something to show. **Primary = None** leaves the box empty at rest, and other tiles appear only by a takeover, an open window or a pick by hand.

An empty context box stays reachable: its dots stay, also on a portrait screen, where an empty box would otherwise give up its row.

### Settling

- A tile that took the box over keeps it for at least **20 s** from when it is actually shown. While it stays on after its signal clears, it draws its resting look.
- Only a tile **earlier in stack order** can interrupt sooner, and only if its signal is on for the first time, or had been clear for **30 s**. A tile that flaps is never ahead of that, so with flapping signals the box changes at most once every 20 s.
- A signal that comes back inside the 20 s does not extend it.
- A pick by hand holds **60 s**.

These three numbers are internal, and may change after testing on the device.

## Tiles that take turns

Unchanged, except one optional setting: a tile flagged *only show when active or scheduled* is left out of the turns, and still shown by a takeover or a pick.

## Moving around a box by hand

A box with several tiles shows only its position dots at the top right of the box by default, or along the bottom edge when Screen → Stack dots in Controls says Bottom. The dots are one touch target, about 132 by 44 px, and have nothing to do with the tiles themselves, so a tile keeps all its own touches.

- **Tap** the dots to show the next tile. After the last one it wraps to the first.
- **Press and hold** the dots for about half a second to open the tile selector, a sheet in the middle of the screen. Letting go of a long press does not also change tile.
- **Keyboard:** Tab to the dots, then Enter or Space for the next tile, the arrow keys for the previous and next, and Shift+Enter or the Menu key for the selector. A **Choose tile** button appears while the dots have focus, for opening the selector without a long press.

A tile you pick is held (60 seconds in a context box, one turn in a box that takes turns) and a thin line along the bottom edge of the box runs out as the hold does. A dot turns to the theme's accent colour while an alert waits behind the pick. A takeover adds nothing to the box: the tile that takes over shows its own reason. Screen readers are told about a takeover or a waiting alert, also when it is already there as the page loads.

The selector lists every tile in the box, with the full text wrapped: which one is showing now, which is the resting tile, which have an alert waiting and what it says, and which have nothing to show right now. **Auto** sits at the top of it while a pick is held. Picking a tile holds it and closes the sheet; Escape, Done or a tap outside closes it, and focus goes back to the dots.

## Time windows

Each tile except the resting one can have a window: a start time, an end time and, if you like, the days of the week. Pick **At set times** under the tile in the editor, or leave it at **Always**. Nothing else (no dates, no conditions) goes into a window.

- A tile with a window is chosen by the box's own rules only inside it. When the window is open and the tile has something to show, it **displaces the resting tile**; when the window closes the box goes back to rest. An open window with nothing to show falls through to the rest rules.
- The end can be earlier than the start: 22:00 to 06:00 runs through midnight. Days are the days the window opens, as the clock reads inside it. Start and end the same, or all seven days, means no limit.
- When two windows overlap, the tile earlier in the box's list wins.
- In a box that takes turns, a tile joins the turns only inside its window. A tile whose takeover is on, and a tile picked by hand, ignore windows.
- Someone using the box is never interrupted: a window that opens or closes waits until they are done.
- **The clock is the screen's own**: the local time of the device showing the dashboard (the Echo or the browser), the same clock scheduled themes use, not the server's. Daylight saving follows that device. Both use one function (`TIMEWIN.match` in `tools/shared/timewin.js`), so they always agree about midnight and day names.
- A window on the resting tile is ignored. A layout or box that carries windows shares them (`win` in the layout file, see `docs/sharing-layouts.md`); an older Countertop ignores them and treats the tile as always eligible.
