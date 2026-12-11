---
name: motion-timing
description: How long UI animations should take - durations by element size and travel distance, exits faster than entrances, slow where the user decides and fast where the system answers, delays before spinners and hover menus. Use when choosing or reviewing a duration or delay, or when an animation "feels slow", "feels rushed", "drags" or "flashes" ("duration", "how many ms", "delay", "too slow", "loading spinner flashes").
license: MIT
metadata:
  author: Zipzap (zipzap.design)
  version: "1.2"
  section: motion
  role: foundation
  layer: atom
  platforms: "any"
---

# Timing

The idea: duration follows size and distance, and the user's time is the most expensive thing on screen.

## Use when / not when

- Use: whenever you pick a duration or a delay for a curve-based animation, a loading state or a hover behavior.
- Not: for springs. They take their duration from the spring tokens (motion-springs), which run longer than the ranges below: a spring spends the end of its time settling, when the element is already almost in place.

## The lesson

Our eyes judge speed by distance: a tooltip that takes as long as a full-screen sheet feels sluggish, and a sheet as fast as a tooltip feels like a glitch. So duration scales with how big the thing is and how far it travels. Beyond that, timing is about whose turn it is. When the system answers the user (a menu opening, an item saved), it should be fast, because the user is waiting. When the user is deciding (holding to confirm a deletion), it can be slow, because the slowness is the safety. Exits are faster than entrances because once the user has decided something should go, watching it leave is pure waiting.

## Rules

### Durations by size

| Element | Enter | Exit |
|---|---|---|
| Press feedback, toggles, checkboxes | 100 to 160 ms | same (a press tint is the exception: it comes in at once, about 50 ms, and fades out slowly, see motion-foundations) |
| Tooltip, small badge, icon swap | 125 to 200 ms | 100 to 150 ms |
| Dropdown, popover, toast | 150 to 250 ms | 120 to 180 ms |
| Card expand, tab content, inline panel | 200 to 300 ms | 150 to 200 ms |
| Modal, sheet, drawer, full-screen surface | the `surface` token: at rest within 400 ms (Calm 450) | the same token, bounce 0 |

- Product UI stays under 300 ms wherever it can. Over 500 ms needs a reason.
- Exits take about 70 percent of the enter duration (token `exitFactor`).
- Longer travel takes longer: a height animation can scale with distance, clamped (for example 150 to 270 ms).
- If unsure between two values, pick the shorter.
- Navigation has one budget for the whole change, not one per part: at rest within the personality's `ceiling` from the tap (400 ms; Calm 450), entrances and the spring's tail included. What counts as navigation, the one `surface` token and the entrance arithmetic live in one place: motion-foundations, rule 4 and `references/navigation.md`.
- Personality picks a place inside the range; it never pushes an everyday value out of it. A calm word swap is 200 ms, not 400. Two things may go past their range, both rare and seen once: the text reveal of a hero heading in a calm product (about 680 ms), and a hero moment that fills the screen (table below).

### Who is acting

- The system answering the user: fast. Snap-backs, confirmations, opens: the short end.
- The user deciding: slow is allowed, and linear shows time passing (hold-to-delete fills over about 2 s, then snaps back in 200 ms if released).

### Delays

- Loading: wait 150 to 300 ms before showing a spinner or skeleton, so fast responses never flash. Once shown, keep it at least 300 to 500 ms so it does not flicker.
- Hover menus: open with no delay; close after about 300 ms, so a diagonal mouse path does not close them.
- Tooltips: delay the first one a little (about 200 to 300 ms) so passing over icons does not flash them. Once open, moving to a neighbour never closes it: the same tooltip glides to the new item and swaps its text. Close it only after the pointer has left the group for about 120 ms.
- Never delay feedback to a press. Feedback is immediate; only the result may wait.

### Frequency beats every table

A duration from the table is wrong if the thing is used constantly: the frequency rule in motion-foundations decides first.

## Personality

Where in each range a personality sits, and its gap between items, are in the personality table in motion-foundations. Size sets the duration for a hero too. A small hero (a logo in a header, an icon, a mark) stays inside its size range and earns attention through detail. Only a rare hero moment that fills the screen (a success screen, an onboarding step) may run past its range, by this much:

| | Calm | Balanced | Playful | Quick |
|---|---|---|---|---|
| Hero moments | +100 to 200 ms | +50 to 100 ms | +50 to 100 ms: more swing, not more waiting | +0 to 50 ms |

Calm products feel elegant because nothing hurries: things arrive one by one and blur clears slowly. Quick products feel precise because nothing makes you wait. Playful ones feel alive through impact: fast arrivals that hit, bounce and squash, never slow ones. Frequency still wins over personality: a calm product's everyday menu is fast too.

## Before and after

```css
/* Before: the same 300 ms for a tooltip and an expanding card, and a symmetric exit */
.tooltip { transition: opacity 300ms, transform 300ms; }
.card    { transition: transform 300ms; }

/* After: by size, and exits faster */
.tooltip            { transition: opacity 110ms ease-out, transform 110ms ease-out; }
.tooltip.is-visible { transition-duration: 160ms; }
.card               { transition: transform 170ms cubic-bezier(0.22, 1, 0.36, 1); }
.card.is-open       { transition-duration: 240ms; }
```

```tsx
// Before: spinner flashes on every fast request
{loading && <Spinner />}

// After: only for real waits, and never a flicker
// (useDelayedFlag is yours to write: true after `delay` ms of loading, stays true at least `minVisible` ms)
const show = useDelayedFlag(loading, { delay: 200, minVisible: 400 });
{show && <Spinner />}
```

## Done when

- Every duration fits the size table for its element and personality.
- Exits are shorter than entrances.
- Fast responses show no spinner or skeleton at all; shown ones do not flicker.
- No feedback to a user action is delayed.
- Nothing used dozens of times a day animates for more than 150 ms (the slow fade-out of a press tint after release is the one exception: it blocks nothing).

Search your code for each of these before reporting:

| Found | Replace with |
|---|---|
| The same duration on elements of different sizes (often 300 ms) | The size table, at the mood's place in the range |
| An exit as long as its entrance | The exit at the shorter end (about 0.7 of the entrance) |
| A duration above 400 ms (Calm 450) on anything in navigation | The `surface` token and `enterSlots` (motion-foundations) |
| A spinner or skeleton shown with no delay | The delay from the Delays rule, so a fast answer shows none |
| `delay` on the answer to a tap or press | No delay: feedback starts at the tap |
| An animation over 150 ms on something used dozens of times a day | Shorter, or instant |

## Common mistakes

- One duration for everything (usually 300 ms).
- Symmetric open and close: closing feels slow.
- Spinners that flash for 50 ms on fast connections.
- A modal at 600 ms "to feel premium". Premium is precise, not slow.
- Long staggered sequences on screens people open all day.

## Example prompts

- "How long should this drawer animation be?"
- "Our loading spinner flickers on fast requests."
- "The hover menu closes when I move the mouse to it."

---
Made by Zipzap, the design team behind fintech and AI products. More skills: zipzap.design/skills
