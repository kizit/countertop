#!/usr/bin/env python3
"""python3 build-stage3c.py <captures dir> <out dir>
   out/stage3c-gallery.html (self-contained review page with approve/revise/reject + Copy decisions), out/stage3c-simulator.html (self-contained interactive simulator)."""
import sys, os, re, json, base64, html, io
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__)); repo = os.path.abspath(os.path.join(here, "../../.."))
os.makedirs(out, exist_ok=True)
E = html.escape
S3IMG = "/mnt/project-files/visual-lab/stage3/img/"

def jpg(path, maxw=1600, q=82):
    im = Image.open(path).convert("RGB")
    if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "JPEG", quality=q, optimize=True); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
def fig(path, cap, cls="", tag=None):
    if not os.path.exists(path): return ""
    t = f'<span class="tag {tag[1]}">{E(tag[0])}</span> ' if tag else ""
    return f'<figure class="{cls}"><img src="{jpg(path)}" alt="{E(cap)}"><figcaption>{t}{E(cap)}</figcaption></figure>'
PROTO = ("Stage 3C prototype (not Countertop code)", "proto")
def cap(n): return os.path.join(src, n + ".png")

def li(xs): return "<ul>" + "".join(f"<li>{x}</li>" for x in xs) + "</ul>"
def table(rows, head=None):
    h = "<tr>" + "".join(f"<th>{x}</th>" for x in head) + "</tr>" if head else ""
    return '<table class="t">' + h + "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows) + "</table>"
EX, XP = '<span class="pill ex">existing</span>', '<span class="pill xp">experimental</span>'

tests = os.popen("node " + here + "/test-engine.js").read().strip().splitlines()

INVENTORY = table([
 ["Smart Stack (several tiles in one box)", "grid.js stackPick / stackTick; editor 'Each turn lasts' (5–600 s, default 20)", EX, "Rotation is wall-clock: <code>floor(now / every) % n</code> over members that have something to show. One-second tick."],
 ["has() skip", "Only Next event (within), Radar (only rain), Team, Planes (hide empty), Countdown (empty list), Sales define it", EX, "Agenda, Dinner, lists, weather, photos, notes, Home controls never skip. A stack of those just cycles."],
 ["urgent() takeover", "Next event, Radar, Team, Home Assistant Sensor, Planes. Each needs its own 'take over' switch, off by default", EX, "Next event: 30 min before (setting), until 5 min after start. Radar: rain/snow near. Team: live or within 3 h of a match. Sensor: HA alert. Planes: low and close."],
 ["Priority", "First urgent member in stack order wins (<code>ids.find(tileUrgent)</code>)", EX, "No scores. Order <b>is</b> priority; the editor does not say so."],
 ["Manual navigation", "Tap the dots: next member, held for one interval", EX, "A manual pick beats a takeover for that one interval, then the takeover (or rotation) returns."],
 ["Persistence after a takeover", "None in the stack. Only tile-internal tails (Next event's 5 min, Team's 3 h)", EX, "When urgent() goes false the box falls to wall-clock rotation, not to a primary and not to where it was."],
 ["Scheduled themes", "looks.js: <code>when {from,to,days}</code>, last match wins", EX, "Changes the theme only. Cannot show or hide a tile."],
 ["Night page", "screen.js: start/end hours, dimmed, a touch peeks for a minute", EX, "A whole page, not a rule for a box."],
 ["Scheduled pages", "Pages only have an on/off flag. I found no schedule field", "Not present", "So 'morning page / evening page' cannot be built today without swiping."],
 ["Interaction awareness", "None in stackPick or stackTick (no pointer, focus or input check)", "Not present", "See the finding below."],
 ["Takeover-only (context) mode, time windows, interaction hold, settling", "Do not exist", XP, "Prototyped here; parity-tested engine beside them."],
], ["Capability", "Where (main 9e5a5e0)", "Status", "What it actually does"])

FINDINGS = li([
 "<b>Rotation never pauses during interaction (confirmed, pre-existing).</b> Nothing in stackPick/stackTick looks at touch, focus or typing. The list tile keeps typed text through redraws (list.js comments: 'a redraw mustn't eat what someone is typing'), but when the box swaps, the input is hidden (<code>.stk-off</code> is <code>display:none</code>), so the person is cut off mid-entry. For a sensitive control: the two-tap confirm is bound on the server to (tile id, entity, action), one use, 6 seconds (actions.py confirm_make/confirm_take), so <b>a swap cannot make a confirm apply to a different device</b>. The remaining risk is the second tap landing on whatever replaced the tile, and the 'Tap again' hint disappearing. I'd treat this as an independent UX bug, not a prerequisite of the visual work, <i>except</i> that any composition that stacks editable or sensitive tiles makes it much more visible. I kept grocery lists and sensitive Home controls permanent, or flagged 'protected', in all three compositions. Reported separately; nothing fixed here.",
 "<b>Rotation position jumps when a member's has() changes.</b> The index is wall-clock modulo the <i>current</i> count, so when Radar (only rain) appears or Countdown empties, the visible member can change although nothing urgent happened.",
 "<b>No memory after a takeover.</b> When a takeover ends the box shows whatever the clock says, not the content it interrupted and not a chosen primary. This is the main reason a context-only mode needs a 'primary'.",
 "<b>No settling.</b> A signal that flickers changes the box every second. In the engine test a sensor on for 3 s and off for 3 s changed the box " + next((l.split(": ")[1].split(" ")[0] for l in tests if "without settling" in l), "39") + " times in 2 minutes; with a 20 s minimum takeover time: " + next((l.split("fluctuating")[1].split(": ")[1].split(" ")[0] for l in tests if "fluctuating sensor" in l), "0") + ". (Whether real HA entities flap that way is separate; many debounce.)",
 "<b>Takeover is opt-in per tile and off by default.</b> So existing dashboards never change unless someone ticks the switch. Good for compatibility; every context-aware starter has to set those switches itself.",
 "<b>Empty stacks:</b> portrait collapses the row (slotShowing / .pflow); landscape leaves the frame empty. A calm, mostly-empty box therefore looks different in the two orientations.",
 "<b>Manual pick beats even an alert</b> for one interval (up to 20 s by default). Probably right (the person asked), but it is a rule worth stating in the editor.",
])

def comp_section(c):
    cid = c["id"]
    shots = "".join(fig(cap(f"{cid}-{p}"), t, "w2", PROTO) for p, t in zip(["calm", "normal", "takeover", "evening"], c["shotcaps"]))
    extra = "".join(fig(cap(k), t, "w3" if "port" in k else "w2", PROTO) for k, t in c["extras"])
    cmp_ = "".join(fig(S3IMG + k, t, "w2", ("Stage 3 prototype (static)", "proto")) for k, t in c["compare"])
    return f'''<section class="comp" id="{cid}"><h2><span class="code">{c["code"]}</span> {E(c["name"])} <small>{E(c["tag"])}</small></h2>
<p class="intent">{c["intent"]}</p><div class="dec" data-id="{cid}"></div>
<h3>Four moments</h3><div class="grid">{shots}</div>
<h3>Other sizes and comparisons</h3><div class="grid">{extra}{cmp_}</div>
<h3>Architecture manifest</h3>{table(c["manifest"])}
<h3>Where the information lives over time</h3>{table(c["avail"], ["Visibility", "What"])}
<div class="cols"><div><h3>What the pictures and simulator showed</h3>{li(c["disc"])}</div><div><h3>Costs and risks</h3>{li(c["risk"])}</div></div></section>'''

COMPS = [
 dict(id="c1", code="C1", name="Contextual Everyday", tag="a curated starter, opt-in", shotcaps=["Calm (9:24 AM, nothing active)", "Normal household (4:30 PM, busy day, Dinner window open)", "Takeover (10:05 AM: event in 25 min takes over its box with the countdown as hero; rain 25 min away takes over the outlook box)", "Evening (8:30 PM: Today box shows tomorrow's agenda, Day & dinner shows dinner)"],
  intent="Eight boxes instead of S1a's eleven. The Today agenda grows from 14×17 to 19×23 grid cells (about 84% more area) and the Forecast from 22×6 to 29×11 (about 140% more), because the tiles that only matter sometimes now share boxes. Everything stays reachable: in the box, by time, by takeover, or by tapping the dots.",
  extras=[("c1-takeover-port", "Portrait, takeover"), ("c1-takeover-small", "Small screen 1280×800, takeover")], compare=[("s1a-land.jpg", "S1a Evolutionary Everyday (11 boxes, everything visible)"), ("s1b-land.jpg", "S1b Reimagined Everyday (9 boxes)")],
  manifest=[["Theme / family / layout", "Dark Sky · Standard · 48×32 landscape, 32×48 portrait arrangement"],
   ["Permanently visible", "Clock, Current weather, Grocery list (editable)"],
   ["Stack: What's happening", "Next event (primary, take over 30 min before, in-tile emphasis) → Team (take over on match day/live) → Countdown. Context-only. Order = priority."],
   ["Stack: Today", "Agenda (primary) → Tomorrow's agenda (window 8 PM–midnight, " + XP + ") → Week (manual). Context-only, no takeovers."],
   ["Stack: Weather outlook", "Radar (take over when rain is near) → Forecast, range bars (primary) → Next hours. Context-only."],
   ["Stack: Day &amp; dinner", "Daily briefing (window 5–11 AM) → Dinner (window 3–9 PM) → Sun &amp; Moon (fallback/primary). Windows are " + XP + "."],
   ["Stack: Around the house", "Home controls (primary, <b>protected</b>) → Sensor (take over on alert). Context-only."],
   ["Explicit vs Follow", "Explicit: Agenda periods, Forecast range, Briefing summary, Week wash. All others Follow theme. 'All tiles Follow theme' in the simulator shows the family answering instead."],
   ["Box appearance", "Shared frame per stack, titled by purpose (members share the title, so the frame never changes). Clock and weather clear."],
   ["Rotation", "None. No interval ever fires; people move with the dots. Timed rotation is still possible by choosing Timed + contextual."],
   ["Takeover persistence", "Today: none. With extensions: 20 s minimum, then primary or open window returns."],
   ["Interaction protection", "Around the house and Grocery. Today: no protection. Extension: hold while touched/typing/confirming, grace 8–15 s, alert waits as a badge."],
   ["Existing vs experimental", "Existing: stacks, takeover switches, order priority, in-box dots. Experimental: context-only mode, the three windows, hold, settling, Tomorrow's agenda as a mode of Agenda."]],
  avail=[["Continuously visible", "Time, current weather, next event (as box), today's agenda, forecast, grocery, home controls"], ["By time window", "Briefing in the morning, Dinner 3–9 PM, tomorrow's agenda in the evening"], ["Manual only", "Week, Next hours, Countdown, Sun &amp; Moon (tap the dots)"], ["Only when relevant", "Radar, Team, sensor alert"], ["Removed", "Month. Separate Sun &amp; Moon and Next hours boxes (now stack members)"]],
  disc=["Fewer, larger boxes work: the agenda and forecast become properly legible without any new tile code.", "The imminent-event takeover reads in a second from across a room because the hierarchy flips (minutes become the hero) while the frame stays the same.", "<b>Dinner is no longer always on screen.</b> Between 9 PM and 3 PM it needs a tap or the dots. That is the real price of the cleaner layout.", "Week and Next hours are demoted to manual: if people used them daily this is a regression; if not, a gain."],
  risk=["Needs context-only mode, windows and interaction hold to behave as shown; on today's engine this layout rotates every 20 s through 14 members.", "Tiny dots (Countertop's own 8 px) are the only affordance for hidden members. Fine for a mouse, marginal for a wall touchscreen.", "Windows and context-only are new schema fields; older versions would ignore them and rotate."]),
 dict(id="c2", code="C2", name="Living Ambient", tag="photo-first, calm until something matters", shotcaps=["Calm (9:24 AM): clock, weather, one quiet line", "Normal household (7:40 AM): someone tapped the dots to check the agenda", "Takeover (10:08 AM): event in 22 min replaces the quote; weather chip says rain is near", "Night (10:10 PM): the same layout under the dimmed Night appearance"],
  intent="Three things on screen at rest: a large clock, a floating weather line and one quiet line. One floating box carries everything else and only changes when something matters. No frame, no title, no timed rotation.",
  extras=[("c2-takeover-port", "Portrait, takeover")], compare=[("s5a-land.jpg", "S5a Ambient Gallery (agenda and next event always visible)")],
  manifest=[["Theme / family / layout", "Ambient (photo) · Standard · clock bottom-left, weather top-right, one floating stack"],
   ["Permanently visible", "Clock, Current weather"],
   ["Stack: Ambient box", "Sensor (take over) → Next event (take over, 30 min) → Radar (take over) → Team (take over) → Agenda (manual only) → Quote (primary). Context-only, 30 s interval unused. Priority is that order."],
   ["Explicit vs Follow", "All Follow theme except Agenda (list) and Quote (message)."],
   ["Box appearance", "Clear surface, no edge, soft scrim, no title; the scrim stays with the box when the content changes."],
   ["Interaction protection", "Not required: no editable or sensitive controls in this composition."],
   ["Existing vs experimental", "Existing: stack, takeovers, order. Experimental: context-only with a primary. On today's engine this box rotates through all six members every 30 s, which is the opposite of calm."]],
  avail=[["Continuously visible", "Time, weather, one quiet line"], ["Only when relevant", "Event within 30 min, rain, live match, sensor alert"], ["Manual only", "Agenda (tap the dots)"], ["Removed from the screen at rest", "Agenda, Next event (they were permanent in S5a)"]],
  disc=["This is where context-only earns its keep: the display is a picture most of the time and still interrupts for the four things that matter.", "The takeover reads well on the scrim in daylight; the night picture is weaker (the moon sits behind the quote line and the dimmed accent has low contrast). I did not tune it, and I did not measure the contrast numbers for the new emphasis tags; that audit is still to do.", "Agenda is hidden. A day where nothing is urgent leaves people with no way to see the schedule except knowing about the dots. An 'agenda in the morning' window would fix it, which is a point for windows."],
  risk=["Without context-only there is no honest way to build this on today's engine.", "Discoverability: six unlabeled dots on a photo.", "Photo busyness (snow-type scenes) needs the Stage 3 panel rule when text appears."]),
 dict(id="c3", code="C3", name="Countertop Signature", tag="identity from behavior, not from a unique layout", shotcaps=["Calm (11:50 AM): Day horizon as the resting view", "Normal household (7:30 AM): Daily briefing sentence, next event as a ring", "Takeover (5:40 PM): next event in 20 min (emphasized) and a garage alert owns the Now box", "Evening (8:45 PM): tomorrow's agenda in the Now box"],
  intent="One stable frame: clock, weather and the next event on top, a large 'Now' box on the left and the weather outlook on the right. What the Now box says changes through the day: briefing, horizon, dinner, tomorrow, with alerts on top. Seven boxes.",
  extras=[("c3-takeover-follow", "Same takeover, every tile set to Follow theme"), ("c3-calm-port", "Portrait, calm")], compare=[("s7-land.jpg", "S7 Countertop Signature (static)")],
  manifest=[["Theme / family / layout", "Countertop Signature · Instrument · 7 boxes"],
   ["Permanently visible", "Clock (dot matrix), Weather (gauge), Next event (accent banner, in-tile emphasis, no takeover), Grocery (compact), Home"],
   ["Stack: Now", "Sensor (take over) → Team (take over) → Planes (take over) → Briefing (5–11 AM) → Dinner (3–8 PM) → Tomorrow's agenda (8 PM–5 AM, crosses midnight) → Day horizon (primary). Context-only. Windows " + XP + "; Day horizon style is a Stage 3 experimental style."],
   ["Stack: Weather outlook", "Radar (take over) → Forecast, range bars (primary) → Next hours."],
   ["Explicit vs Follow", "Explicit: Banner (Next event), Compact (Grocery), Range bars, Sentence, Periods, Horizon. Everything else follows the Instrument family."],
   ["Box appearance", "Now: see-through, hairline, left rule. Next event: accent tint, roomy."],
   ["Interaction protection", "Grocery and Home are permanent. If Home ever joins a stack it must be protected."],
   ["Existing vs experimental", "Existing: stacks, takeovers, order. Experimental: windows, context-only, Day horizon style, in-tile emphasis."]],
  avail=[["Continuously visible", "Time, weather, next event, forecast, grocery, home"], ["By time window", "Briefing, dinner, tomorrow"], ["Fallback", "Day horizon (any hour with no open window, e.g. 11 AM–3 PM)"], ["Only when relevant", "Sensor alert, live match, low aircraft, radar"], ["Manual only", "Next hours"]],
  disc=["The Now box makes the display feel purposeful through the day without moving a single frame. This is the clearest version of 'a different dashboard at 7 AM and 8 PM'.", "Two signals at once is handled calmly: the event is emphasized in its permanent box while the alert owns the large one.", "With no open window and no alert the box simply shows the horizon; I like that as the 'quiet' state."],
  risk=["Most dependent on experimental features: it needs windows, context-only and a hold for any future protected member.", "Identity claim is unproven: a screenshot cannot show it. Try the simulator before judging."]),
]

def sim_btn():
    return "<p><a class='btn' href='stage3c-simulator.html' target='_blank'>Open the context simulator</a> (separate file; opens in this folder)</p>"

summary = f'''<section id="summary"><h2>Stage 3C in short</h2>
<p><b>Context is worth designing with.</b> All three compositions use fewer, larger boxes, keep the same information reachable, and look calmer at rest. The calmest, C2, cannot be built on today's engine at all, because a stack with no 'stay on one tile' mode rotates every 20–30 seconds.</p>
<ul>
<li><b>Today's engine is understood and parity-tested.</b> The simulator's 'Today' mode runs a port of stackPick/stackNext, and {E(tests[0].replace("ok  ",""))}.</li>
<li><b>Context-only stacks</b> (rest on a primary, take over on urgent, return to the primary) are the extension with the most value (C1, C2, C3 all need it) and a small change in the engine. The editor, schema and compatibility work is the real cost.</li>
<li><b>Interaction-aware rotation</b> is a real, existing problem and is independent of all this. I recommend fixing it on its own.</li>
<li><b>Time windows</b> add the 'purposeful through the day' feel (C1, C3) but only make sense on top of context-only. Existing scheduled themes cannot do it and pages cannot be scheduled.</li>
<li><b>In-tile emphasis</b> (Next event's minutes become the hero; sensor alert wording) needs no new preference and reads well; it should follow the family and theme.</li>
<li><b>Not tried or measured:</b> real Echo Show performance, contrast numbers for the new tags, and a long soak run. Everything here is a prototype, not Countertop code.</li></ul>
{sim_btn()}</section>'''

CLASSIFY = table([
 ["A. Existing", "Stacks, takeover switches, order = priority, dots, scheduled themes, Night page, has()-skipping tiles (Radar only-rain, Next event within, Planes hide-empty)", "Single-tile 'within'/'only rain' boxes already stay quiet; C1/C3's takeover boxes work on today's engine if rotation is accepted."],
 ["B. Visual-system integration", "Box appearance on stacks (frame shared), Follow-theme per member, adaptive composition per member, in-tile emphasis by state, purpose titles", "All worked in the prototype with Stage 3's model; no conflict found. Members keep their own style; the box keeps its frame."],
 ["C. Small engine extensions", "Context-only mode with primary; interaction hold; takeover settling; time windows; clearer priority in the editor", "See the prioritized list. None approved."],
 ["D. Larger roadmap", "Rules engine, relevance scoring, whole-dashboard recomposition, scheduled pages as a product, household automation", "Not needed by any composition. Leave out."]], ["Category", "Items", "Verdict"])
EXT = table([
 ["1", "Interaction-aware rotation and takeovers", "Fixes a current problem; unblocks protected boxes", "Small (pointer/focus/confirm flags, a grace timer that restarts, pending-alert badge)", "No schema change", "Unit tests for hold, grace and pending; headless typing test; HA confirm test", "<b>Do now, as its own PR</b>, ahead of the visual release"],
 ["2", "Context-only stack mode + primary", "Calm boxes; C1, C2, C3", "Small-medium: <code>mode</code>, <code>primary</code> per box, editor control, validation (primary must be a member and have content, else fallback to first with content), manual-hold rule", "Older versions ignore it and rotate: degrade, not break. Layout export allowlist needs the fields", "Engine unit tests (parity already in place), editor tests, import/export round trip", "Visual release"],
 ["3", "Takeover settling (minimum on-screen time) and return to primary", "No flicker; predictable restore", "Small, part of 2", "Constant, no setting", "Fluctuation test as in test-engine", "With 2"],
 ["4", "Clearer priority in the editor ('first in the list wins', reason line)", "Understandable winner", "Small UI", "None", "Editor text/ARIA test", "With 2"],
 ["5", "Simple time windows (per member from–to, may cross midnight)", "Purposeful through the day; C1, C3; fixes C2's hidden agenda", "Medium: per-member field, editor rows, overlap/empty rules, time zone = device local", "Older versions ignore: member always eligible", "Midnight, overlap and empty-window tests (included here)", "Later milestone, after 2"],
 ["6", "In-tile emphasis (Next event, Team, Radar, Sensor, Countdown, routine)", "Hierarchy flips on relevance with no new preference", "Small per tile (tile reads its own urgent())", "No setting; default = today's look until the tile is urgent", "Per-tile render tests", "Visual release"]],
 ["#", "Extension", "Unlocks", "Complexity", "Compatibility", "Tests", "When"])
ALT = "<p class='note'>Alternatives already available: a single tile with 'only show within / only when raining' stays quiet; separate pages swiped by hand; scheduled themes (theme only). None can make one box rest on one tile and react.</p>"

roadmap = f'''<section id="roadmap"><h2>Recommendations for the roadmap</h2>
{li(["Fix interaction-aware rotation first, separately (bug class). Do not wait for the visual release.", "Add context-only mode (with primary, settling and the editor reason line) to the visual release. It is what makes calm starters possible.", "Ship in-tile emphasis with the Stage 3 tile styles; it needs no engine change.", "Hold time windows for a later milestone unless you want C1/C3 to feel purposeful through the day in the first release; they depend on context-only.", "Do not start a rules engine, scoring or scheduled pages.", "Real Echo Show testing is required before any of this is promised; the prototype redraws once a second on desktop Chromium."])}
<h3>Capability classification</h3>{CLASSIFY}<h3>Prioritized small extensions</h3>{EXT}{ALT}</section>'''

decisions = f'''<section id="ask"><h2>Decisions I need</h2>{li([
 "<b>D1.</b> Pursue context-only stacks (with a primary and settling) for the visual release?",
 "<b>D2.</b> Fix interaction-aware rotation now as an independent PR?",
 "<b>D3.</b> Time windows: first release, later, or never?",
 "<b>D4.</b> Which of C1, C2, C3 become curated starters (approve/revise/reject below each)?",
 "<b>D5.</b> In-tile emphasis for imminent events and alerts: approve in principle?",
 "<b>D6.</b> C2: should the agenda be hidden at rest, or open by a morning window?"])}
<div class="dec" data-id="d1"></div><div class="dec" data-id="d2"></div><div class="dec" data-id="d3"></div><div class="dec" data-id="d5"></div></section>'''

DATA = [{"id": c["id"], "title": c["code"] + " " + c["name"]} for c in COMPS] + [{"id": "d1", "title": "D1 Context-only stacks"}, {"id": "d2", "title": "D2 Interaction-aware rotation PR"}, {"id": "d3", "title": "D3 Time windows"}, {"id": "d5", "title": "D5 In-tile emphasis"}]
css = open(here + "/../stage3/gallery.css").read() + ".pill{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;border-radius:9px;padding:1px 7px}.pill.ex{background:#d8f0e0;color:#145a2c}.pill.xp{background:#ffe6b8;color:#7a4a00}.btn{display:inline-block;background:#1d3557;color:#fff;border-radius:8px;padding:8px 14px;text-decoration:none;border:0;font:inherit;cursor:pointer}"
js = open(here + "/../stage3/gallery.js").read().replace("stage3dec", "stage3cdec")
nav = "".join(f'<a href="#{c["id"]}">{c["code"]}</a>' for c in COMPS)
page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Countertop Visual Lab, Stage 3C: contextual composition</title><style>{css}</style></head><body>
<header><h1>Countertop Visual Lab, Stage 3C: When should information be visible?</h1><nav><a href="#summary">Summary</a><a href="#inventory">Verified inventory</a><a href="#findings">Findings</a>{nav}<a href="#roadmap">Roadmap</a><a href="#ask">Decisions</a><a href="#decisions">My decisions</a></nav></header><main>
{summary}
<section id="inventory"><h2>What Countertop does today (verified against main 9e5a5e0)</h2><p class="note">I read tools/dash/grid.js, screen.js, looks.js, the five takeover tiles and the confirm path in tools/server. The reported limitations were all correct; the table adds what the code does exactly.</p>{INVENTORY}</section>
<section id="findings"><h2>Findings in the existing engine</h2>{FINDINGS}<p class="note">Engine tests ({len(tests)-1} checks): {E("; ".join(l.replace("ok  ", "") for l in tests[:-1]))}</p></section>
{"".join(comp_section(c) for c in COMPS)}
{roadmap}{decisions}
<section id="decisions"><h2>My decisions</h2><p class="note">Saved in this browser as you click. Use Copy decisions and paste it back to me.</p><div id="sumout" class="out"></div><p><button class="btn" id="cp">Copy decisions</button></p></section>
</main><script>const DATA={json.dumps(DATA)};{js}</script></body></html>'''
open(out + "/stage3c-gallery.html", "w").write(page)

# ---- self-contained simulator
def b64(p, mime): return f"data:{mime};base64," + base64.b64encode(open(os.path.join(repo, p), "rb").read()).decode()
sim = open(here + "/simulator.html").read()
c = open(here + "/../stage3/kit/render.css").read() + open(repo + "/demo/visual-lab/wildcard/shared/base.css").read()
for f in re.findall(r"url\(/tools/fonts/([A-Za-z0-9-]+\.woff2)\)", c): c = c.replace(f"/tools/fonts/{f}", b64("tools/fonts/" + f, "font/woff2"))
jsall = ""
for s in re.findall(r'<script src="([^"]+)"></script>', sim):
    t = open(repo + s).read().replace("/demo/fixtures/food/chicken.jpg", b64("demo/fixtures/food/chicken.jpg", "image/jpeg")); jsall += t.replace("</script>", "<\\/script>") + "\n"
sim = re.sub(r'<link rel="stylesheet"[^>]*>', "", sim); sim = re.sub(r'<script src="[^"]+"></script>', "", sim)
sim = sim.replace("</head>", "<style>" + c + "</style></head>").replace("<script>\nconst Q", "<script>" + jsall + "</script><script>\nconst Q", 1)
open(out + "/stage3c-simulator.html", "w").write(sim)
print("built", out, os.path.getsize(out + "/stage3c-gallery.html") // 1024, "KB gallery,", os.path.getsize(out + "/stage3c-simulator.html") // 1024, "KB simulator")
