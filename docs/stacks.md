# Stacked tiles

Several tiles in one box share it. A box either **takes turns** (the default) or is a **context box**, which stays on one tile and changes only when something matters. The rules live in one function, `tools/dash/stack.js`, with no page in it, so tests run it on its own (`tests/stack-selector-check.js` for turns, `tests/stack-context-check.js` for context boxes).

## Context boxes

Strongest first, on every tick:

1. **Editing:** the tile selected in the editor.
2. **In use:** while someone touches, scrolls, types in or answers a question in the box, it keeps its tile. Nothing is remembered about what was held back, so an alert that has cleared never takes over afterwards. A waiting alert shows as a small dot beside the box's dots.
3. **Picked by hand:** a tile picked with the dots holds for 60 seconds and ignores windows. An alert that arrives meanwhile waits (the dot), and is applied when the pick ends if it still holds.
4. **Takeover:** a tile whose takeover is on and whose signal is live. The first in stack order wins. Ignores windows.
5. **Open window:** a tile whose time window is open and that has something to show; it displaces the primary. (Windows themselves arrive separately.)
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

At rest a box with several tiles shows only its dots at the top right, one button per tile (44 px to touch, named for the tile). Tap a dot to show that tile, or focus the dots and use the arrow keys. A box too narrow for the dots, or with many tiles, shows one small button instead ("2/3"), and tapping it opens the menu.

Touching or focusing the control reveals a small pill with the tile showing and, while your pick is held, an **Auto** button with the countdown ("Auto 0:42"). The tile name is a menu button: it lists every tile in the box and says which is showing now, which is the resting tile, which have an alert waiting (and what it is) and which have nothing to show right now. Picking one holds it, and focus returns to the button that opened the menu. The pill fades after a few seconds and is then out of the tab order; a tile taking over reveals it for a moment and is announced politely to screen readers. When an alert is waiting behind a pick, a dot on the control and the menu show it.
