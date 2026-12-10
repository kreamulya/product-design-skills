# Navigation, in detail

Navigation is any change that takes the user to the next thing: a tab switch, a page change, a step change inside a sheet, a sheet or card changing size, one screen morphing into another. It is a passage, not a moment to watch.

## The ceiling counts to rest

Everything is at rest within `duration.morphMax` (400 ms) from the tap, in every personality: the old content's fade, the gaps, the move, the entrances, and the tail of the spring. At rest means within 1 px of the end.

A spring's duration is where it looks finished, not where it stops. Measured over 115 px:

| Spring | At rest |
|---|---|
| 360 ms, bounce 0 | 470 ms: over the ceiling |
| 300 ms, bounce 0 | 390 ms |
| 260 ms, bounce 0.1 | 260 ms |
| 220 ms, bounce 0.3 | 280 ms, 5 px past the end |
| 260 ms, bounce 0.45 | 435 ms, 14 px past the end: over the ceiling, and too much swing for a surface |
| 160 ms, bounce 0 | 210 ms |

So: no navigation spring is longer than 300 ms at bounce 0, and a surface never takes a bounce above 0.3.

## Which spring

| Change | Spring |
|---|---|
| A surface changing size in place | `personality.resize` (Calm 300 / 0, Balanced 260 / 0.1, Playful 220 / 0.3, Quick 160 / 0) |
| A surface that ends edge to edge | The same duration at bounce 0 |
| Going back a step | The same spring as going forward: it is the same move reversed, not a close |

Never pick a larger token because it still seems to fit. Never build a new number with `min()`.

## Entrances inside navigation

1. The first new element starts at `enterAfter` (0.3) of the surface's duration after the tap.
2. Each next one starts one `stagger` later, in reading order.
3. Each lasts `enter.duration`, or what is left until 400 ms, whichever is shorter.
4. If less than `enterMin` (180 ms) is left for the last one, halve the gap and count again.
5. Opacity and blur run on a curve over that time. Position and scale ride a spring of `enterSpring` (0.75) x that time, with the small spring's bounce capped at 0.3: a spring rests after its duration, and the token's own small spring started this late would still be moving past 400 ms.

Balanced, two rows: the sheet takes 260 ms; row one runs 78 to 378 ms, row two 138 to 400 ms (262 ms, its spring 196 ms). Calm, two rows: 90 to 400 and 170 to 400 (230 ms).

Outside navigation (a state change on a still screen, a sheet or modal that opens) an entrance keeps its full `enter.duration`, and the one hero may play after the surface lands.

## Replaced text

Swaps on the tap with the `swap` token; it is done long before the ceiling.

## A whole screen opening, and morphs

- A screen reveals once, when it opens. The old one only fades out, fast; the new one never moves as a whole. Navigation is a passage, not a moment to watch: switching tabs, changing a page or morphing one screen into another must finish, counted from the tap to the surface and everything kept at rest (the old screen's fade, the gaps between units, the move itself and the entrances), within the morph ceiling (token `duration.morphMax`, 400 ms) in every personality. A personality decides how that time is spent (curve, gap, travel), never how long it is; Quick stays shorter on its own. When the units and gaps do not fit, shorten the gaps and the move; a Calm tab switch that takes 800 ms is a bug. Its big units on the first screen cascade top to bottom, one gap apart, on one clock. Inside a surface that grows (a sheet rising, a panel opening from one edge) the order follows the opening edge instead: what the edge reaches first appears first, so nothing shows before its room exists. A unit is the biggest meaningful group: a section of text, or a whole grid or list of similar cards, which arrives together. Never line by line on a page of text, never card by card in a grid: that is too much. Every unit reveals with the same motion, whatever it holds (a section of text, a card, a tile with a live component), so every screen of the product opens the same way. What is inside a unit arrives with it: its own entrance animations do not run on open, or the unit rises while its content animates inside it. Content below the fold is simply there; scrolling never triggers appear animations.
- Morphing: when an element changes state, what both states share is kept and moved, never removed and drawn again. An icon button that gains a label widens; its icon swaps in place and slides aside, and the label fades into the room that opened. A row that opens into a card grows its avatar and its title into the heading and moves them on one spring; the new details fade in once there is room. Only what is new appears, only what is gone leaves. Whether a change should morph at all, and what is worth keeping, is the three-part test in motion-director. Any morph is a passage, not a moment to watch: an element morph takes the spring one size smaller than an ordinary move of that element would (the small spring where a move would take the medium one). A screen or view morph (a sheet growing into a full screen, a list turning into cards) is navigation, a passing moment: it runs faster than an ordinary screen transition or entrance and never longer than about 400 ms in any setting (`duration.morphMax`).

---
Part of motion-foundations. The short rules are in `../SKILL.md`; this file is the detail behind them.
