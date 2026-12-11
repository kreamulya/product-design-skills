---
name: motion-springs
description: When to use a spring instead of an easing curve, and how to set one as duration + bounce - bounce from the product's personality, never on color, opacity or exits. Use when adding spring physics, tuning "bouncy", "springy", "snappy" or "too wobbly" motion, converting stiffness and damping, or animating drags, sheets, toggles and press states in CSS, Motion, Reanimated or SwiftUI ("spring", "bounce", "stiffness", "damping", "overshoot").
license: MIT
metadata:
  author: Zipzap (zipzap.design)
  version: "1.2"
  section: motion
  role: foundation
  layer: atom
  platforms: "any"
---

# Springs

The idea: a spring is motion with weight. Use it for anything the user moves or can interrupt, and let the product's character decide how much it bounces.

## Use when / not when

- Use: anything the user drags, flicks or can interrupt; physical objects (sheets, cards, toggles, indicators); moments that should feel alive.
- Not: color, opacity, blur or shadow changes (they have no weight; use a curve). Not progress or loops (linear). Not one-shot announcements where a curve is simpler (motion-easing).

## The lesson

A curve is a timer: it has a fixed start and end, so if the user changes their mind halfway it either jumps or restarts. A spring has no timer, only a target. Interrupt it and it keeps its current speed and turns toward the new target, which is exactly how real objects behave and why springs feel responsive. Bounce is the spring's personality: none feels precise and serious, a little feels brisk, a lot feels toy-like. Bounce is the personality's, and a cause decides only two things: what swings (the thing that changed, not what moves along with it) and whether there may be more than the base (a fling adds a little, because the finger gave it energy). Closing and leaving never bounce, whoever triggered them.

## Rules

### Spring or curve, by role

| Role | Use |
|---|---|
| The user moves it (drag, flick, press, swipe) | spring, carrying the gesture's velocity |
| It moves and can be interrupted mid-way (toggle knob, tab indicator, sheet) | spring; a small state change written in CSS may use a transition, which also reverses (motion-interruption) |
| It appears or leaves (menu, popover, toast, modal, new item) | written in CSS: a transition with ease-out, at the duration from motion-timing. Written in a spring library: position and scale on the personality's spring for its size, opacity and blur on a curve. Playful is always the spring, so the size overshoots. Exits: no bounce (a curve, or a spring at bounce 0 where it must stay interruptible) |
| It shows time passing | linear |
| Color, opacity, blur, shadow | curve, never a spring with bounce. One exception: when a whole change is driven by one progress value at bounce 0 (a morph, a drag), opacity and blur may be read from that progress over a part of its range (clamped to 0 to 1), so they reverse with it; with any bounce they keep their own curve |

### Writing a spring

- Always as **duration + bounce**, both from the token table below: the size picks the row, the personality the column. Spring durations run longer than the curve ranges in motion-timing, because a spring spends the end of its time settling, when the element is already almost in place.
- The duration is perceived, not total: the spring keeps settling a little after it. Never wait for it to fully settle before showing the next thing.
- Bounce scale: 0 = no overshoot; 0.15 = brisk tail, not visibly bouncy; 0.3 = visibly bouncy; 0.4 and up = cartoon, only on small parts in Playful.
- Every move uses the personality's base bounce, whether a button or a gesture started it, never lower "to be safe"; flick velocity may add a little.
- The swing is relative: an overshoot is a share of the distance, a squash or pop a share of the element's size, so it shrinks with them. A sheet barely overshoots in pixels even at the same bounce; very small parts (checkbox, radio, icon) take a smaller squash share than a toggle knob.
- Overshoot needs room. A part that would pass the edge of its track or bar springs with bounce 0 and takes the swing into its shape (table under Personality); a surface that ends edge to edge has no room at all (motion-foundations).
- Parts of one component share one spring. Set it once per surface (for Motion, `MotionConfig transition`).
- If a library only takes stiffness and damping, convert (see `motion-foundations/references/platforms.md`). Library defaults are often bouncier than they look.

### Spring tokens (`motion-foundations/references/tokens.json`)

| Size | Calm | Balanced | Playful | Quick |
|---|---|---|---|---|
| small (press, toggle, icon, badge) | 360 ms, bounce 0 | 300 ms, 0.2 | 260 ms, 0.45 | 200 ms, 0 |
| medium (popover, card) | 460 ms, 0 | 400 ms, 0.15 | 340 ms, 0.35 | 240 ms, 0 |
| large (a big element outside navigation: a sheet settling after a drag) | 560 ms, 0 | 500 ms, 0.1 | 440 ms, 0.28 | 320 ms, 0 |

Springs on text (letters, digits, words) cap bounce at 0.35 in every personality: past that, glyphs jitter.

These three are not for navigation. A sheet, modal or screen that opens, closes, grows or morphs takes the `surface` token, and a tab pill moving with it takes the same token at bounce 0 (motion-foundations, `references/navigation.md`).

## Personality

- **Calm**: bounce 0 everywhere. Longer, softer springs; in navigation a slow-down curve instead of a spring. Character comes from continuity, not wobble.
- **Balanced**: a gentle settle (0.1 to 0.2). Visible only if you look for it.
- **Playful**: short springs with a visible swing: 0.45 on small parts, 0.35 on medium, 0.28 on large surfaces. Fast, with impact: a Playful spring never drags. Which elements swing and which stay flat is decided in motion-foundations. Where an overshoot would poke out, the swing goes into the element's shape instead:

| No room for overshoot | Where the swing goes |
|---|---|
| Toggle knob | a clear but small swing: about 1.2x long on the way, 0.92x as it lands, settled in about 360 ms (more reads as jelly); a capsule stretched by its width, so its ends stay round (scaleX would make an oval) |
| Selection pill / indicator | squashes as it lands (a little wider, then back), along the bar only, on the fill only |
| Checkbox, radio, small button | a short scale pop on the box |
| Popover, menu, modal, toast | they have room: the size overshoots from the trigger corner or edge, plus the entrance squash |

  Squash only along the axis the element travels on. A knob or pill sits inside a track or bar; growing it on the other axis pushes it out of its container.

- **Quick**: bounce 0 everywhere, short springs. Springs are still used for interruptibility, never for character.

## Before and after

```tsx
// Before: a timed tween on a toggle knob: flick it twice and it restarts and jumps
<motion.span animate={{ x: on ? 20 : 0 }} transition={{ duration: 0.3, ease: "easeInOut" }} />

// After: a spring keeps its speed when flipped again mid-way. Bounce 0: the knob has no room to
// overshoot its track, so the character is a short stretch of the knob instead: its width, around
// its center, so the capsule keeps round ends (a scaleX would squash them into an oval).
<motion.span animate={{ x: on ? 20 : 0 }} transition={{ type: "spring", visualDuration: 0.3, bounce: 0 }}>
  <motion.span className="knob" /* radius: half its height */
    animate={{ width: [null, 25, 22] }} transition={{ duration: 0.26 }} style={{ x: "-50%", left: "50%" }} />
</motion.span>
```

```tsx
// Before: the sheet bounces as it closes
<motion.div animate={{ y: open ? 0 : "100%" }} transition={{ type: "spring", bounce: 0.4 }} />

// After: the kit's surface token (balanced: 240 ms, bounce 0.1); closing takes the same token
// at bounce 0, and the background fade is a curve on the sheet's own timing
<motion.div animate={{ y: open ? 0 : "100%" }} transition={k.surface(!open)} />
<motion.div animate={{ opacity: open ? 1 : 0 }} transition={{ duration: k.p.surface.duration / 1000, ease: k.easeOut }} />
```

## Done when

- Every spring is written as duration + bounce, and the values match the personality and size.
- Nothing serious (money, errors, destructive actions) bounces.
- Color, opacity and blur never spring with bounce.
- Interrupting any spring mid-way continues smoothly, with no jump.
- Follow-up UI starts at the perceived duration, not after the spring settles.

Search your code for each of these before reporting:

| Found | Replace with |
|---|---|
| `stiffness`, `damping` or `mass` | Duration + bounce from the spring tokens |
| A spring with no values (the library default) | The token for the element's size and the mood |
| Bounce above 0 on opacity, color, blur or an exit | A curve, or the same spring at bounce 0 |
| Bounce on money, an error or a destructive action | Bounce 0 |
| A next step started from a spring's completion callback | Start it at the spring's duration |
| `small`, `medium` or `large` on a sheet, modal or screen in navigation | The `surface` token (motion-foundations) |
| Bounce on each member of a group that moves because of one change | One flat follow spring for all; the swing goes to the cause |

## Common mistakes

- Library default springs shipped as they are (often bounce about 0.3): fine for a toy, wrong for a bank.
- Springing opacity, so the element flickers past fully visible.
- Big bounce on large surfaces.
- A bouncy spring on every member of a group that moves together: each travels a different distance, so the swings land out of phase and the group wobbles. Swing the cause, move the followers flat.
- A bouncy spring on a toggle knob, so it pokes out of its track. Or a squash on the wrong axis: a knob or tab pill that grows taller or flatter than its track.
- Chaining the next step on the spring's completion callback, which fires late.
- Stiffness and damping copied from a demo, so no one can say what personality they encode.

## Example prompts

- "Make this toggle feel snappier."
- "The bottom sheet is too bouncy."
- "Convert these stiffness and damping values to something consistent."

---
Made by Zipzap, the design team behind fintech and AI products. More skills: zipzap.design/skills
