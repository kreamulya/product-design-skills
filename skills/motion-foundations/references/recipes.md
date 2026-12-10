# Recipes (React, Motion)

Worked code for the cases agents most often get wrong. Every number comes from `tokens.json`; change the personality and every recipe changes with it. Copy the shape, not the markup.

## Read the personality once

```tsx
import tokens from "./tokens.json";
type Mood = keyof typeof tokens.personality; // "calm" | "balanced" | "playful" | "quick"

function kit(mood: Mood) {
  const p = tokens.personality[mood];
  const s = (ms: number) => ms / 1000;
  return {
    p,
    spring: (size: "small" | "medium" | "large", bounce = p.spring[size].bounce) =>
      ({ type: "spring", visualDuration: s(p.spring[size].duration), bounce }) as const,
    curve: (ms: number) => ({ duration: s(ms), ease: p.easeOut as [number, number, number, number] }),
    enterMs: p.enter.duration,
    exitMs: Math.round(p.enter.duration * tokens.exitFactor),
    gap: s(p.stagger),
  };
}
```

A product with a mood switch passes `mood` down and reads through `kit(mood)`. No literal that belongs to one personality appears in a component.

## A new element (the entrance every new element needs)

Use for anything that was not on screen before this change: a row, an icon, a second line, a chip, a back button. Opacity and blur run on a curve; position and scale run on the small spring, so Playful lands with its swing and Calm glides.

```tsx
function Enter({ mood, show, index = 0, after = 0, children }: Props) {
  const k = kit(mood);
  const delay = after + index * k.gap;            // after = when its room exists, in seconds
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: k.p.enter.travel, scale: k.p.enterScale, filter: `blur(${k.p.blur}px)` }}
          animate={{
            opacity: 1, y: 0, scale: 1, filter: "blur(0px)",
            transition: {
              opacity: { ...k.curve(k.enterMs), delay },
              filter: { ...k.curve(k.enterMs), delay },
              y: { ...k.spring("small"), delay },
              scale: { ...k.spring("small"), delay },
            },
          }}
          exit={{
            opacity: 0, y: k.p.enter.travel * tokens.exitTravel, filter: `blur(${k.p.blur}px)`,
            transition: k.curve(k.exitMs),          // starts at once: no delay, no bounce
          }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

- It mounts with `initial`. Never render it first and animate later.
- The exit starts on the frame of the tap. A delay followed by a short fade reads as a blink.
- On text, write the blur in em (`blur × 0.018em`) so it scales with the type.

## New elements inside a surface that grows

A sheet going from step 1 to step 2 opens room for two rows. The surface moves on one spring; the rows are not revealed by it, they enter in it.

```tsx
const k = kit(mood);
const size = fits(k.p.spring.large.duration) ? "large" : fits(k.p.spring.medium.duration) ? "medium" : "small";
const surface = k.spring(size, touchesEdges ? 0 : undefined);  // bounce 0 only if it ends edge to edge; a floating sheet keeps the base bounce
const roomAt = surface.visualDuration * tokens.enterAfter;       // when the room is open enough to enter
// fits = (ms) => ms <= tokens.duration.morphMax: step down a spring token until it fits; never min() a new number

<motion.div style={{ height }} /* measured, animated on `surface` */>
  <Header />
  {rows.map((row, i) => (
    <Enter key={row.id} mood={mood} show={step === 2} index={i} after={roomAt}>
      <Row {...row} />
    </Enter>
  ))}
  <MainButton />
</motion.div>
```

- Order: reading order, top to bottom, unless the opening edge clearly reaches them the other way and they are not text.
- If the rows have no surface of their own, keep them inside the open room with a soft-edged mask on the same spring. The mask only hides what has no room yet; the `Enter` still plays.
- The surface lands within `duration.morphMax`. The rows start before it lands and may finish after it: their entrance is what the user came for. Text replaced in the same change is timed like a new element.
- An icon inside a row rides in with its row; it needs its own entrance only when it arrives alone.
- The way back: every row starts its exit on the tap, and the mask still follows the closing edge. The surface starts closing on the same frame, so the room never stands empty and open.
- A still copy used only for measuring is `aria-hidden` and `inert`, so its buttons cannot be reached.

## An element that comes out from behind the main one

A second tile, a card behind a card, a badge behind an avatar. It starts under the main element, at its centre, and travels to its place.

```tsx
<motion.div
  style={{ zIndex: 0 }}                                         // one layer below the main element
  initial={{ opacity: 0, x: -offsetX, rotate: 0, scale: k.p.enterScale }}
  animate={{ opacity: 1, x: 0, rotate: tilt, scale: 1,
    transition: { default: k.spring("small"), opacity: k.curve(k.enterMs) } }}
  exit={{ opacity: 0, x: -offsetX, rotate: 0,
    transition: { default: k.spring("small", 0), opacity: k.curve(k.exitMs) } }}
/>
```

The exit fades over the whole trip back. Never hold it opaque and cut it at the end.

## Text replaced in place

Old and new share one grid cell; both are on screen for a moment. Never `mode="wait"`.

```tsx
<span style={{ display: "grid" }}>
  <AnimatePresence initial={false}>
    <motion.span
      key={text}
      style={{ gridArea: "1 / 1" }}
      initial={{ opacity: 0, y: k.p.textTravel * dir, filter: `blur(${k.p.blur * 0.018}em)` }}
      animate={{ opacity: 1, y: 0, filter: "blur(0em)", transition: k.curve(k.enterMs) }}
      exit={{ opacity: 0, y: -k.p.textTravel * dir, filter: `blur(${k.p.blur * 0.018}em)`, transition: k.curve(k.exitMs) }}
    >
      {text}
    </motion.span>
  </AnimatePresence>
</span>
```

`dir` is 1 going forward and -1 going back, so the way back is the way in reversed.

## Press

```tsx
<motion.button
  whileTap={{ scale: k.p.pressScale, transition: k.curve(tokens.press.in) }}
  transition={k.spring("small")}                                 // the release
/>
```

Add the tint layer from the `press` token on buttons and menu items.
