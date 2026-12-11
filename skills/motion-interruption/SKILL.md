---
name: motion-interruption
description: How UI motion should behave when the user changes their mind mid-animation - continue from the current position and speed toward the new target instead of snapping or restarting; transitions and springs instead of keyframes for interactive state; the two phases of a gesture and when a gesture commits. Use when hover, open/close, toggles, tabs, drags or swipes "jump", "snap", "restart", "glitch when clicked quickly" or "feel laggy" ("interrupt", "reverse", "cancel animation", "drag", "swipe to dismiss", "velocity").
license: MIT
metadata:
  author: Zipzap (zipzap.design)
  version: "1.2"
  section: motion
  role: foundation
  layer: atom
  platforms: "any"
---

# Interruption

The idea: the user is always allowed to change their mind. Motion continues from wherever it is, at the speed it has, toward the new target.

## Use when / not when

- Use: any state the user controls and can change again before the animation ends: hover, open/close, toggles, tabs, selection, drags, swipes, sheets.
- Not: one-shot sequences the user cannot affect once started (a success animation, a first-load reveal). Those may use keyframes.

## The lesson

Real objects never teleport. If you push a door and then pull it back halfway, it slows and reverses from where it is. Interfaces that snap to the start of the closing animation, or finish opening before they agree to close, feel like they are ignoring you, and quick users feel it most. Interruptibility is what makes motion feel like it belongs to the user rather than to the designer. It is also invisible when done right: nobody praises a menu for closing smoothly halfway through opening, but everybody notices the one that jumps.

## Rules

### Pick the tool that can reverse

| Tool | On interruption | Use for |
|---|---|---|
| CSS transition | reverses from the current value (on a shortened timer, no inertia) | hover, open/close, selected, small state |
| Spring (Motion, Reanimated, SwiftUI) | keeps its velocity and turns to the new target | anything physical, large or gesture-driven |
| CSS keyframes / one-shot tweens | restarts from the first frame or jumps to the end | one-shot sequences only |

- A keyframe animation on hover, `.open`, `.active` or a toggle is a bug.
- When an animation starts while another is running, start from the live on-screen value, never from the stored start value. A one-off kick on user state (a pop, a shake, a stretch) is written as keyframes that begin at the live value (`[null, peak, end]` in Motion).
- Two states of one swap (icon, word, digit) overlap in one place and cross-fade; nothing is taken out of the layout and repositioned mid-swap.
- Do not block input until an animation ends. Everything visible is clickable immediately.
- The state changes on the click; the animation only shows it. Never wait for an animation to end to set state, never queue a click.
- New content does not wait for the old to finish leaving: both move at once. (A page change may fade the old page out first, if that fade is very short, about 100 ms, and a click during it still retargets.)
- A closing overlay stops catching clicks the moment it starts closing, not when it has faded.
- A child never outlives its parent. When a popover, sheet, menu or screen closes, everything it owns that is still visible or still moving (an enlarged picture on its way back to a thumbnail, a tooltip, a toast it raised, anything rendered in a portal) fades out with it on the parent's exit timing and stops catching clicks at once. Nothing keeps travelling to a place that is gone.
- On every change, cancel the timers and end callbacks of the previous one, and check the current state before unmounting anything: quick toggles must not leave a stale timer that closes or reopens it later.
- Escape closes an opening dialog, menu or sheet at any point, and focus goes back to its trigger.

### Gestures have two phases

1. **Finger down**: the element follows the finger 1:1. No easing, no spring, no lag.
2. **Release**: a spring takes over, starting with the finger's velocity, toward wherever the gesture decided.

- Small movements are not gestures yet: start a drag after a few pixels (about 3 to 10), so taps are not stolen.
- Commit on distance OR velocity: a short fast flick dismisses as surely as a long slow drag (velocity threshold about 500 px/s).
- Light, reversible actions may commit mid-gesture once a threshold is crossed. Destructive actions commit only on release.
- Past an edge, resist instead of stopping (rubber-band: move a fraction of the finger, then spring back).
- Dismiss along the axis the element came in on: a sheet from the bottom swipes down, a toast from the right swipes right.
- When the gesture does not commit, it snaps back quickly; a slow return feels like the interface arguing.
- Controls inside a draggable surface stay tappable (the few-pixel rule), and a scrolling row inside it keeps its own axis.
- A sheet with scrolling content drags only when that content is scrolled to the top; for about 100 ms after a fast scroll reaches the top, a pull still scrolls, so the momentum of a scroll never closes the sheet.
- A dragged element is never clipped by its own container; only the edge of the screen clips it.
- One finger owns a drag: a second touch while dragging is ignored until release, or the sheet jumps to the new finger.
- With snap points, release goes to the nearest one, but the flick counts: a fast flick skips a point or closes the sheet.
- Everything that reacts to the drag (backdrop, the screen behind receding, its corner radius) is derived from drag progress, never run as a separate animation, so 40 percent down is 40 percent of the way back.
- Press-and-hold to confirm fills at a linear pace (it shows time passing) and snaps back fast on early release.

## Personality

| | Calm | Balanced | Playful | Quick |
|---|---|---|---|---|
| Release spring | bounce 0, soft and a little longer | small settle | carries flick velocity into a visible overshoot | bounce 0, short |
| Rubber-band at edges | stiff (about 0.15 of the finger) | about 0.3 | looser, about 0.45 | stiff, about 0.15 |
| Dragged card tilt | none | a few degrees | follows an arc (about 10 degrees) | none |
| Reversal of hover/open | quiet | quiet | may add a small settle | instant feel |

Interruptibility itself is not a style choice: every personality must reverse smoothly.

## Before and after

```css
/* Before: keyframes on open: close it mid-way and it jumps */
.panel.open { animation: panel-in 300ms ease-out forwards; }
.panel      { animation: panel-out 200ms ease-out forwards; }

/* After: a transition reverses from wherever it is */
.panel      { opacity: 0; transform: translateY(8px); transition: opacity 180ms, transform 180ms; transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
.panel.open { opacity: 1; transform: none; transition-duration: 260ms; }
```

```tsx
// Before: the sheet animates only after the finger lifts, and ignores flick speed
onDragEnd={() => animate(y, shouldClose ? height : 0, { duration: 0.3 })}

// After: tracks the finger 1:1 while dragging; on release a spring carries the finger's speed
<motion.div drag="y" dragConstraints={{ top: 0 }} dragElastic={0.3} style={{ y }}
  onDragEnd={(_, info) => {
    const close = info.offset.y > height * 0.3 || info.velocity.y > 500;
    animate(y, close ? height : 0, { type: "spring", visualDuration: 0.35, bounce: 0, velocity: info.velocity.y });
  }} />
```

## Done when

- Toggling any state twice quickly (hover in and out, open and close) never jumps or restarts.
- No keyframe animation is attached to user-controlled state.
- Dragged elements follow the finger with no lag, and release continues the finger's speed.
- A fast short flick commits the same as a long drag.
- Nothing blocks clicks while it animates.
- Spam test: clicking any control many times without stopping never jumps, and it always ends in the right state.
- Interrupted at about 30 and 70 percent of its run (close while opening, open while closing, switch to a third tab), no frame moves far more than the frames around it.

Search your code for each of these before reporting:

| Found | Replace with |
|---|---|
| `@keyframes` or a keyframe array on hover, open/close, selected or any state the user controls | A transition or a spring to the new target |
| A keyframe array that starts from a fixed value | Start from the live value (`[null, peak, end]`) |
| State changed in an animation's completion callback | Change it on the click |
| `disabled` or `pointer-events: none` held until an animation ends | Remove it; a closing overlay stops catching clicks at once |
| A value `set()` right before `animate()` | `jump()`, then animate |
| A dismiss decided by distance alone | Distance or speed: a fast short flick commits |
| A timer started on a change and never cleared | Clear it on every change and on unmount |

## Common mistakes

- Keyframes for hover and open/close, because they were easier to write.
- Disabling a button until its animation ends.
- Starting a new animation from the original start value, so the element teleports back first.
- Easing applied while the finger is down, so the element trails behind it.
- Dismissing only on distance, so quick flicks bounce back.
- Waiting for the old content to leave before the new one enters, or an overlay that still swallows clicks while it fades out.
- A portaled child (a zoomed image, a tooltip) that finishes its own animation after its parent has closed.
- Moving a value to a start position by setting it right before animating: the library reads the jump as speed and the motion overshoots. Teleport without velocity (Motion `jump()`), then animate.

## Example prompts

- "When I hover in and out quickly the card jumps."
- "Make this bottom sheet draggable and dismissible."
- "The menu glitches if I click the button twice fast."

---
Made by Zipzap, the design team behind fintech and AI products. More skills: zipzap.design/skills
