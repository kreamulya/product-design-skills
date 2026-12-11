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
4. The build: copy `references/kit.tsx` and `tokens.json` beside your code and build every row of the table from the kit's parts (`references/recipes.md`). Never write your own text swap, icon swap, press, entrance or surface spring.
5. The search: every line of the table in "Done when", run against your own code.
6. The review: slowed down, then spammed (rule 7), and the ceiling measured: tap to rest, in the slowest personality.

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
- Distance is relative, never a pixel number picked by eye. One element on its own travels a share of its size (`travel`), a group shares one distance (`travel.group`), text uses `textTravel`. Detail: `references/distance-and-swing.md`.
- Playful always swings: whatever moves or resizes on its own lands with an overshoot, and one that lands flat is a bug. Flat only: opacity, color, blur, exits, money, errors, and whatever follows another change.
- The swing belongs to the cause. The item that caused a change swings; everything that follows it moves flat on one spring. The main element appears first, the rest come out from behind it.
- Calm is soft, not slow, and the slowest mood to the eye: a long gentle slow-down, so every element visibly glides into its place and comes out of the blur. In navigation its surface moves on its own curve over 450 ms, not a spring. A hero gets more detail, never more time.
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

### 4. Navigation and new elements (arithmetic: `references/navigation.md`, code: `references/recipes.md`)

- Navigation is at rest within the mood's `ceiling` from the tap (400 ms; Calm 450): a tab switch, a page or step change, a sheet or modal opening or closing, a sheet or card changing size, a screen morph. The count includes the old fade, the gaps, the entrances, the hero and the spring's settling tail; at rest means within 1 px.
- Every surface move uses one token, `surface` (Calm a 450 ms slow-down curve, Balanced 240 ms bounce 0.1, Playful 220 / 0.2, Quick 160 / 0): a sheet or modal opening and closing, a sheet growing a step, a sheet morphing into a screen. The same pace everywhere in the product; forward and back the same spring; `small`, `medium` and `large` are never used for a surface in navigation: a spring's duration is not its rest.
- Every new element enters on its own, visibly. It mounts at opacity 0 and arrives with opacity, blur (`blur`), travel (`enter.travel`: 22, 20, 24, 10 px; it must still be moving when the element is readable) and scale (`enterScale`); opacity and blur on a curve, position and scale on the small spring; several one `stagger` apart, in reading order.
- Inside navigation every new element, the hero included, takes a slot from the kit's `enterSlots`: it starts at `enterAfter` (0.3) of the surface's duration and lasts `enter.duration` (420, 300, 260, 180 ms) or what is left until the ceiling, whichever is shorter; opacity over 0.7 of that time, blur over all of it; never under 180 ms (halve the gap first); its position and scale ride a spring of 0.75 x that time, bounce at most 0.3, so the tail fits too. Outside navigation it keeps its full duration and the small spring.
- A mask, an edge or a neighbour uncovering an element is not an entrance. A mask only hides what has no room yet, always with a soft edge; the entrance still plays behind it. `references/masks-and-lists.md`.
- An exit starts on the frame of the tap: `exitFactor` of the time, `exitTravel` of the distance. Never a hold and then a short fade.
- Content of a surface that arrives as a whole (the rows of a sheet sliding in) rides in with it; a screen reveals once, by big units, never on scroll.
- A morph keeps what both states share and moves it; only what is new appears, only what is gone leaves. The test for whether to morph is in motion-director.

### 5. Text, numbers and icons (detail: `references/text-numbers-icons.md`)

- Text replaced in place uses the kit's `SwapText` (token `swap`): old and new in one grid cell, the new rising `textTravel` with blur while the old leaves upward from the tap. In navigation a heading swaps as one piece like any text; the letter roll (`SwapText roll`) is only for a change that is not navigation. Never `mode="wait"`, never a plain cross-fade, never a glyph clipped by a mask.
- Only the part of a string that changed moves; its box resizes smoothly. Letters, digits and icon rotations cap bounce at 0.35.
- Headings appear by line (`reveal` token), never word by word. Small fields never animate typing; a hero amount animates each new character.
- Digits roll in the direction of change, half a stagger apart; a fast counter animates nothing per digit.
- Icons: unrelated ones cross-fade in one cell with scale and blur; related ones morph from shared strokes; the same shape at another angle rotates the shortest way.

### 6. Reduced motion

Reduced motion means less and gentler, not none. Keep opacity fades and press feedback. A drag still follows the finger (the user makes that motion); only the fling, overshoot and decoration around it go. Remove travel, scale, blur, bounce, parallax and stagger. Show the end state with a short fade (about 150 ms). A change of size or layout is no exception: the old state fades out and the new one fades in over that same fade, and the size switches under it; never a visible box that jumps to its new size in one frame.

### 7. Review slowed down, then spam it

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
<motion.div animate={{ height }} transition={surface /* 240 ms, bounce 0.1 */}>
  {rows.map((r, i) => (
    <motion.div key={r.id}
      initial={{ opacity: 0, y: 12, scale: 0.96, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      transition={{ default: { ...spring.small, delay: 0.072 + i * 0.06 }, opacity: { duration: 0.3, delay: 0.072 + i * 0.06 } }} />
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
| Entrance travel below the `enter` token | The token |
| A surface on any spring but `surface()`, or anything still moving after the ceiling (400 ms, Calm 450) | `surface()` and `enterSlots()` from the kit |
| Your own component for a text swap, an icon swap, a press or an entrance | The kit's `SwapText`, `SwapIcon`, `Press`, `Enter` |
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
