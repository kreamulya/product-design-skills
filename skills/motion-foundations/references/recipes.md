# Recipes (React, Motion)

`kit.tsx` in this folder is the foundations as code. Copy `kit.tsx` and `tokens.json` next to your components, wrap the screen in `<Mood mood={mood}>`, and build from these parts. Do not write your own text swap, icon swap, press, entrance or surface spring, and do not change a number: that is how every screen of a product ends up moving the same way.

| You need | Use |
|---|---|
| A surface to open, close, grow or morph | `useKit().surface()`; `surface(true)` when it ends edge to edge |
| A new element (row, icon, chip, button, card) | `<Enter show slot>` |
| The times for several new elements | `enterSlots(mood, count)` |
| Text replaced in place: a heading (`heading`), a paragraph, a label | `<SwapText text>` |
| A heading that changes outside navigation (a result, a status): letter by letter, in a wave | `<SwapText heading roll text>` |
| One word changing inside a line | `<SwapText inline>` |
| Two unrelated icons in one place | `<SwapIcon state>` |
| A button | `<Press dark onPress>` |
| Playful squash on a tile, card or icon button, outside navigation only | `useSquash()` |
| A loader | `<Spinner>` |
| Any other number | `useKit().p` (the mood's tokens), `spring(size)`, `curve(ms)` |

## A sheet that goes to its next step

```tsx
function Sheet({ mood }: { mood: MoodName }) {
  const [step, setStep] = useState<1 | 2>(1);
  const go = (to: 1 | 2) => setStep(to);                                          // state changes on the tap
  const k = useKit();
  const slots = enterSlots(mood, 3);                                               // back button, row, row: reading order
  return (
    <motion.div animate={{ height: step === 1 ? h1 : h2 }} transition={k.surface()} style={{ overflow: "hidden" }}>
      <Enter show={step === 2} slot={slots[0]}><Press ariaLabel="Back" onPress={() => go(1)}><BackIcon /></Press></Enter>
      <h2><SwapText heading text={step === 1 ? "Welcome" : "Sync your data"} /></h2>
      <p><SwapText delay={k.p.stagger / 2000} text={step === 1 ? "..." : "..."} /></p>
      {rows.map((row, i) => (
        <Enter key={row.id} show={step === 2} slot={slots[i + 1]} text><Row {...row} /></Enter>
      ))}
      <Press dark onPress={() => go(2)}><SwapText text={step === 1 ? "Get started" : "Continue"} /></Press>
    </motion.div>
  );
}
```

- The surface animates its measured height on `surface()`: height is allowed here, a surface resizing is one of the named exceptions.
- Rows with no surface of their own sit behind a soft-edged mask tied to the same height value; the soft edge is `maskEdge` (24 px) wide. The mask only hides what has no room yet; `Enter` still plays.
- Going back, every `Enter` leaves from the tap and the sheet starts closing on the same frame. This is the rule for a step back; "contents stay until the edge reaches them" is for a list group folding, not for navigation.
- A still copy used only for measuring is `aria-hidden` and `inert`.

## An element that comes out from behind the main one

```tsx
<Enter show={step === 2} slot={slots[0]} from={{ x: -offset, rotate: -tilt }} style={{ position: "absolute", zIndex: 0 }}>
  <Tile />
</Enter>
```

It starts under the main element and travels to its place; `Enter` fades it over the whole trip back.

## A kept element that changes pose

A tile that tilts, a picture that moves and grows, a row that shifts: it rides the surface's own spring, `k.surface()`, so it lands with the surface. In Playful that gives it the surface's swing; several kept elements share that one spring and one start, so they still land together. When the surface itself is edge to edge (`surface(true)`), they ride that flat value too.

## An icon that changes

```tsx
<SwapIcon state={saved ? "check" : "plus"}>{saved ? <Check /> : <Plus />}</SwapIcon>
```

The same shape at another angle (a chevron, plus to close) rotates instead, the shortest way, on `k.spring("small", Math.min(k.p.spring.small.bounce, 0.35))`.

## Reduced motion on a surface that resizes

The size does not animate and does not jump: two still copies of the surface, keyed by state, cross-fade over `duration.press` (150 ms), and the size changes under the fade. The copy that is leaving is `inert` from the first frame. `Enter`, `SwapText` and `SwapIcon` already fall back to a fade on their own.

## A hero that keeps moving after it arrived

A row that steps along, a mark that advances: this is not navigation any more. Each step moves on `k.spring("medium")`, all its members on one value so they land together, with `heroRest` (2400 ms) between steps. Under reduced motion it stops stepping.
