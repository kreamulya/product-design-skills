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
const r = k.p.resize;                                            // token `resize`: at rest inside the 400 ms ceiling
const surface = { type: "spring", visualDuration: r.duration / 1000, bounce: touchesEdges ? 0 : r.bounce } as const;
const roomAt = (r.duration / 1000) * tokens.enterAfter;          // the first row starts here; the next one a stagger later
// each row: left = min(enter.duration, morphMax - its start); under enterMin, halve the gap (references/navigation.md)
// pass `left` to Enter: opacity and blur over left; y and scale on { visualDuration: left * tokens.enterSpring, bounce: min(small.bounce, 0.3) }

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
- The surface uses `resize` in every personality and the same spring on the way back. It is at rest inside `duration.morphMax`, and so is the last row: pass each `Enter` the duration that is left, never its full token if that would land after 400 ms.
- Text replaced in the same change swaps on the tap with the `swap` token.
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

A title, a paragraph, a button label. Old and new share one grid cell and are both on screen for a moment; never `mode="wait"`. The values are exact (token `swap`), scaled by the personality's `durationScale`.

```tsx
function Swap({ mood, text, dir = 1, heading = false }: SwapProps) {
  const k = kit(mood);
  const ms = (base: number) => base * k.p.durationScale;
  const travel = k.p.textTravel * (heading ? tokens.swap.headingTravel : 1);
  const blur = `blur(${(k.p.blur * 0.018).toFixed(3)}em)`;      // in em: scales with the type
  return (
    <span style={{ display: "grid" }}>
      <AnimatePresence initial={false}>
        <motion.span
          key={text}
          style={{ gridArea: "1 / 1" }}
          initial={{ opacity: 0, y: travel * dir, filter: blur }}
          animate={{ opacity: 1, y: 0, filter: "blur(0em)" }}
          exit={{ opacity: 0, y: -travel * dir, filter: blur, transition: k.curve(ms(tokens.swap.out)) }}
          transition={{
            y: k.spring("small", Math.min(k.p.spring.small.bounce, tokens.swap.bounceMax)),
            opacity: k.curve(ms(tokens.swap.in)),
            filter: k.curve(ms(tokens.swap.blur)),
          }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
```

- Balanced: the new line rises 5 px (a heading 10) on the 300 ms spring, opacity 200 ms, blur 0.072 em clearing in 220 ms; the old one leaves 5 px up in 150 ms.
- `dir` is 1 going forward and -1 going back, so the way back is the way in reversed.
- Title, paragraph and button label of one step swap on the tap; the paragraph starts half a `stagger` after the title. No other delay.
- If the two texts differ in height, the cell takes the taller one or the box resizes on the surface's spring; the text itself never scales.

## Press

```tsx
<motion.button
  whileTap={{ scale: k.p.pressScale, transition: k.curve(tokens.press.in) }}
  transition={k.spring("small")}                                 // the release
/>
```

Add the tint layer from the `press` token on buttons and menu items.
