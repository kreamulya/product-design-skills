// The motion kit (React, Motion). Copy this file and tokens.json next to your components and
// import from it. These are the foundations themselves: a text swap, an icon swap, a press, an
// entrance, a surface spring. Use them as they are; do not write your own version of anything
// here, and do not change a number. A product with a mood switch passes `mood` once, to <Mood>.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import tokens from "./tokens.json";

export type MoodName = keyof typeof tokens.personality; // "calm" | "balanced" | "playful" | "quick"
type Bezier = [number, number, number, number];
type Size = "small" | "medium" | "large";
const s = (ms: number) => ms / 1000;

const MoodContext = createContext<MoodName>("balanced");
export function Mood({ mood, children }: { mood: MoodName; children: ReactNode }) {
  return <MoodContext.Provider value={mood}>{children}</MoodContext.Provider>;
}

/** Every number a component may need, for the current mood. */
export function useKit() {
  const name = useContext(MoodContext);
  const p = tokens.personality[name];
  const reduced = useReducedMotion() ?? false;
  const easeOut = p.easeOut as Bezier;
  const spring = (size: Size, bounce: number = p.spring[size].bounce) =>
    ({ type: "spring", visualDuration: s(p.spring[size].duration), bounce }) as const;
  /** A curve, in ms at Balanced; scaled by the mood. For opacity, blur and color. */
  const curve = (ms: number) => ({ duration: s(ms * p.durationScale), ease: easeOut }) as const;
  /** The one spring for every surface: a sheet or modal opening, closing, growing, morphing.
   *  At rest inside the mood's ceiling (400 ms, Calm 450). Edge to edge: no overshoot. Calm moves on
   *  its slow-down curve instead of a spring. */
  const glide = "ease" in p.surface ? (p.surface.ease as Bezier) : null; // Calm: a long slow-down curve
  const surface = (edgeToEdge = false) =>
    glide
      ? ({ duration: s(p.surface.duration), ease: glide } as const)
      : ({ type: "spring", visualDuration: s(p.surface.duration), bounce: edgeToEdge ? 0 : p.surface.bounce } as const);
  const textBlur = `blur(${(p.blur * 0.018).toFixed(3)}em)`; // in em: scales with the type
  return { name, p, reduced, easeOut, glide, spring, curve, surface, textBlur };
}

export type Slot = { delay: number; seconds: number };
/** When each of `count` new elements enters during navigation, so the last one is at rest inside
 *  the ceiling: the first at enterAfter of the surface, the next a stagger later (the gap halves
 *  until every entrance has at least enterMin). Reading order. */
export function enterSlots(mood: MoodName, count: number): Slot[] {
  const p = tokens.personality[mood];
  const start = Math.min(p.surface.duration * tokens.enterAfter, tokens.enterAfterMax);
  let gap = p.stagger;
  const left = (i: number) => Math.min(p.enter.duration, p.ceiling - (start + i * gap));
  while (count > 1 && left(count - 1) < tokens.enterMin && gap > 8) gap /= 2;
  return Array.from({ length: count }, (_, i) => ({ delay: s(start + i * gap), seconds: s(Math.max(left(i), 120)) }));
}

/** A new element: anything that was not on screen before this change. It mounts invisible and
 *  arrives with opacity, blur, travel and scale together; it leaves from the frame of the tap.
 *  Inside navigation pass its `slot` from enterSlots; outside, leave it out. */
export function Enter({ show, slot, from, text = false, style, children }: {
  show: boolean;
  slot?: Slot;
  /** Where it comes from, in px; default: from below by the mood's enter.travel. */
  from?: { x?: number; y?: number; rotate?: number };
  /** Bare text: blur in em instead of px. */
  text?: boolean;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const k = useKit();
  const e = k.p.enter;
  const blur = text ? k.textBlur : `blur(${k.p.blur}px)`;
  const clear = text ? "blur(0em)" : "blur(0px)";
  const delay = slot?.delay ?? 0;
  // The element is readable early and sharpens after: opacity takes 0.7 of the time, blur all of it.
  const time = slot?.seconds ?? s(e.duration);
  const fade = { duration: time * tokens.enterFade, ease: k.easeOut, delay };
  const clearing = { duration: time, ease: k.easeOut, delay };
  const move = k.glide
    ? { duration: time, ease: k.p.reveal.ease as Bezier, delay }
    : slot
    ? { type: "spring" as const, visualDuration: slot.seconds * tokens.enterSpring, bounce: Math.min(k.p.spring.small.bounce, 0.3), delay }
    : { ...k.spring("small"), delay };
  const x = from?.x ?? 0;
  const y = from?.y ?? (from ? 0 : e.travel);
  const out = { duration: s(e.duration * tokens.exitFactor), ease: k.easeOut };
  if (k.reduced) {
    return <AnimatePresence initial={false}>{show && (
      <motion.div style={style} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>{children}</motion.div>
    )}</AnimatePresence>;
  }
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          style={style}
          initial={{ opacity: 0, x, y, rotate: from?.rotate ?? 0, scale: k.p.enterScale, filter: blur }}
          animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, filter: clear, transition: { default: move, opacity: fade, filter: clearing } }}
          exit={{ opacity: 0, x: x * tokens.exitTravel, y: y * tokens.exitTravel, filter: blur, transition: out }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Text replaced in place: a title, a paragraph, a button label, a word. Old and new share one
 *  cell and overlap for a moment: the old text always leaves upward, the new one always rises
 *  from below, forward and back alike.
 *  With `roll` the text changes letter by letter, in a wave: old letters leave upward one after
 *  another, new ones rise from below. A roll is a moment to watch, so it is only for a change
 *  that is not navigation (a heading answering a toggle, a status, a result). In navigation a
 *  heading swaps as one piece like any other text. */
export function SwapText({ text, heading = false, roll = false, delay = 0, inline = false, style }: {
  text: string;
  /** A heading travels twice as far. */
  heading?: boolean;
  /** Letter by letter, in a wave. Only outside navigation. */
  roll?: boolean;
  /** Seconds. A paragraph under a title: half a stagger. */
  delay?: number;
  /** A word inside a line: the box eases to the new word's width. */
  inline?: boolean;
  style?: CSSProperties;
}) {
  const k = useKit();
  const travel = k.p.textTravel * (heading ? tokens.swap.headingTravel : 1);
  const measure = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | "auto">("auto");
  useLayoutEffect(() => { if (inline && measure.current) setWidth(measure.current.offsetWidth); }, [text, inline]);
  const hidden = k.reduced ? { opacity: 0 } : { opacity: 0, y: travel, filter: k.textBlur };
  const gone = k.reduced ? { opacity: 0 } : { opacity: 0, y: -travel, filter: k.textBlur };
  if (roll && !k.reduced) {
    const step = s(k.p.stagger * tokens.swap.rollStep);
    const y = k.glide
      ? { duration: s(tokens.swap.blur * k.p.durationScale), ease: k.glide }
      : k.spring("small", Math.min(k.p.spring.small.bounce, tokens.swap.bounceMax));
    const letter = {
      enter: hidden,
      shown: { opacity: 1, y: 0, filter: "blur(0em)", transition: { y, opacity: k.curve(tokens.swap.in), filter: k.curve(tokens.swap.blur) } },
      exit: { ...gone, transition: k.curve(tokens.swap.out) },
    };
    let n = 0;
    return (
      <span style={{ display: "grid", position: "relative", ...style }}>
        <AnimatePresence initial={false}>
          <motion.span
            key={text}
            aria-label={text}
            style={{ gridArea: "1 / 1", display: "block" }}
            initial="enter"
            animate="shown"
            exit="exit"
            variants={{
              enter: {},
              shown: { transition: { staggerChildren: step, delayChildren: delay + step * 2 } },
              exit: { transition: { staggerChildren: step } },
            }}
          >
            {text.split(/(\s+)/).map((word, w) =>
              /^\s+$/.test(word) ? " " : (
                <span key={w} aria-hidden="true" style={{ display: "inline-block", whiteSpace: "pre" }}>
                  {word.split("").map((ch) => (
                    <motion.span key={n++} variants={letter} style={{ display: "inline-block" }}>{ch}</motion.span>
                  ))}
                </span>
              ),
            )}
          </motion.span>
        </AnimatePresence>
      </span>
    );
  }
  return (
    <motion.span
      style={{ display: inline ? "inline-grid" : "grid", position: "relative", verticalAlign: "bottom", ...style }}
      initial={false}
      animate={inline ? { width } : undefined}
      transition={k.curve(tokens.swap.blur)}
    >
      {inline && <span ref={measure} aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, visibility: "hidden", whiteSpace: "pre" }}>{text}</span>}
      <AnimatePresence initial={false}>
        <motion.span
          key={text}
          style={{ gridArea: "1 / 1", display: "block", whiteSpace: inline ? "pre" : undefined }}
          initial={hidden}
          animate={{ opacity: 1, y: 0, filter: "blur(0em)" }}
          exit={{ ...gone, transition: k.curve(tokens.swap.out) }}
          transition={{
            y: k.glide
              ? { duration: s(tokens.swap.blur * k.p.durationScale), ease: k.glide, delay }
              : { ...k.spring("small", Math.min(k.p.spring.small.bounce, tokens.swap.bounceMax)), delay },
            opacity: { ...k.curve(tokens.swap.in), delay },
            filter: { ...k.curve(tokens.swap.blur), delay },
          }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

/** Two unrelated icons in one place (copy to check, plus to arrow): they cross-fade in one cell
 *  with a deep scale and blur. `state` names the icon shown; pass the icon as children. */
export function SwapIcon({ state, size = 20, children }: { state: string; size?: number; children: ReactNode }) {
  const k = useKit();
  const hidden = k.reduced ? { opacity: 0 } : { opacity: 0, scale: 0.25, filter: `blur(${k.p.blur}px)` };
  return (
    <span style={{ display: "inline-grid", placeItems: "center", width: size, height: size }}>
      <AnimatePresence initial={false}>
        <motion.span
          key={state}
          style={{ gridArea: "1 / 1", display: "inline-flex" }}
          initial={hidden}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ ...hidden, transition: k.curve(150) }}
          transition={{ ...k.spring("small", k.name === "playful" ? 0.35 : 0), opacity: k.curve(150), filter: k.curve(150) }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** A button's press: scale plus a tint layer. The release always finishes the press first, so a
 *  trackpad tap shows as clearly as a hold. Style the button yourself; `dark` picks the tint. */
export function Press({ dark = false, disabled, onPress, ariaLabel, style, children }: {
  dark?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  ariaLabel?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const k = useKit();
  const t = tokens.press;
  const scale = useMotionValue(1);
  const tint = useMotionValue(0);
  const held = useRef(false);
  const run = useRef(0);
  const down = () => {
    if (disabled) return;
    held.current = true;
    run.current++;
    animate(tint, 1, { duration: s(t.tintIn) });
    animate(scale, k.p.pressScale, { duration: s(t.in), ease: k.easeOut });
  };
  const up = () => {
    if (!held.current) return;
    held.current = false;
    const id = ++run.current;
    const rise = (1 - tint.get()) * s(t.tintIn);
    const fade = s(t.tintOut);
    animate(tint, [tint.get(), 1, 0], { duration: rise + fade, times: [0, rise / (rise + fade), 1], ease: ["linear", k.easeOut] });
    const left = Math.abs(scale.get() - k.p.pressScale) / Math.max(1e-3, 1 - k.p.pressScale);
    const settle = () => { if (run.current === id) animate(scale, 1, k.spring("small")); };
    if (left < 0.15) settle();
    else animate(scale, k.p.pressScale, { duration: s(t.in) * left, ease: k.easeOut }).then(settle);
  };
  return (
    <motion.button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onPress}
      onTapStart={down}
      onTap={up}
      onTapCancel={up}
      style={{ position: "relative", border: 0, font: "inherit", cursor: disabled ? "default" : "pointer", ...style, scale }}
    >
      <motion.span aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: "inherit", pointerEvents: "none", background: dark ? `rgba(255,255,255,${t.tint.onDark})` : `rgba(0,0,0,${t.tint.onLight})`, opacity: tint }} />
      <span style={{ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}>{children}</span>
    </motion.button>
  );
}

/** Playful only: an entrance that arrives a little wide and flat and wobbles tall. Spread it on
 *  a motion element that is not text (a tile, a card, an icon button). Empty in other moods.
 *  Never inside navigation: it wobbles past the 400 ms ceiling. */
export function useSquash() {
  const k = useKit();
  if (k.name !== "playful" || k.reduced) return { initial: {}, animate: {}, transition: {} };
  return {
    initial: { scaleX: 1.1, scaleY: 0.86 },
    animate: { scaleX: 1, scaleY: 1 },
    transition: {
      scaleX: { type: "spring" as const, visualDuration: 0.26, bounce: 0.5 },
      scaleY: { type: "spring" as const, visualDuration: 0.32, bounce: 0.6 },
    },
  };
}

/** A loader. Its pace and curve are the mood's; the loop starts on mount, never declaratively. */
export function Spinner({ size = 16 }: { size?: number }) {
  const k = useKit();
  const rotate = useMotionValue(0);
  useEffect(() => {
    const a = animate(rotate, [0, 360], { duration: s(k.p.loader.turn), ease: k.p.loader.ease as Bezier, repeat: Infinity });
    return () => a.stop();
  }, [k.name, k.p.loader.turn, k.p.loader.ease, rotate]);
  return (
    <motion.span role="status" aria-label="Loading" style={{ display: "inline-flex", width: size, height: size, rotate }}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
    </motion.span>
  );
}
