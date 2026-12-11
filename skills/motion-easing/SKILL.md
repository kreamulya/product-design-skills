---
name: motion-easing
description: How to choose an easing curve for any UI animation, as a decision tree - ease-out for things entering and leaving, ease-in-out for things moving on screen, plain ease for hover and color, linear for time and loops, never ease-in. Use when writing or reviewing a CSS transition, a keyframe, a Motion or Reanimated animation, or when motion "feels sluggish", "floaty", "robotic" or "off" ("easing", "cubic-bezier", "timing function", "ease-in-out").
license: MIT
metadata:
  author: Zipzap (zipzap.design)
  version: "1.2"
  section: motion
  role: foundation
  layer: atom
  platforms: "any"
---

# Easing

The idea: the curve tells the user what kind of event this is. Arrivals decelerate, journeys accelerate and settle, time passes evenly.

## Use when / not when

- Use: every time you write a duration-based animation (CSS transition or keyframe, Motion tween, Reanimated `withTiming`).
- Not: for motion the user drives or can fling (drag, sheet, swipe). That is a spring: see motion-springs.

## The lesson

An easing curve is a promise about cause. Something arriving should move fast at first and settle gently, like an object that has been thrown and is landing: the user sees it react at once and lands on it with their eyes. Something already on screen that travels to a new place should start and stop softly, like anything with weight. Ease-in is the curve of something leaving under its own power, slow at the start, so in an interface it reads as lag: the user acted, and for the first frames nothing happened. That is why the strongest single fix to most agent-written motion is replacing ease-in and ease-in-out on entrances with a strong ease-out.

## Rules

### The decision tree

1. Is the user dragging or flinging it, or is it a moving part they can interrupt (a toggle knob, a tab indicator, a sheet)? Use a spring (motion-springs).
2. Does it represent time passing (progress bar, hold-to-confirm, countdown) or loop forever (spinner, shimmer)? Use **linear**. One exception: a Playful spinner eases in and out of every turn (token `loader`), so it whips round and rests a beat between turns.
3. Is it entering or leaving the screen (menu, toast, tooltip, modal, new item)? Use **ease-out**. Where a spring library is available, its position and scale take the personality's spring instead and only opacity and blur keep the curve (motion-springs says exactly when).
4. Is it already on screen and moving or resizing on its own (a reorder, an expanding card, a panel changing height)? Use **ease-in-out**. One exception: a surface that moves as navigation (a sheet or screen opening, closing, growing a step or morphing) takes the `surface` token from motion-foundations instead.
5. Is it only color, background, border or shadow (hover, selected state)? Use **ease** (gentle both ends).
6. Never ease-in for UI.

### The curves

Built-in CSS keywords are too weak to read as intentional. Use these tokens (`motion-foundations/references/tokens.json`):

| Token | Value | Use for |
|---|---|---|
| ease.out | `cubic-bezier(0.22, 1, 0.36, 1)` | enter, exit, any state change of a thing appearing |
| ease.inOut | `cubic-bezier(0.65, 0, 0.35, 1)` | moving or resizing something on screen |
| ease.hover | `cubic-bezier(0.25, 0.1, 0.25, 1)` (CSS `ease`) | color, background, shadow, border |
| ease.linear | `linear` | progress, time, loops |
| ease.springLike | `cubic-bezier(0.2, 0, 0, 1)` | a CSS stand-in for a spring where no spring is possible |

### Fixing a curve

- If it feels slow, shorten the duration first. Changing the curve is the second step.
- If a cross-fade still looks like two objects after tuning, add a small blur (the personality's blur token) during the swap; it makes them read as one.
- One component, one curve family. A drawer that opens on one curve and resizes on another reads as two objects.

## Personality

The tree does not change with personality: entrances are ease-out in every product. What changes is how hard the curve leans and where springs take over.

| | Calm | Balanced | Playful | Quick |
|---|---|---|---|---|
| Entrances | gentle ease-out (0.25, 0.6, 0.2, 1) | ease.out | a short spring with bounce (motion-springs); a curve only with a sharp start (0.1, 1, 0.25, 1) | sharpest ease-out (0.16, 1, 0.3, 1) |
| On-screen moves the user cannot interrupt (step 4) | ease.inOut | ease.inOut | spring with visible settle | spring with bounce 0 |
| Hover | ease.hover, color only | ease.hover | ease.hover, small lift allowed on primary targets | ease.hover, color only |
| Overshoot from a curve (`cubic-bezier` with y over 1) | never | never | allowed on rare hero moments | never |

## Before and after

```css
/* Before: ease-in on an entrance: the toast hesitates, then rushes */
.toast { animation: slide-in 300ms ease-in; }

/* After: arrives at once and settles */
.toast { animation: slide-in 240ms cubic-bezier(0.22, 1, 0.36, 1); }
```

```tsx
// Before: Motion's default tween curve on a card that expands in place
<motion.div layout transition={{ duration: 0.3 }} />

// After: already on screen and resizing, so in-out
<motion.div layout transition={{ duration: 0.3, ease: [0.65, 0, 0.35, 1] }} />
```

## Done when

- No ease-in anywhere in the UI.
- Every entrance and exit uses ease-out; every on-screen move uses ease-in-out or a spring.
- Loops and time use linear; nothing else does. The Playful spinner is the one loop with a curve, and its pause comes from that curve, never from a delay.
- Curves come from the tokens, not from built-in keywords.

Search your code for each of these before reporting:

| Found | Replace with |
|---|---|
| `ease-in` or a curve that starts slow on anything the user sees arrive or leave | The mood's ease-out token |
| A bare keyword (`ease`, `ease-out`, `ease-in-out`) on movement | The token curve for that role |
| `linear` on anything that is not a loop or time passing | Ease-out (entering, leaving) or ease-in-out (moving on screen) |
| `ease-in-out` on an entrance or an exit | Ease-out |
| A hand-written `cubic-bezier` with a value above 1 or below 0, outside a rare Playful hero moment | A spring from motion-springs, at the mood's bounce |
| A sheet, modal or screen in navigation on its own curve | The `surface` token (motion-foundations) |

## Common mistakes

- `ease-in-out` on everything because it is "smooth". On an entrance it starts slow and reads as lag.
- `linear` on UI movement. It looks mechanical everywhere except loops and progress.
- Bouncy cubic-bezier overshoot on a calm product's buttons.
- Timing a text-color change against a moving highlight: they never line up. Change color with the highlight, not after it.
- Tuning the curve for an hour when the duration was the problem.

## Example prompts

- "This popover feels sluggish when it opens. Fix the animation."
- "Which easing should I use for a toast?"
- "Review the transitions in this component."

---
Made by Zipzap, the design team behind fintech and AI products. More skills: zipzap.design/skills
