# Navigation, in detail

Navigation is any change that takes the user to the next thing: a tab switch, a page change, a sheet or modal opening or closing, a step change inside a sheet, a sheet or card changing size, one screen morphing into another. It is a passage, not a moment to watch.

## The ceiling counts to rest

Everything is at rest within the mood's `ceiling` from the tap (400 ms; Calm 450, because at 400 Calm cannot be calm): the old content's fade, the gaps, the move, the entrances, the hero, and the tail of the spring. At rest means within 1 px of the end.

A spring's duration is where it looks finished, not where it stops. A 360 ms spring at bounce 0 rests at 470 ms over 120 px and later over more; a 560 ms one is still moving at 700 ms. So the spring tokens `small`, `medium` and `large` are never used for navigation.

## One spring for every surface

`personality.surface`, through `useKit().surface()` in `kit.tsx`:

| Mood | Spring | At rest over 120 / 300 / 600 px |
|---|---|---|
| Calm | a curve, not a spring: 450 ms on `surface.ease` (0.25, 0.6, 0.2, 1) | the curve ends at 450 |
| Balanced | 240 ms, bounce 0.1 | 240 / 260 / 270 ms |
| Playful | 220 ms, bounce 0.2 | 280 / 320 / 345 ms |
| Quick | 160 ms, bounce 0 | 210 / 240 / 265 ms |

- Calm moves on its own slow-down curve, the same one its other moves use: no soft start, a long gentle slow-down, so an element visibly glides into its place. Pace is judged by the eye, not by the time to rest: Calm must reach half of the way later than Balanced (75 ms), Playful (65) and Quick (50). A Calm that covers most of the way in the first 100 ms reads as Quick.
- The same token for a sheet opening, closing, growing a step, morphing into a screen, and for a modal or card. A surface in one product always moves at one pace; a sheet that opens slower than it grows is a bug.
- A surface that ends edge to edge: `surface(true)`, bounce 0.
- Back (a sheet shrinking to its previous step, a screen morphing back): the same spring, bounce included. It is the same move reversed.
- Close or dismiss (the surface leaves the screen): the same token at bounce 0, `surface(true)`. An exit never bounces.
- Tab pills and selection indicators that move during navigation use `surface(true)` too, not the medium spring, and land flat in every mood: the Playful pill squash is for a pill that moves outside navigation.
- Press feedback is not part of the count: the tapped button's release settles on its own spring.
- Never another token because it seems to fit, never a number built with `min()`.

## Entrances inside navigation

Use `enterSlots(mood, count)` from `kit.tsx`; it does this arithmetic:

1. The first new element starts at `enterAfter` (0.3) of the surface token's duration after the tap, at most `enterAfterMax` (72 ms), whether or not its room was already there: one queue for everything new.
2. Each next one starts one `stagger` later. Order: reading order (top to bottom, left to right). Only where the surface grows over places that have no room yet, take the order its opening edge reaches them, so nothing enters into room that does not exist.
   Lines that belong to one item (a title and its price, an icon and its label) share one slot: a slot is a unit the eye reads as one, not every text node. Past about six slots, group further.
3. Each lasts `enter.duration`, or what is left until the ceiling, whichever is shorter.
4. If less than `enterMin` (180 ms) is left for the last one, halve the gap and count again, as often as needed.
5. Opacity runs on a curve over `enterFade` (0.7) of that time and blur over all of it, so the element is readable early and then sharpens: it comes out of the blur, it does not pop.
6. The travel must be seen. An element that reaches its place before it is readable looks as if it only faded. Check: when it is at 60 percent opacity, at least half of `enter.travel` is still to go. Position and scale ride a spring of `enterSpring` (0.75) x that time (Calm: its `surface.ease` over the whole time), with the small spring's bounce capped at 0.3: a spring rests after its duration, and the token's own small spring started this late would still be moving past 400 ms.

The hero is part of the queue. Nothing waits for the surface to land: an open sheet with an empty space where its hero will be is a bug.

## Replaced text

Swaps on the tap with the kit's `SwapText`. The old text always leaves upward and the new one rises from below, forward and back alike, as one piece: a heading, a paragraph, a label. It moves on the mood's small spring, which is allowed here: text travels only a few px (`textTravel`), so it is within 1 px of its end long before the ceiling. The letter roll (`SwapText roll`) is never used in navigation: it is a moment to watch.

## Playful squash

`useSquash` wobbles for longer than the ceiling, so it is never used inside navigation. There Playful swings through `Enter`'s spring and the surface's bounce only. Squash is for what arrives outside navigation: a toast, a success mark, an item added to a list, a hero on a first load.

## A whole screen opening, and morphs

- A whole screen or page opening fresh (a tab switch, a first load) reveals once, by big units; this is not the rule for new elements on a surface already on screen, which enter one by one (above). The old one only fades out, fast; the new one never moves as a whole. Its big units on the first screen cascade top to bottom, one gap apart, on one clock. A unit is the biggest meaningful group: a section of text, or a whole grid or list of similar cards, which arrives together. Never line by line on a page of text, never card by card in a grid: that is too much. Every unit reveals with the same motion, whatever it holds (a section of text, a card, a tile with a live component), so every screen of the product opens the same way. What is inside a unit arrives with it: its own entrance animations do not run on open, or the unit rises while its content animates inside it. Content below the fold is simply there; scrolling never triggers appear animations.
- Morphing: when an element changes state, what both states share is kept and moved, never removed and drawn again. An icon button that gains a label widens; its icon swaps in place and slides aside, and the label fades into the room that opened. A row that opens into a card grows its avatar and its title into the heading and moves them on one spring; the new details fade in once there is room. Only what is new appears, only what is gone leaves. Whether a change should morph at all, and what is worth keeping, is the three-part test in motion-director. An element morph in place (a button gaining a label, a row opening into a card) takes the spring one size smaller than an ordinary move of that element would (the small spring where a move would take the medium one). A screen or view morph (a sheet growing into a full screen, a list turning into cards) is navigation and takes `surface()`, like every other surface move.

---
Part of motion-foundations. The short rules are in `../SKILL.md`; this file is the detail behind them.
