# Zipzap Skills

Brand spelling (Tim, 10 Dec 2026, must-have): always "Zipzap", one capital Z, never "ZipZap"; folder names are only paths.

Skills for AI assistants (Claude, Codex) that Zipzap builds and publishes to grow its Twitter.
This folder is the public repo `product-design-skills` (https://github.com/kreamulya/product-design-skills, MIT; install: `npx skills add kreamulya/product-design-skills`, or the Claude Code plugin marketplace in `.claude-plugin/`).

The case builder lives separately in `../ZipZap`; nothing here depends on it.
The plan it follows: "Motion Skills Study" (8 Dec 2026), 12 motion skills + `review-motion`. `motion-director` runs first on every motion task; `motion-foundations` comes right after it and routes to the atom skills.

## What a skill is (decided by Dima, 8 Dec 2026)

A skill teaches the philosophy of how an element should move, not an animation template.
The lesson (why this motion, in this order, at this speed) is the product; the agent should be
able to apply it to a component it has never seen. Code files are worked examples of the lesson,
not templates to paste; the one exception is the foundations kit (below). When time is short, spend it on the lesson, the spec and the mistakes list.

- The foundations ship as code (Dima, 11 Dec): `skills/motion-foundations/references/kit.tsx` holds the playground kit's own parts with inline styles (`Mood`, `useKit`, `surface`, `enterSlots`, `Enter`, `SwapText`, `SwapIcon`, `Press`, `useSquash`, `Spinner`), taken from `playground/web/src/Foundations.tsx`. An agent copies it with `tokens.json` and builds from it; it never writes its own text swap, icon swap, press, entrance or surface spring, and never changes a number. Agents rewriting them from prose gave a different quality and a different pace on every screen. When a kit part changes in the playground, change it in `kit.tsx` too.
- How the skills are written (Dima, 10 to 11 Dec): for an agent, not as prose. SKILL.md holds a numbered pass and short rules, one idea each, with the exact number in the rule; the long detail lives in `references/*.md` (navigation, distance-and-swing, masks-and-lists, text-numbers-icons), code in `references/recipes.md`, and "Done when" ends with a found-to-replace table to search the code with. A new correction is first looked up and rewritten where its subject already lives; nothing is appended next to an older version of the same rule. Each skill change is committed, pushed and tested on a fresh agent in the previewer (`playground/web/agent.html`, local: one phone, Mood, Speed).

Platforms: every skill ships the spec, pure CSS and React (Motion). React Native (Reanimated) is
optional: only where the motion really differs on a phone (gestures, finger-driven physics) or for a
fintech hero moment. Planned RN skills: money-sent-confirmation, bottom-sheet, press-feedback, tab-indicator.

## Foundations first (decided by Dima and Tim, 8 Dec 2026)

- Before any template, we write Foundations: the whole philosophy of how we animate things.
  The 12 moments from the study (money-sent, bottom-sheet, ...) are templates built on top later.
- Layers, smallest first (working structure, still being shaped with Dima):
  - Atoms: the raw material: easing, timing, springs, interruptibility, motion personality.
  - Elements: icons, text (appear, replace, morph), groups and stagger, micro-feedback (press, hover, focus).
  - Molecules and organisms: bigger pieces of UI and how they move together.
  - Screen transitions: global, comes later; may also be one of the templates.
- Motion is not one style for every product. Each product has a motion personality (Calm, Balanced, Playful, Quick),
  and the same element moves differently in each. Every foundation says how it changes with personality.
- Animations must be interruptible (how: "Every interactive motion" below).
- Agents tend to miss micro-feedback (press, hover, focus); the foundations treat it as first-class.
- Direction comes before numbers (Dima, 9 Dec 2026): the `motion-director` skill is the first pass of every motion task, run as its own stage (a separate agent where there are several). People often give one static screen, not two states; the director names the input, reconstructs the missing states (given or assumed), picks the kind of motion per change (morph, transition, in-place state change, loop, nothing), finds the one hero and writes a short brief before any code. The morph test: something real is shared, its path is short and clean, the user stays in the same task; otherwise a transition. Worked example from one static frame: Playground, Connectors sheet. A brand mark that changes, or the only thing moving on a still screen, is a hero and gets prominence (Dima, 10 Dec): through detail, by animating its parts (a wordmark leaves letter by letter with the kit's text exit), at the pace its size gives it: hero status makes the motion more interesting, never longer, so a small mark in a corner stays as short as any small element (about 250 to 350 ms in all) and only a screen-filling hero may run past its range; never a mask wiped over it, never a slow ease in and out (it drifts and reads as broken), never one flat fade (it reads as vanishing in one frame). Once per load, never on a repeated action. Worked example: the header `Logo`.
- Research notes on outside sources live in `research/` (git-ignored, private). Published skills never name
  the sources we studied for Foundations; they state the principles in our own words.

## Rules from Dima's reviews (8 to 10 Dec 2026)

These come from Dima reviewing the playground. Each is also written into the foundation skills
(motion-foundations and the atom skills), which are the published source; numbers live in `tokens.json`.

**Before adding a rule** (here or in a skill): search for an existing rule on the same subject.
If one exists, rewrite it in place (and fix its numbers) instead of appending a new bullet; add a new
rule only for a new subject. Remove any rule the new one contradicts. Keep one rule per idea, in the
group it belongs to.

### Personalities (Calm, Balanced, Playful, Quick)

- The four must read clearly different at a glance, through curve, bounce, scale, blur and gaps, not
  only through speed.
- Curve durations stay inside the size ranges in motion-timing in every personality; the personality only
  picks where in the range. Springs take their duration from the spring tokens instead, which run longer:
  a spring spends the end of its time settling.
- Calm: soft and elegant, not slow, and the slowest mood to the eye (Dima, 11 Dec): a long gentle slow-down, so
  every element visibly glides into its place and comes out of the blur. In navigation its surface moves on
  Calm's own curve, not a spring (token `surface.ease` 0.25, 0.6, 0.2, 1 over 450 ms, the curve of Core's Move
  example), and its ceiling is 450 ms, not 400 (token `ceiling`). Judge pace by the time to half of the way,
  not the time to rest: two earlier curves (0.16, 1, 0.3, 1 and 0.4, 0, 0.1, 1) read as Quick or as odd. Long
  end of each range (about 1.2x), bounce 0, almost no scale (0.985), the longest gaps between items (80 ms).
  The playground's own Foundations, Templates and exercises keep their earlier Calm springs and curves (Dima,
  11 Dec: they worked, they only needed more time); only their ceiling follows the token (450 ms, `p.ceiling`).
- Balanced sits between: a gentle settle.
- Quick: no swings (bounce 0), sharp ease-out, short durations (about 0.75x, springs 200/240/320 ms), tiny
  travel; the gaps between items stay readable (50 ms).
- Playful: fast with impact, never slow (about 0.85x, springs 260/340/440 ms, a sharp-start curve), springy
  (bounce 0.45 / 0.35 / 0.28), deep press (0.93), big entrance scale (0.88), arcs and squash. Playful always
  swings: everything that moves, scales or resizes lands with an overshoot, including a popover's, modal's or
  toast's size. Entrances also squash and stretch: they arrive wide and flat and wobble tall, on scaleX and
  scaleY springs that run out of phase (kit `p.squash`, layered on the element's own scale). A Playful element
  that lands flat or drags is a bug. It swings at its base bounce whatever started it (a button or a gesture);
  never lower "to be safe". A flick may add a little on top. Flat only: opacity, color, blur, exits, money,
  errors, and whatever moves because something else changed (below).
- Distance is relative, never a pixel number picked by eye. A single element that arrives or leaves on its own
  (a toast, a card, a chat bubble) travels a share of its own size along the axis it moves on,
  clamped (token `travel`: ratio, min, max; kit `p.travelFor(size)`, `useEntranceTravel` measures before the
  first paint), so a big section still visibly arrives and a chip does not fly. Not relative:
  - a group that arrives or moves together (list rows, staggered items, tiles, the units of a page as it opens): one
    shared distance (`travel.group`), never measured per member, even when heights differ; per-member travel
    lands the taller ones later and the group arrives out of phase;
  - a series that replaces itself in one place (onboarding steps, tab screens): one distance for the whole
    series, so every step feels the same, taken from the size of what it swaps (a whole screen travels the
    ceiling, a chip much less);
  - text: `textTravel`, in proportion to the type size, never to its box;
  - anything on a track (knob, selection pill, indicator) or under a finger (drag, swipe): the distance is the
    track's or the finger's, not a choice;
  - measure once, when the element mounts: never re-measure mid-move or from a parent's size.
- The swing is relative too. A spring's overshoot is a share of the distance, so it shrinks with the move; a
  squash or pop is a share of the element's size. Very small elements (checkbox, radio, icon, under about
  24 px) take a smaller share than a toggle knob: a checkbox pops about 1.08, a knob stretches about 1.2.
- The swing belongs to the cause, not to what follows it. When a group moves together because of one change
  (a stack fanning out or folding, neighbours making room, rows reflowing, a number recentering), every member
  moves flat on the same spring (kit `p.follow`), so they arrive as one. Members swinging on their own, each
  over a different distance or delay, land out of phase and read as clumsy. The swing goes only into the item
  that caused the change (the new toast, the added row, the typed digit) or into one shared shape (the whole
  stack stretching).
- Never let anything overlap mid-motion, and never empty a box before it closes. Content that fills opening room
  (an unfolding group, an expanding row) shows only the room already open: mask it on the same spring that moves the
  neighbours away, never show it at once over a neighbour still on its way. Folding is the reverse; the contents stay
  until the edge reaches them, no fade on the whole block.
- The main element first, the rest after it. In any group with a main element (a stack of cards, a hero with
  things behind it, a primary card with satellites), the main one appears first and the others come out from
  behind it, one after another. Never build back to front: a back layer seen alone, before the thing it sits
  behind, is a meaningless shape (thin strips instead of cards).
- First decide whether a mask is needed at all. An element in its own container (a card, a filled row, a chip,
  anything with a surface) needs none: it appears by itself (fade, small scale) one layer below its neighbours,
  whose surfaces cover whatever is not in its room yet. A mask is only for content with no surface of its own
  (bare text, icons, rows on the page background), which would otherwise show over its neighbours. Kit `ListRow`
  `mask={false}` (Foundations List, Drag, the Instant save template).
- Never, anywhere, show an element cut by a hard edge. A mask, when one is needed, always has a soft gradient edge,
  and what it reveals fades in with it (items slide into the fade, or fade one by one on a small stagger that follows the edge).
- Lists. A leaving item (card, row) is never masked and never slid over: it fades and shrinks a little in
  place, keeping its room, then its room closes (its height shrinks to 0 on the follow spring). An added item opens its
  own room (its height grows on the spring that pushes the others) and fades and settles in as that room opens,
  from the first frame: under its neighbours if it has its own surface, otherwise behind the soft edge of its room: never an empty gap first, never a row over a neighbour. Rows
  move only through real height, never a layout animation on the list (a layout re-measure mid-growth makes the
  list jerk when a row re-renders, e.g. Saving to Saved). Row spacing lives inside the measured box. Kit `ListRow`.
  A swipe-away list keeps its count: the swiped row closes its room while a new one opens on top, at once.
  The whole row is the tap target (a task row checks from anywhere on it, not only on its circle).
- Morphing: when an element changes state, whatever both states share is kept and moved, never removed and
  redrawn; only what is new appears and only what is gone leaves. An icon button that gains a label: the button
  widens, the icon swaps in place and slides aside, the label fades into the room it opened. A row that opens
  into a card: the avatar grows and moves, the title grows into the heading, both on one spring (layout), and the
  new details fade in once there is room. Kit `MorphDemo` (Foundations, Morphing); the Save card button uses it.
  Keep-and-move only pays when the path is short and clean. If kept pieces would slide over other text or
  travel far across the screen (words flying into a heading, a close button crossing the screen diagonally),
  let them leave and the new ones appear on their own instead; on a busy screen keep only the containers and
  morph what is inside them. Any morph is a passage, not a moment to watch. An element morph in place (a row
  into a card, a button gaining a label) runs one step quicker than an ordinary move of its size (the small
  spring where a move would take the medium one). A screen or view morph (a sheet growing into a full screen,
  a list turning into cards) is navigation and takes the `surface` token like every other surface move. New text on a line a kept element still passes through waits until it has
  landed, and fades in place. Worked example: the Playground tab (`src/Exercise.tsx`).
- A spring overshoots only where there is room. A surface that ends edge to edge (a sheet growing into a full
  screen, a panel filling its container) has none: its size and position move at bounce 0, in Playful too, or the
  swing pulls its edge back inside and shows a strip of what is behind it; the swing goes into its content.
  Where there is no room, the swing goes into the shape, and only
  along the axis the element moves on. A knob or pill lives inside a container (track, bar); squashing it on the
  other axis pushes it out of that container, which looks broken:
  - toggle knob: a capsule (radius half its height); position at bounce 0, shape by its width around its center,
    never scaleX (a scaled circle turns into an oval); each personality travels its own way: Calm one soft
    glide, Balanced a spring with a slight stretch, Playful a clear but small swing (about 1.2x long, 0.92x
    landing, settle in about 360 ms; more reads as jelly), Quick a short flat snap. Track color fades at the same pace;
  - selection pill: squashes as it lands, wider then back, along the bar only and on the fill only, small enough to
    stay inside the bar's padding;
  - checkbox: a short scale pop when checked.

### Every interactive motion

- First, the audit (Dima, 9 Dec): before animating any screen or answering any review, walk the whole screen and
  list every element that can change (appears, leaves, moves, resizes, swaps content, changes state such as
  enabled / selected / valid / loading, or loops while waiting). Decide for each one: animate how, or instant and
  why (frequency rule). Build the whole list, not only the item named in the request, and report it. Anything
  that changes in one frame without a reason is a bug: a cleared list, an enabled button, an old screen.

- Review it slowed down (0.25x) and spam-test it (click many times without stopping) before calling it
  done. It must never jump, restart from scratch or end in a wrong state.
  - Keyframes on user-controlled state start from the live value (`[null, peak, end]`).
  - A swap (two states of one slot: icon, word, digit) overlaps in one grid cell, never `popLayout`. `popLayout`
    is only for an item added to or removed from a row, so its neighbours slide (a new digit, an icon joining a label).
  - Anything with an entrance mounts with it: never render first and add `initial` later (Motion ignores it).
  - Measure the first and the last frame of every move, in both directions (open and back, enter and leave):
    position, size and corner radius must start exactly where the element was and end exactly where it stays.
    A corner radius on something that resizes is animated as a value on the same timing as the size, never set
    as a plain style (it jumps on the first frame of the way back). An edge-anchored surface (sheet, toast) exits by its own size off its edge, not
    a fixed distance, and a dim or backdrop fades on the sheet's timing, not faster.
  - Play every change backwards as well (open then back, next then previous). Whatever appeared on the way in
    leaves visibly on the way back: its entrance reversed (a card that slid out from behind an icon slides back
    behind it and only then fades), or a fast fade. Nothing that had an entrance may vanish in one frame.
  - A one-shot sequence must survive re-renders: drive it from motion values started once in an effect, not from declarative `animate` props with delays. A re-render in the middle (a scroll spy, a context change) can leave a declarative sequence half done: the header logo once ended with its letters visible over the name. Test: trigger a re-render (switch tab, scroll) while it plays.
  - Layout animations measure in screen pixels. Inside a scaled container the scale must be a Motion value on a
    `layoutRoot` (the `Phone` frame does this), or every morph jumps on its first and last frame. Shared-layout
    (`layoutId`) pills still start from the wrong spot there: a selection pill is one element that reads its
    place from the tab (`offsetLeft`, `offsetWidth`) and moves on motion values (kit `GlidePill`).
  - Also interrupt it at about 30 and 70 percent: close while opening, Escape mid-open (focus returns to the
    trigger), switch to a third tab before the second settles. State changes on the click, never on animation end
    (only the old content may be swapped out once its fast fade has finished);
    a closing overlay stops catching clicks at once; stale timers are cancelled on every change.
  - A child never outlives its parent. When a surface leaves because of the user (a popover, sheet, menu or screen closes), everything it owns that is still on screen or still moving (a picture flying back to its thumbnail, a tooltip, a toast it raised, anything in a portal) leaves with it, on the parent's exit timing: one fast fade in place, and it stops catching clicks at once. Nothing keeps travelling to a place that is no longer there. Test: start a child's animation, close the parent at about 30 percent of it (Playground Brief: shrink the enlarged reference, close the popover mid-way).

### Press, hover, selection

- Buttons and menu items give color feedback on press as well as scale: a tint that comes in at once
  (about 50 ms) and fades out slowly after release (350 to 400 ms), so rapid clicks build on it instead of
  blinking. On buttons it is a tint layer driven by the same press gesture as the scale, not a CSS
  `:active` swap. A release always finishes the press first (tint to full, scale to its depth, from the live
  values) and then lets go: a trackpad tap is a press and a release a few ms apart, and would otherwise show
  nothing. Write press styles after hover styles.
- Tabs are not buttons: no press background. The moving pill (plus label color) is their feedback.
- A selection indicator (tab pill, menu hover highlight) is one object that glides to the new item
  (appears in place the first time) and always sits under every label, including the one it is leaving.
- Menu items have `cursor: pointer`.
- On a light surface hover goes a step darker than rest, never lighter: a lighter fill melts into the
  background and the control seems to disappear under the pointer.
- A trigger stays highlighted for as long as what it opened is open (menu, popover, modal): it shows where the
  panel came from. Never drop its background while the panel is up.

### Text

- Headings and blocks appear by line, never word by word, with the `reveal` token (travel, duration,
  curve, gap between lines). Calm has its own curve, not just more time: each line moves about 680 ms on a
  slow-down ease (cubic-bezier(0.2, 0.6, 0, 1)) with short gaps (about 90 ms), so lines overlap and glide
  in together. Travel is a share of the type size (at a 26 px heading: Calm 18 px, Balanced 10, Playful 12,
  Quick 4); Calm's text reveal is the one place Calm travels further than the others, because it glides.
- Changing text: only the changed part moves, on y with opacity and blur; its box resizes smoothly. Never
  clip a visible glyph with an overflow mask.
- Text travels little (`textTravel`, a few px; headings about twice; word roll in proportion to type size).
  The swing comes from the spring, not from a long trip; letters and digits cap bounce at 0.35
  (`textSpring`), since a big bounce makes glyphs jitter.
- Replaced text rises as one piece: the old leaves upward, the new comes from below, forward and back alike
  (`SwapText` in the skill kit, `SwapWord` in the playground). The letter roll (old letters leave upward one
  after another, new ones come from below, a third of the stagger apart; `SwapText roll`, `RollingWord`) is
  only for a heading that changes outside navigation (Dima, 11 Dec): in navigation headings swap as one
  piece. Never a home-made fade.
- Typing: small everyday fields (name, note, search) never animate typed letters. Big hero fields (an amount)
  animate each new character: it rises with blur and a small scale, the rest slides over. The real input
  keeps caret and selection; a transparent input sits over the animated overlay.

### Numbers

- Discrete changes (adding $320) roll like a drum in the direction of change, the changed digits a small gap
  apart (half a stagger, left to right; kit `useRollDelays`), never all in one frame. When a digit is added or
  removed, the rest of the number and the currency sign slide to their new place; nothing jumps. No separate
  "+$250" chip next to a balance that already rolls.
- Counters (many values fast, like 0 to 12,480) animate nothing per digit: only the characters change, on
  tabular figures. When the digit count changes, the whole number slides on X to stay centered.
- Typed amounts keep identity on the typed digits, not the formatted string: typing 0 adds one 0, the rest
  slides. A new digit grows from its bottom-left corner (the corner touching the digit before it), never from
  its center, so it never seems to come out from under a neighbour. Grouping commas never slide across digits:
  when the grouping shifts, the old comma fades out and a new one fades in at its spot; only Playful keeps one
  comma that hops to its new place in an arc below the baseline, under the digits (kit `AmountChars`).
- A big amount never spills out: past the available width it shrinks to fit with an eased scale, centered.

### Blur

- Blur on enter and on swaps is part of the look: on text, icons and numbers. On text it is in em
  (blur token x 0.018 em), in proportion to the type size; icons keep the px token. None on buttons and toasts.

### Surfaces

- Always: everything a trigger opens (menu, popover, select, tooltip, a dialog from a button) animates from its
  trigger, never from its center: transform origin on the side or corner that touches the trigger (a tooltip
  above an icon: bottom; a menu below a right-aligned button: top right). Toasts and sheets from their edge.
- Popovers and menus: a small scale plus a gentle clip-path resize (10 to 20
  percent), so the text never visibly shrinks; about 200 ms (Playful: the size overshoots and the panel squashes as it lands). They
  close faster and simpler: one fade with a slight shrink, no clip, no per-item motion.
- Navigation comes before morph or transition (Dima, 11 Dec): the director first asks of every change whether it is a moment of navigation. If the user tapped to get somewhere (next step, next screen, a sheet or modal opening or closing, another tab or view), they want to be there, not to watch a nice animation; it is navigation whichever kind it turns out to be. Navigation is at rest within 400 ms of the tap (Calm 450; token `ceiling`), counted to rest: everything within 1 px of its end, the spring's settling tail, the entrances of new elements and the hero included. A spring's duration is not its rest, so the `small`, `medium` and `large` spring tokens are never used for navigation. Every surface move uses one token, `surface` (Calm a 450 ms curve, Balanced 240 ms bounce 0.1, Playful 220 / 0.2, Quick 160 / 0; at rest in at most 400, 270, 345, 265 ms over a full screen): a sheet or modal opening and closing, a sheet growing a step, a sheet morphing into a screen, the same forward and back (a surface leaving the screen closes at bounce 0), so a surface always moves at one pace in a product; a sheet that opens slower than it grows is a bug. New elements, the hero among them, take one queue (`enterSlots`: first at `enterAfter` 0.3 of the surface's duration, then a stagger apart, each lasting its `enter` duration or what is left until the ceiling, opacity over 0.7 of that time and blur over all of it so the element comes out of the blur, never under 180 ms, gaps halved as often as needed; lines of one item share a slot; reading order, the opening edge's order only where room does not exist yet; position on a spring of 0.75 of that time, bounce at most 0.3); nothing waits for the surface to land. Playful squash is never used inside navigation (it wobbles past 400 ms).
- Every new element enters on its own, visibly (Dima, 10 Dec, after the fresh-agent renders): it mounts at opacity 0 and arrives with opacity, blur, travel and scale together, from the `enter` token (travel Calm 22 px, Balanced 20, Playful 24, Quick 10: with 10 to 12 px the element reached its place before it was visible, about 3 px of movement left at 60% opacity, so text seemed to have no travel (Dima, 11 Dec); check the px still to go at 60% opacity, at least half the travel; opacity and blur over 420, 300, 260, 180 ms; position and scale on the small spring; several one stagger apart, in reading order). A mask, an edge or a neighbour uncovering it is not an entrance. Its exit fades from the frame of the tap (`exitFactor` of the time, `exitTravel` of the distance), never a hold and then a blink. Only content of a surface arriving as a whole rides in with it. The audit is a table (element; kept, replaced, new or gone; entrance or exit; why).
- Page and screen changes: the old page only fades out, fast (about 80 to 110 ms); the new page never moves as a whole. It is navigation (the rule above): the fade, the gaps and the move fit the 400 ms ceiling together; when they do not, shorten the gaps first. A morph never changes the design to pass its test (a piece that only moves cleanly in a different layer order is replaced, and the question goes to the designer); under reduced motion a size change cross-fades, never jumps. Worked example: the Tab bar template.
  It reveals once, on open, by big units (a section of text, a whole grid of tiles), never line by line or tile
  by tile: the units on the first screen
  cascade one stagger gap apart through one queue (kit `Reveal`). Every unit uses the same motion whatever it
  holds, and its content arrives with it: components skip their own mount entrance on open themselves (never
  block it from outside, that freezes loops). Anything
  below the fold is simply there: scrolling never triggers appear animations.
- Tooltips: one per group. The first waits about 250 ms; moving to a neighbour never closes it, the same
  tooltip glides over and swaps its text. It closes after the pointer has left the group for about 120 ms.
- Toasts stack: each trigger adds a toast, older ones tuck behind (smaller, offset, under a white veil rather
  than transparent), and the stack fans out on hover; the gaps keep the hover and timers pause. No blur.
  The fan-out is one motion: a single spread value drives every toast's offset and size, so all arrive in
  phase; never a scale on the whole list (it stretches the text). Calm, Balanced, Quick: no bounce. Playful: the
  new toast pops in (swing, squash); the spread swings a little past full as it fans out and folds back flat.
- Dragged things are never clipped by their own container; only the tile or screen edge clips them.
- Loaders differ per personality (token `loader`: time per turn + curve): Calm 1.1 s, Balanced 800 ms, Quick
  450 ms, all linear; Playful 650 ms, eased in and out of each turn, so it whips round and rests a beat. The
  pause comes only from the curve. One kit `Spinner` reads the token. Loops (loaders, thinking dots) start
  imperatively on mount, never as a declarative mount animation: an AnimatePresence with initial={false} around
  them (an icon swap) would freeze them on their last frame.

### Icons

- Lucide, outline (filled glyphs lose their inner lines); only play and pause are filled.
- Three kinds of icon change: unrelated icons cross-fade in one cell (scale + blur); related icons morph from
  shared strokes (unused ones shrink to a hidden center point), like the menu to close icon; the same shape at
  another angle (arrow, chevron, plus to close) rotates the shortest way, never morphs its points. Rotation
  and morph bounce cap at 0.35. Review by cycling through every pair.

## Layout

- `skills/<skill-name>/SKILL.md`: one flat folder per skill (install tools look here).
  - `references/spec.json`: the motion as numbers, the source of truth.
  - `references/pure.css`, `references/react.tsx` (Motion, `motion/react`); `references/react-native.tsx` (Reanimated 4) only when `platforms` lists react-native.
- `skills/motion-foundations/references/tokens.json`: shared durations and easings, the `press` token (scale in 100 ms, tint in 50 and out 380 ms, release on the small spring, tint depth 9% black / 20% white), plus per personality (calm, balanced, playful, quick): springs, press/enter scale, travel, textTravel, reveal, stagger, blur and loader. Components never invent numbers.
- Foundations skills (`metadata.role: foundation`) use the section order: Use when / not when, The lesson, Rules, Personality, Before and after, Done when, Common mistakes, Example prompts. No spec.json and no inspired-by credit (the "Made by Zipzap" footer stays).
- `sections/<section>.json`: which skills belong to a section, in order; `sections/motion.json` has `foundations` (direction, philosophy and atoms first) and `templates` (the 12 moments).
- `sources/<section>.md`: every reference: link, maker, date, one-line lesson.
- `scripts/spec-to-code.mjs`: spec.json to CSS / Motion / Reanimated values.
- `scripts/validate.mjs`: the spec check. Run `node scripts/validate.mjs` before calling a skill done.
- `playground/web/`: Vite app with three top tabs, Core, Showcase and Playground (exercises as tiles like the Showcase, data `EXERCISES` in `src/Exercise.tsx`, each with its audit in a comment and a Brief button in the tile head: a popover with the task in one plain sentence and the reference frames Dima supplied (`public/refs/`, shown as given, at his request) and, under them, a credit to the app they come from (its icon, name and a link; icons in `public/credits/`), nothing else, data `BRIEFS`; text 18 px, labels 14 px, references two in a row (a third goes below, on the left), and a click on a reference enlarges it in place: it grows from its thumbnail to the middle of the window over a dim and goes back into it on close, never a new tab; the Mood dropdown shows here too): logo left (the Zipzap bolt, then the lowercase wordmark and "/motion-skill" on one line; the bolt is 22 px tall, the word is drawn at the bolt's scale with the logo's own gap, and the name is "/motion-skill" with a slash, a step smaller and lighter than the word (15 px, weight 500) on the word's baseline; the page opens on the full logo and after about 1.6 s the word "zipzap" leaves letter by letter like a `RollingWord` exit, every letter read from one clock motion value so a re-render cannot break it (last letter first, each rising a few px with a fade and a blur, 180 ms, half a stagger apart, about 330 ms for the word in Balanced) while "/motion-skill" follows to the bolt on the follow spring two steps behind, never over a visible letter; no mask, no clip, once per load; `Logo` in App.tsx, the file `public/zipzap-logo.svg` stays as the source), tabs centered, on the right a Mood dropdown (Showcase and Playground, not Core), a Speed button that steps 1x, 0.5x, 0.25x, and last a GitHub link with the repo's star count (Dima, 11 Dec; `GitHubStars` in App.tsx: the GitHub logo (quiet, at 60% opacity) and the number, nothing else: no word, no star icon, no divider; the number read once per load from GitHub's public API and faded in, width reserved so the bar never shifts; opens the repo in a new tab); no per-tile speed switch. Showcase has a side nav floating over the left margin (the page stays centered in the window; showcase content up to 1040 px): two groups, Foundations and Templates; each label folds and unfolds its group (chevron turns, groups below slide on a layout animation, the list is masked on the same spring, with a soft gradient edge and no opacity, so it never shows over them), and its tile titles sit indented to the right of a thin guide line that starts under the label; one gliding highlight marks the tile in view (scroll spy, held still while a click's smooth scroll runs) and a click scrolls to the tile, switching section first if needed. Showcase is one scrolling page: Foundations, then Templates below it. The tile lists are data (`FOUNDATION_TILES`, `TEMPLATE_TILES`), shared by the page and the nav. Page titles scroll with the page (not sticky) and every page's content starts at the same height. Look (Dima, 9 Dec): white page, Inter, text #202020 / #646464 / #8d8d8d, page titles 36 px, h2 24, h3 18 (semibold), body 16 px; Core example cards are wider (up to 960 px) than the 640 px text column, demos in #f9f9f9 cards with radius 20 and no border or shadow; surfaces on those cards are white with a hairline. Foundations and Templates tiles: title only (regular weight, no description), two per row, at least 440 px tall. A template opens on the state it is about (the Empty state template starts empty). Templates are bigger: each is a full phone screen in the shared `Phone` frame (`src/templates/phone.tsx`, real proportions 402 x 874, status bar, no home indicator: Dima removed it on 10 Dec, `--ph-bottom` 16 is only the bottom inset; a floating sheet has the same inset below as on its sides), light, minimal, fully rounded buttons, no real apps or crypto. All fake UI on phone screens comes from one small kit, `src/templates/kit.css` (Dima, 10 Dec): variables on `.ph` for ink (`--k-ink`, `-2`, `-3`), the one grey fill (`--k-fill`, `--k-fill-2`, `--k-line`), text sizes (`--k-title` 32, `--k-nav` 17, `--k-row` 17, `--k-sub` 14.5, `--k-body` 16), controls (`--k-btn` 56 for the main pill, `--k-btn-sm` 34, `--k-round` 44, `--k-fab` 58, `--k-circle` 46 with a `--k-icon` 22 icon, `--k-field` 52), radii (`--k-r-card` 24, `--k-r-row` 20, `--k-r-field` 16) and `--k-pad` 20 side padding, and one spacing scale (`--s-1` 4, `--s-2` 8, `--s-3` 12, `--s-4` 16, `--s-5` 20, `--s-6` 24, `--s-8` 32, `--s-10` 40, `--s-12` 48) where the step is chosen by proximity: 4 between two lines of one item, 8 between parts of one control, 12 between an icon and its text or siblings in a tight set, 16 inside a card or between a title and its explanation, 24 between groups, 32 between sections, 40 to 48 around a hero; every gap, margin and padding in a template stylesheet is one of these variables. Its header comment lists every element and what it is for. On a confirmation screen the thing being confirmed is the biggest element (Money sent: the amount at 44 px, who it went to as a quiet line under it, no filler line about timing, Done as the primary button). A white panel on a grey screen has no ring or shadow, like the white round buttons beside it; a day label inside it is quiet (15 px, tertiary ink). A template stylesheet never picks its own grey, button height or text size: it takes them from the kit, and a new kind of element is added to the kit first. A left-aligned screen title starts 48 px under the status bar on every screen. Chat text (a message bubble, an assistant's answer) is reading text at `--k-row` 17 px, its status and step lines 15 px; only what is typed in the composer is 16. In Onboarding steps the step dots sit right above the button, and the big mark is at 70% opacity. Phone text has three weights and nothing else (variables in kit.css): `--w-heading` 600 for screen, sheet and nav titles and big amounts (the AI thinking heading is the model), `--w-strong` 500 for row titles, labels and buttons, `--w-body` 400 for the rest; never 700 or the browser's bold. Rows are sized to read at the 0.75 scale: list rows about 70 px with 17 px titles, 14.5 px second lines and 46 px icon circles whose 22 px icons sit at 60% opacity; task titles 18 px. Fake content must be honest: under a day label (Today, Yesterday, Monday) a row's second line is only the time, never the day again and never the payment method ("Card", "Transfer"). A choice card (Bottom sheet) is an outline with no fill, 16 to 18 px padding, radius 20, 17 px title over a 15 px grey line; unpicked it has a light ring and a light radio ring, picked the card ring turns dark and the radio ring gets thicker (2 px). The template once called Optimistic list is titled Instant save. Edges are shadows, never CSS borders, on every element in Foundations and Templates (Dima, 10 Dec): a 0-blur ring outside the box, so it blends with the element's own shadow; dividers are inset shadows. Four levels as CSS variables in stage.css: `--ring` (the hairline alone, black at 6%), `--surface` (hairline plus a 1 to 2 px lift: buttons, inputs, cards, rows), `--control` (an empty checkbox or radio: a darker ring, black at 16%, because it is white and often lies on a white screen where the 6% hairline disappears) and `--float` (hairline at 5% plus three soft layers, each further out, more blurred and fainter: about 0 1px 2px at 4%, 0 4px 10px at 3%, 0 12px 28px at 2%; toasts, popovers, sheets, floating buttons), never strong enough to look dirty; a checked control is filled #202020 with a ring of the same colour, a focused input gets a darker ring plus a wide pale one. The look of the elements follows a quiet UI kit Dima picked as the base (its principles, not its pixels or its blue): small radii (buttons and inputs 10 px, 36 px tall), white surfaces, grey fills at about 5% black for tracks and quiet buttons. Buttons are white surfaces by default (`PressButton` defaults to `secondary`); the black primary is for the one main action: in Foundations only the button a demo is about (Pay in Buttons, Continue in Text replaces, Show toast; Dima, 10 Dec), everything else there stays white, and in Templates the one main action of a phone screen (Next, Open sheet, Save card, Send, the add buttons; Dima, 10 Dec); toasts are white in Foundations too; no big dark blurred shadows anywhere, the phone itself has only a hairline. Nested corners are concentric: an inner radius is the outer one minus the gap between them (a sheet 8 px inside the 56 px phone has 48), and a surface that fills the phone takes the phone's radius, never square corners. The status bar is a current phone's (time in the left ear, signal / wifi / battery in the right ear, and no camera island drawn between them (Dima removed it on 10 Dec); --ph-top 62). Greys are neutral everywhere (equal R, G, B), never bluish. The layered sheet steps back over light grey, not black, with the stepped-back screen clear of the status bar. Black and white only: a black primary button for the screen's main action, grey icon circles and quiet grey secondary actions; colour only where it carries meaning (an error, a gain or loss chip). Phones are laid out at the real 402 x 874 and scaled down as a whole (`PHONE_SCALE` 0.75 in phone.tsx, a Motion `scale` on a `layoutRoot`, never a narrower responsive layout), so text keeps its proportion to the screen; drag code divides pointer movement by `PHONE_SCALE`; nothing in a template (sheets, demo controls) pushes the phone. Press feedback lives in Foundations only. No decorative extras (bylines, dates, captions). The playground itself follows the rules, in Balanced: top tabs are one gliding pill (kit `PillTabs`, built on `GlidePill`), the Mood menu follows the popover rules (kit `MoodMenu`), pages switch with a fast fade out and the new page's sections and tiles on the first screen reveal through one queue (kit `Reveal`, `RevealProvider`: rise on a spring, fade, blur clearing, one stagger gap apart), always in Balanced whatever mood the demos are set to; nothing reveals on scroll; the Mood dropdown fades in and out with the page (it is not on Core), Play is the kit `PressButton`. Core (`src/Core.tsx`, the default tab; it was called Docs): titled "Motion that fits the brand". A short story first: most motion skills for AI animate every product the same way, motion is a brand attribute like color and type, so this skill fits timing, easing and springs to the mood of the brand. Right under that introduction sits the install command in a field that copies it (Dima, 11 Dec; `InstallField` in Core.tsx: a white surface as wide as the text column, 56 px tall, the command `npx skills add kreamulya/product-design-skills` in a monospace face in plain ink, a copy icon on the right that swaps to a check for two seconds with the kit's icon swap; the whole field is the button). Then the four moods, each with a text on which brands it suits and how its easing and spring carry that, and a card (text-column width) with one curve: how a typical move in that mood goes from start to end (its medium spring, sampled from Motion's own spring, one shared time axis); no labels, no numbers, no Play; the start and end lines sit the same distance from the card's bottom and top. To the right of the curve one grey dot rides that same spring up and down between the two lines in a loop, with a rest at each end, so the mood is seen moving. Then "Same action, four moods": the same plain actions on mid-grey squares (#7c7c7c, 72 px, no shadow), played by all four moods; every example card is wider than the text (up to 960 px) and the same height (560 px), Play floats in the top right corner and pushes nothing; it is a round black button with one filled triangle that turns a third of a turn on each press, on the spring (rotation bounce capped at 0.35), and lands looking as it started: move in rows with the label on the left and the squares starting and ending on the text column's edges, resize and group in rows with the content in the true center, appear, press and loader as four columns with the label 32 px above its square; appear travels further than the product rule would give (two and a half times the mood's longest travel) so the difference shows. Last, "Under the hood": the decisions that keep motion consistent, five blocks: tokens, morph duration ceiling, size sets prominence (each with a table as wide as the text column, scrolling sideways inside its card when it needs more room, its first column pinned with a soft gradient on its right edge, never a hard cut; numbers read from tokens.json), morph vs transition (explains the two in plain words before the director uses them, then plays the same change, a list to one of its items, both ways in two wireframe phones on one Play) and the director (two tabs at the top, centered, each a decision map: two wireframe screens in a phone's proportions on top, a line from under each that join into one, which runs down through the three questions of the morph test, worded for a reader who does not know the terms (same elements on both screens; can they move there without crossing anything; same task), every yes going on down to Morph and every no leaving right to a Transition pill on that row. It must stay quiet (Dima, 10 Dec): questions are white pills as wide as their text with generous side padding and nothing but the question, results pale grey pills, yes and no round dots on the line (green and red on the example's route, pale off it), every line stops a few px short of the pill or dot it leads to, no icons, no captions in the nodes or under the map; the result the route reaches turns black and what it never reaches is dimmed). Core spacing follows proximity: a heading, its text and its card are one group and sit close (card 24 to 28 px under its text); groups stand far apart (104 px before a block, 136 px before a new part, 64 px between a part's intro and its first block). Texts here explain the reasoning in plain words (what the problem is, a concrete example, what the skill does), never pretty one-liners (Dima, 9 Dec). The article has the same side nav as the Showcase (groups: Introduction, The four moods, Examples, Under the hood) (`CORE_NAV` in Core.tsx; blocks carry `data-tile="<group>/<item>"`; hidden under 1120 px, and the wide cards stop short of it). Then the Showcase, one page with two sections of live UI (no docs): Foundations (single elements, `src/Foundations.tsx`, which also exports the shared kit) and Templates (the product moments, `src/Templates.tsx` + `src/templates/`). Run it with the `playground-web` launch config, port 5179. Deployed as a static build to https://zipzap-motion-playground.vercel.app (build, then deploy `dist`; a Vercel-side build fails because the code imports `../../skills`).
- Files and READMEs are in English; replies to Dima follow the language he writes in.

## Rules for every skill

- Fixed section order: frontmatter, `# Title`, "The feel" line, Use when / not when, The lesson, Spec, Code, Reduced motion, Done when, Common mistakes, Example prompts, credit footer.
- Under 200 lines. Animate transform and opacity, plus blur and clip-path where the rules ask; never layout properties (width, height, top, margin). Exceptions, each where a rule asks for it: a measured width on word swaps, a list row's height opening and closing its room, a knob's width for its stretch, a selection pill's width when tabs differ in width. A morph moves layout through transforms (FLIP), not by animating the properties.
- "The lesson" is at least 40 words and says why the motion works, in terms that carry to other components.
- Frontmatter `metadata` has section, platforms, `inspired-by` (name + link) and `adaptation` (new component, same motion / same component, new motion / new context / combined). "Same component, same motion" is not allowed.
- Take the principle, never the pixels: no copied code, screens, icons, logos or real app names. One exception (Tim, 10 Dec 2026): a Playground Brief shows the reference frames it was given and credits their app by name, icon and link; our own UI still copies nothing from them.
- No client names or client screens anywhere in this repo, loops or credits. Client pieces live in our portfolio files only.
- Springs are written as duration + bounce everywhere, never stiffness/damping.

## Handoff

Entries go in `~/Documents/ChatGPT/_shared/handoffs/zipzap-skills.md` (Done / State / Next / Open questions, newest first).
