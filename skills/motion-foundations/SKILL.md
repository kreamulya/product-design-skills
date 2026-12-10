---
name: motion-foundations
description: The philosophy of how product UI should move, and whether it should move at all - the frequency rule, the personality dial (calm, balanced, playful, quick), interruptibility, reduced motion, and the numbers every other motion skill uses. Use right after motion-director whenever a user asks to animate, add a transition or micro-interaction, make an interface feel smoother, more polished, more alive or more premium, or choose a duration, easing or spring, in CSS, React, React Native or SwiftUI.
license: MIT
metadata:
  author: Zipzap (zipzap.design)
  version: "1.0"
  section: motion
  role: foundation
  layer: philosophy
  platforms: "any"
---

# Motion foundations

The idea: motion is a message. It says where something came from, what changed, or that the interface heard you. If it says nothing, it does not move.

## Use when / not when

- Use: before writing any animation, transition or interactive state. Decide the direction first (motion-director: what kind of motion each change needs, above all when only one static screen was given), then read this, set the product's personality and open the foundation for the job (table below).
- Not: for illustrated, character-like moments (a mascot, an illustrated logo animation). Those are assets made in an animation tool. A wordmark or mark that changes state in the UI is ordinary motion and is covered here.

## The lesson

People rarely notice good motion. They notice that a product feels fast, physical and trustworthy. That feeling comes from three things: motion that answers the user at once, motion that keeps track of where things are, and motion whose character fits the product. A bank that bounces feels like a toy; a game that glides feels asleep. So every motion decision starts with two questions: should this move at all, and what kind of product is this?

## Rules

### The pass, in order (each step leaves something written)

1. Direction: the brief from motion-director.
2. The table: every element, its fate, its entrance or exit (rule 1).
3. The numbers: the product's personality from `references/tokens.json`. With a mood switch, read by key; never hard-code one personality.
4. The build: each row of the table from its recipe in `references/recipes.md`.
5. The search: every line of the table in "Done when", run against your own code.
6. The review: slowed down, then spammed (rule 6).

### 1. Decide whether it moves

Before writing any motion, walk the whole screen and list every element that can change: appears, leaves, moves, resizes, swaps its content, changes state (enabled, selected, valid, loading), or loops while waiting. Write it as a table, one row per element down to the smallest (an icon, a second line, a chip, a back button), with four columns: the element; its fate in this change (kept, replaced, new, gone); its entrance or exit (which properties, from where, when it starts); and why. Every row marked new must name an entrance of its own, and every row marked gone an exit; "revealed by the mask", "uncovered by the edge" and "comes out from under the button" are not entrances. Then build the list, not just the part you were asked about. Anything on the list that changes without motion is a bug unless the table below says instant. Removals count as much as entrances: a cleared list, a deleted row, an old screen fading out.

| How often the user sees it | Motion |
|---|---|
| Hundreds of times a day, or triggered from the keyboard | None. Instant. |
| Tens of times a day | Color or opacity only, 150 ms or less (a press tint's fade-out after release may be longer) |
| Now and then | Full motion, from the foundations |
| Rare or first-time (onboarding, success, empty state) | Room for expression |

200 opens a day at 300 ms is six hours a year spent watching one menu.
Then name the purpose in one word: feedback, origin, state, continuity or explanation. No word, no motion.

### 2. Set the personality

The same element moves differently in different products. Pick one base setting for the product:

| | Calm | Balanced | Playful | Quick |
|---|---|---|---|---|
| For | premium finance, editorial, luxury | most consumer apps | social, kids, games, brand moments | pro tools, dashboards, dev tools |
| Spring bounce | 0 | 0.1 to 0.2 | 0.28 to 0.45 (text capped at 0.35) | 0 |
| Durations | long end of each range, about 1.2x, never past it: unhurried, not slow | middle | short to middle (about 0.85x), never slow: impact, not drag | short end, about 0.75x: motion is fast; the gaps between items stay readable |
| Curve | soft ease-out, gentle start | strong ease-out | sharp start, hard stop: impact | sharpest ease-out |
| Press scale | 0.985 | 0.97 | 0.93 | 0.97 |
| Enter scale | 0.985 | 0.96 | 0.88 | 0.97 |
| Travel (share of the element's size, clamped) | short | middle | long, arcs allowed | shortest |
| Stagger | 80 ms, clearly readable | 60 ms | 70 ms | 50 ms |
| Text reveal (headings, blocks) | 18 px, about 680 ms on a slow-down curve, lines about 90 ms apart: they overlap and glide | 10 px, 480 ms, 96 ms apart | 12 px, 480 ms, 112 ms apart | 4 px, about 420 ms, 80 ms apart |
| Loader (one turn) | 1.1 s, linear: steady and unhurried | 800 ms, linear | 650 ms, eased in and out of each turn: whips round, rests a beat | 450 ms, linear |
| Blur on enter | 8 px, clears slowly | 4 px | 6 px | 2 px, gone at once |
| Where the character lives | continuity and patience: things arrive one by one | a gentle settle | overshoot, squash, small accents | none: precision and speed |

- Exact tokens per setting: `references/tokens.json`.
- Distance is relative, never a pixel number picked by eye. A single element arriving or leaving on its own (a toast, a card, a chat bubble) travels a share of its own size along its axis, with a floor and a ceiling (token `travel`), measured once when it mounts, so a big card still arrives visibly and a chip does not fly. Not relative: a group that moves together (list rows, staggered items, tiles, the units of a page as it opens) shares one distance (`travel.group`), never measured per member, or the taller ones land later; a series that replaces itself in one place (steps, tab screens) uses one distance for the whole series, from the size of what it swaps (a whole screen travels the ceiling); text travels in proportion to its type size (Calm's heading reveal is the one place Calm travels furthest, because it glides); anything on a track or under a finger moves as far as the track or the finger says.
- Rare hero moments may go one step livelier than the base: more detail or swing, not more time, unless the hero fills the screen (motion-timing). Never the other way, and never on frequent actions.
- Calm's elegance comes from the curve and the blur, not from slowness. If calm feels brisk, it has turned into quick; if it feels like waiting, it has turned sluggish. Playful hits and bounces, it never drifts.
- Playful always swings. Every element that moves, scales or changes size lands with an overshoot from the personality's spring: entrances, popovers and modals opening (their size too), indicators, knobs, checks, cards, chips, sheets. A Playful element that lands flat is a bug, not a calmer choice. Entrances also squash and stretch: they arrive a little wide and flat and wobble tall before settling (scaleX and scaleY on two springs that run slightly out of phase). Where there is no room to overshoot the swing is never just dropped (rule below; motion-springs has the table, and how much bounce each size takes). Only these stay flat: opacity, color and blur (curves); exits; money, errors and destructive actions; and whatever moves because something else changed.
- The swing belongs to the cause, not to what follows it. When a group moves together because of one change (a stack fanning out or folding, neighbours making room, rows reflowing, a number recentering), every member moves flat on the same spring, so they arrive as one. Members swinging on their own, each over a different distance or delay, land out of phase and feel clumsy. In a group with a main element (a stack of cards, a hero with things behind it) the main one appears first and the others come out from behind it; built back to front, a back layer shows alone as a meaningless shape. The swing goes into the item that caused the change (the new toast, the added row, the typed digit) or into one shared shape (the whole stack stretching).
- Nothing overlaps mid-motion, and nothing empties before its box. Content that fills opening room (an unfolding group, an expanding row, an inserted item) shows only as much as the room already open: keep it inside that room with a mask on the same spring that moves its neighbours out of the way, never at once over a neighbour still on its way. The mask only stops it showing where its room is not open yet; it is never the appearance itself (rule below). Folding is the reverse, and the contents stay visible until the edge reaches them: no fade on the whole block (it vanishes before the box has closed). First decide whether a mask is needed at all: an element in its own container (a card, a filled row, a chip) needs none; it appears by itself one layer below its neighbours, whose surfaces cover what is not in its room yet. A mask is only for content with no surface of its own (bare text, icons, rows on the page background). Never let the eye see an element cut in half by a hard edge: a mask, when needed, always has a soft gradient edge, and each thing behind it still plays its own entrance as the edge reaches it, one small stagger apart. In a list, a leaving item (card, row) is never masked and never slid over: it fades and shrinks slightly in place while keeping its room, and only then does its room close. An added item opens its own room (its height grows on the spring that pushes the others) and fades in as that room opens, from the first frame, under its neighbours if it has its own surface, otherwise behind the soft edge of its room: never an empty gap first, never on top of a neighbour. Rows move only through their real height, never through a layout animation on the list, which re-measures mid-growth and jerks when a row re-renders. A list you swipe items out of keeps its count: the swiped row's room closes while a new one opens on top.
- If the user has not said, infer from the product (a payments screen is calm, a sticker picker is playful) and say which you chose.

### 3. Always true, in every setting

- Feedback starts on press-in, not on release.
- Anything the user can change mid-way is interruptible: it continues from where it is to the new target (motion-interruption).
- Motion is never the only signal. Every change also leaves a static cue: a color, an icon, a label.
- Press feedback is scale plus a small color tint, in the same direction as hover: on a light surface both go a step darker than rest, never lighter (a lighter fill melts into the background and the control seems to vanish); on a dark surface, lighter. Tabs take no press background: the gliding pill is their feedback. The numbers are the `press` token: scale in over 100 ms, back out on the personality's small spring; the tint (a layer at 9 percent black on a light control, 20 percent white on a dark one) comes in almost at once (50 ms) and fades out slowly after release (380 ms): a click is too short for a symmetric fade, which only flashes, and rapid clicks then blink. A release always finishes the press first (full tint, full depth, from the live values) and then lets go, or a trackpad tap, a press and release a few milliseconds apart, shows nothing. Write any press style after the hover style.
- A moving selection (tab pill, hover highlight in a menu) is one object that glides, and it always stays under every label. A trigger stays highlighted for as long as what it opened (menu, popover, modal) is open: it shows where the panel came from.
- Animate transform and opacity (plus clip-path and small blur, under about 10 px). Never width, height, top, left or margin, except where a rule here asks for it: a list row's height opening its room, a knob's width for its stretch, a measured width on a word swap, a selection pill's width when tabs differ in width. A morph moves layout with transforms (FLIP); never `transition: all`. A shadow that changes is a `drop-shadow` filter, not `box-shadow` (which repaints every frame). Drive per-frame motion on the element itself: never through component state or a CSS variable on a parent (every child recalculates). Motion that plays while the page is busy loading (a page change, a tab indicator on navigation) runs on the compositor (CSS or WAAPI transform and opacity), not as a main-thread layout animation. `will-change` only after you see a one-pixel shift or measured dropped frames.
- Exits are shorter, simpler and travel less than entrances.
- Things come from their cause, always. Anything a trigger opens (menu, popover, select, tooltip, a dialog from a button) scales from the side or corner that touches its trigger: set the transform origin there, never leave it at the center. A toast or sheet grows from the edge it is anchored to. Nothing starts from scale 0.
- A spring overshoots only where there is room. A surface that ends edge to edge (a sheet growing into a full screen) moves at bounce 0 in every setting, or the swing shows a strip of what is behind it; its content swings instead. A part inside a track or bar (a knob, a slider thumb, an indicator) never passes its edge either: its position moves at bounce 0 and its shape takes the swing (motion-springs).
- Popovers and menus open with a small scale plus a gentle clip-path resize, so they grow out of the button without their text visibly shrinking. They close with one fade and a slight shrink.
- Every new element enters on its own, visibly. New means it was not on screen before this change: a row, an icon, a line, a chip or a button added by a step change, a morph or a state change. It mounts at opacity 0 and arrives with all four: opacity, blur (token `blur`), travel (`enter.travel`: Calm 10 px, Balanced 12, Playful 16, Quick 6) and scale (`enterScale`); opacity and blur over `enter.duration` (420, 300, 260, 180 ms), position and scale on the small spring; several enter one `stagger` apart, in reading order. Recipe: `references/recipes.md`, "A new element".
- A mask, an edge or a neighbour uncovering an element is not an entrance. The mask only hides what has no room yet; the entrance still plays behind it. Small elements in a morph are where this gets skipped.
- A surface that only changes size in place (a sheet growing taller for its next step, a card expanding) takes the small spring in every personality (360, 300, 260, 200 ms; token `resize`), never a larger token because it fits the ceiling.
- A new element starts when its room exists (`enterAfter`, 0.4 of the surface's spring, after the tap) and may land after the surface: the ceiling below binds the surface and what is kept, not the entrances of what is new.
- On exit it starts fading on the frame of the tap, over `exitFactor` of the time, travelling `exitTravel` of the distance. Never a delay and then a short fade: it holds, then blinks out.
- The one case with no entrance of its own: content of a surface that arrives as a whole (the rows of a sheet as the sheet slides in) rides in with it.
- A screen reveals once, when it opens. The old one only fades out, fast; the new one never moves as a whole. Navigation is a passage, not a moment to watch: switching tabs, changing a page or morphing one screen into another must finish, counted from the tap to the surface and everything kept at rest (the old screen's fade, the gaps between units and the move itself; new elements may still be finishing their entrance, rule above), within the morph ceiling (token `duration.morphMax`, 400 ms) in every personality. A personality decides how that time is spent (curve, gap, travel), never how long it is; Quick stays shorter on its own. When the units and gaps do not fit, shorten the gaps and the move; a Calm tab switch that takes 800 ms is a bug. Its big units on the first screen cascade top to bottom, one gap apart, on one clock. Inside a surface that grows (a sheet rising, a panel opening from one edge) the order follows the opening edge instead: what the edge reaches first appears first, so nothing shows before its room exists. A unit is the biggest meaningful group: a section of text, or a whole grid or list of similar cards, which arrives together. Never line by line on a page of text, never card by card in a grid: that is too much. Every unit reveals with the same motion, whatever it holds (a section of text, a card, a tile with a live component), so every screen of the product opens the same way. What is inside a unit arrives with it: its own entrance animations do not run on open, or the unit rises while its content animates inside it. Content below the fold is simply there; scrolling never triggers appear animations.

### 4. Text, numbers and icons

- Typing: small everyday fields never animate typed letters (typing must feel instant). Big hero fields, like an amount to send, animate each new character: it rises a little with blur from its bottom-left corner (the side touching the character before it), and the rest slides over. A grouping comma never slides across digits: the old one fades out and a new one fades in at the new spot; Playful may hop one comma in an arc below the baseline. An amount too long for its width shrinks to fit with an eased scale, centered; it never spills out.
- A word replaced completely may roll: old letters leave upward one after another, new ones arrive from below, a short beat apart. Use it sparingly on headings; a partial change keeps the partial swap.
- Headings appear by line, never word by word. Measure the real line breaks; travel, duration, curve and the gap between lines come from the personality's `reveal` token.
- Morphing: when an element changes state, what both states share is kept and moved, never removed and drawn again. An icon button that gains a label widens; its icon swaps in place and slides aside, and the label fades into the room that opened. A row that opens into a card grows its avatar and its title into the heading and moves them on one spring; the new details fade in once there is room. Only what is new appears, only what is gone leaves. Whether a change should morph at all, and what is worth keeping, is the three-part test in motion-director. Any morph is a passage, not a moment to watch: an element morph takes the spring one size smaller than an ordinary move of that element would (the small spring where a move would take the medium one). A screen or view morph (a sheet growing into a full screen, a list turning into cards) is navigation, a passing moment: it runs faster than an ordinary screen transition or entrance and never longer than about 400 ms in any setting (`duration.morphMax`).
- Only the part of a string that changed moves ("Con" stays when Continue becomes Confirm). Its box resizes smoothly so neighbours never jump. Letters and digits keep their swing small (bounce at most 0.35, even in Playful): a big bounce makes glyphs jitter. Icon rotations and morphs take the same cap: a rotation that overshoots reads as a wrong direction for a moment.
- Blur on text is set in em, so it stays in proportion to the type size (about 0.07 em balanced). A fixed pixel blur smears small text and vanishes on big text.
- Text replaced in place uses exact values (token `swap`, recipe "Text replaced in place"): old and new overlap in one grid cell; the new one rises `textTravel` (a heading twice that) on the small spring with bounce capped at 0.35, opacity over 200 ms, blur (`blur` x 0.018 em) clearing over 220 ms; the old one leaves upward over 150 ms from the tap; all times x `durationScale`. Numbers travel the same way. Never clip a visible glyph with an overflow mask, never `mode="wait"`, never a plain cross-fade.
- Counters that run through many values fast animate nothing per digit (no roll, blur or fade): only the characters change, on tabular figures. When the number gains a digit, the whole number slides sideways to stay centered.
- Digits roll like a drum in the direction of change (up when the number grows), with a small gap between the digits that changed (about half a stagger, left to right), never all in the same frame. When a digit is added, the rest of the number and the currency sign slide over; nothing jumps.
- Text travels only a few pixels (headings about twice as far as a swapped word). It settles into place; it does not fly in.
- An icon change is one of three kinds. Unrelated icons (copy to check) cross-fade in one place with a small scale and blur. Related icons morph: draw them from the same few strokes (unused strokes shrink to a hidden point at the center), so the strokes travel from one shape to the other; menu to close and play to pause read as one object changing. The same shape at another angle (arrow or chevron directions, plus to close) rotates, the shortest way round, never morphs its points: morphed coordinates bend the strokes on the way.
- Check every icon pair by cycling through them in a row; a morph can pass through an awkward middle shape.

### 5. Reduced motion

Reduced motion means less and gentler, not none. Keep opacity fades and press feedback. A drag still follows the finger (the user makes that motion); only the fling, overshoot and decoration around it go. Remove travel, scale, blur, bounce, parallax and stagger. Show the end state with a short fade (about 150 ms). A change of size or layout is no exception: the old state fades out and the new one fades in over that same fade, and the size switches under it; never a visible box that jumps to its new size in one frame.

### 6. Review slowed down, then spam it

Before calling motion done, play it at a quarter of its speed or slower (DevTools Animations panel, or multiply durations by 4 to 10). Look for content popping in, clipping, a 1 to 2 px jump at the start or end, and things growing from the wrong point. Full speed hides all of these. Then click every control many times without stopping: it must never jump, restart or end in the wrong state (see motion-interruption). Play every change backwards too: whatever had an entrance leaves visibly on the way back (its entrance reversed, or a fast fade), never in one frame. Check the first and the last frame of every move in both directions: position, size and corner radius start exactly where the element was and end where it stays. A corner radius on something that resizes animates with the size, never as a plain style; a backdrop fades on its sheet's timing; inside a scaled container, make sure the animation measures in the container's own units.

## The foundations

| Skill | Layer | What it decides |
|---|---|---|
| motion-director | direction | what kind of motion a screen needs (morph, transition, state change, loop, none), before any numbers |
| motion-easing | atom | which curve, from a decision tree |
| motion-timing | atom | how long, by size, distance and who is acting |
| motion-springs | atom | when to use a spring, and its duration and bounce |
| motion-interruption | atom | what happens when the user changes their mind mid-motion |

How each platform reads the numbers (CSS, Motion, Reanimated, SwiftUI): `references/platforms.md`.

## Before and after

Two rows added when a sheet goes to its next step (balanced):

```tsx
// Before: the sheet grows and the rows are simply there; the edge uncovers them
<motion.div animate={{ height }}>{step === 2 && <Rows />}</motion.div>

// After: the sheet grows on its spring; each row enters on its own, in the room that opened
<motion.div animate={{ height }} transition={spring.medium}>
  {rows.map((r, i) => (
    <motion.div key={r.id}
      initial={{ opacity: 0, y: 12, scale: 0.96, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      transition={{ default: { ...spring.small, delay: 0.16 + i * 0.06 }, opacity: { duration: 0.3, delay: 0.16 + i * 0.06 } }} />
  ))}
</motion.div>
```

## Done when

- Every element that changes on the screen was listed in the table and decided (animate how, or instant and why); none changes in one frame by accident.
- Every new element, down to icons and second lines, has its own entrance with opacity in it; none only slides out from under a mask, an edge or a neighbour.
- Every animation passed the frequency rule and has a one-word purpose.
- The product's personality is named, and every value matches it.
- Everything the user can interrupt continues from its current position.
- Each animated change also leaves a static cue.
- Reduced motion keeps fades and press feedback and drops the rest.
- It was reviewed slowed down (a quarter speed or slower) and spam-clicked.
- In Playful, every element that moves or resizes on its own visibly swings or squashes as it lands; any that lands flat is not done. Elements that only follow a change (fanning out, making room) land together, flat.

Search your code for each of these before reporting:

| Found | Replace with |
|---|---|
| An element that mounts in this change without `initial` at `opacity: 0` | The entrance recipe |
| A new element shown only by `clip-path`, a mask, `overflow: hidden` or a parent's height | Keep the mask, add the entrance |
| Entrance travel or duration below the `enter` token | The token |
| An exit with a delay, or one shorter than 100 ms after holding at full opacity | Fade from the first frame |
| A duration, bounce or distance that is in no token, or a literal for one personality | Read it from `tokens.json` by key |
| Opacity, color or blur on a spring with bounce | A curve |
| `mode="wait"` on a swap | Both in one grid cell |

## Common mistakes

- 300 ms ease-in-out on everything, in every product.
- Giving things people use all day (a command menu, list rows, keyboard actions) full motion; a moving selection (tab pill) is state, not decoration, and stays.
- Bounce on money, errors or anything serious.
- Keyframe animations on hover or open/close, which restart instead of reversing.
- Starting from scale 0 or from the center of the screen instead of from the cause.
- Calling motion "done" after watching it once at full speed.
- Content shown at once in a space that is still opening, so it sits over the neighbour sliding away (an accordion whose text appears before the section below has moved); or faded out as a whole while folding, so the box empties before it closes; or list rows sliding up over a deleted row that is still visible, or a card cut by a mask as it leaves.
- Every member of a group swinging on its own when the group moves together (a toast stack fanning out on hover, a list making room): the swings land out of phase and the whole thing wobbles.
- Animating a page change twice (the whole page slides in while its blocks also reveal, or a card rises while the list inside it staggers in), revealing a text page line by line, or replaying appear animations as the user scrolls.
- Two screens of one product opening differently because each reveal was tuned on its own: another blur for cards than for text, or the screen's reveal taking its settings from a component inside it.
- Playful with springs only on a few hero parts, while everything else uses the same ease-out curve as Balanced: the personalities then look identical. Or a bounce of 0 forced on a Playful part "to be safe", with nothing put in its place.

## Example prompts

- "Add some animations to make this dashboard feel more polished."
- "What easing and duration should this modal use?"
- "Our app feels stiff. How should it move?"

---
Made by Zipzap, the design team behind fintech and AI products. More skills: zipzap.design/skills
