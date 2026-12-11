// Foundations: live UI elements, each animated by our motion foundations.
// Every value comes from skills/motion-foundations/references/tokens.json for the chosen personality.
// The mood and the speed (1x, 0.5x, 0.25x, to review motion slowly) are set in the top bar.

import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  PresenceContext,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  usePresence,
  useTransform,
  type Transition,
} from "motion/react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Check, ChevronDown, Copy, Heart, LoaderCircle, Minus, Pause, Play, Plus, RotateCcw, X } from "lucide-react";
import tokens from "../../../skills/motion-foundations/references/tokens.json";

export type Personality = keyof typeof tokens.personality;
export type Size = "small" | "medium" | "large";
export type Bezier = [number, number, number, number];

export const EASE_IN_OUT = tokens.ease.inOut as Bezier;
export const PERSONALITIES: readonly Personality[] = ["calm", "balanced", "playful", "quick"];
export const NO_BLUR = "blur(0em)";

export const PersonalityContext = createContext<Personality>("balanced");
export const SpeedContext = createContext<number>(1);

/** The current personality's motion values. `fixed` pins a personality (the docs' own chrome). */
// Calm surfaces in the playground: the curve its sheets always had (leaves fast, settles long).
const CALM_SURFACE: Bezier = [0.32, 0.72, 0, 1];

export function usePersonality(fixed?: Personality) {
  const fromContext = useContext(PersonalityContext);
  const name = fixed ?? fromContext;
  const speed = useContext(SpeedContext);
  const p = tokens.personality[name];
  const easeOut = p.easeOut as Bezier;
  /** Duration in ms, scaled by personality and slowed by the tile's speed. */
  const ms = (base: number) => Math.round((base * p.durationScale) / speed);
  const bounce = (size: Size) => p.spring[size].bounce;
  const spring = (size: Size, bounceOverride?: number): Transition => ({
    type: "spring",
    visualDuration: p.spring[size].duration / 1000 / speed,
    bounce: bounceOverride ?? p.spring[size].bounce,
  });
  /** Springs on text (letters, digits, words): never bouncier than 0.35, or glyphs jitter. */
  const textSpring = (size: Size): Transition => spring(size, Math.min(p.spring[size].bounce, 0.35));
  const tween = (base: number, ease: Bezier = easeOut): Transition => ({ duration: ms(base) / 1000, ease });
  /** A delay in seconds, scaled by the personality and the tile's speed. */
  const delay = (base: number) => (base * p.durationScale) / 1000 / speed;
  /** Blur for text, in em: always in proportion to the text's own size. */
  const textBlur = `blur(${(p.blur * 0.018).toFixed(3)}em)`;
  /** Playful entrances squash and stretch: they arrive wide and flat, overshoot tall, settle.
   *  scaleX and scaleY ride on slightly different springs, so the shape wobbles out of phase.
   *  It layers on top of the element's own `scale` (Motion composes them). Empty elsewhere. */
  const squash =
    name === "playful"
      ? {
          initial: { scaleX: 1.1, scaleY: 0.86 },
          animate: { scaleX: 1, scaleY: 1 },
          transition: {
            scaleX: { type: "spring", visualDuration: 0.26 / speed, bounce: 0.5 },
            scaleY: { type: "spring", visualDuration: 0.32 / speed, bounce: 0.6 },
          } as Record<string, Transition>,
        }
      : { initial: {}, animate: {}, transition: {} as Record<string, Transition> };
  /** For things that move because something else changed (a stack fanning out, neighbours making
   *  room, a number recentering): the same spring with no swing, in every personality. A group that
   *  moves together, each member swinging on its own phase, reads as a jumble. */
  const follow = (size: Size): Transition => spring(size, 0);
  /** The one motion for every surface in navigation: a sheet or modal opening, closing, growing a
   *  step, morphing. The same token the skill's kit uses, so the site and the skill move alike.
   *  Calm keeps the playground's earlier sheet curve over the token's 450 ms; the others take
   *  the token's short spring. Edge to edge: no overshoot. */
  const surfaceSeconds = p.surface.duration / 1000 / speed;
  const surface = (edgeToEdge = false): Transition =>
    "ease" in p.surface
      ? { duration: surfaceSeconds, ease: CALM_SURFACE }
      : { type: "spring", visualDuration: surfaceSeconds, bounce: edgeToEdge ? 0 : p.surface.bounce };
  /** A dim or backdrop fades on the surface's own time. */
  const surfaceFade: Transition = { duration: surfaceSeconds, ease: easeOut };
  /** How far an element travels: a share of its own size along the axis it moves on, with a floor
   *  (a small thing still visibly moves) and a ceiling (a big one never flies). Groups use
   *  `p.travel.group` instead (one shared distance), text uses `textTravel`. */
  const travelFor = (size: number) => Math.round(Math.min(p.travel.max, Math.max(p.travel.min, size * p.travel.ratio)));
  return { ...p, name, speed, easeOut, ms, bounce, spring, textSpring, follow, surface, surfaceSeconds, surfaceFade, tween, delay, textBlur, squash, travelFor };
}

/** The entrance offset of one element, measured from its own size before the first paint. Returns a
 *  ref for the element and a motion value that starts at the travel; animate it to 0 to arrive. */
export function useEntranceTravel<T extends HTMLElement = HTMLDivElement>(p: ReturnType<typeof usePersonality>, axis: "x" | "y" = "y", sign = 1) {
  const ref = useRef<T>(null);
  const offset = useMotionValue(sign * p.travel.min);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) offset.jump(sign * p.travelFor(axis === "y" ? el.offsetHeight : el.offsetWidth));
    // measured once, on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [ref, offset] as const;
}

// ---------- page reveal

// A page reveals once, when it opens, and only what is on screen then. Units are big (a section, a
// tile), never line by line: a cascade of every line is too much on a page of text. The units on the
// first screen cascade through one queue, one stagger gap apart, so they arrive as one group. Anything
// below the fold is simply there when you scroll to it: scrolling never triggers appear animations.
// The page itself never moves as a whole; on exit it only fades out.
const RevealQueue = createContext<{ last: number }>({ last: 0 });
export function RevealProvider({ children }: { children: ReactNode }) {
  const q = useRef({ last: 0 });
  return <RevealQueue.Provider value={q.current}>{children}</RevealQueue.Provider>;
}

type RevealTag = "div" | "p" | "h1" | "h2" | "h3" | "header" | "figure" | "section" | "nav";
// The reveal is the page's own motion, not the demo's: it always moves in the docs' mood (Balanced),
// whatever mood the demos inside are set to, so every page opens the same way.
// What is inside a unit arrives with it: components that would play an entrance on mount (a list
// that staggers in) skip it on first mount themselves. Never block them from outside: a blanket
// "no initial animation" also freezes loops that start on mount (loaders, thinking dots).

/** A unit (section, tile) that reveals when the page opens, if it is on the first screen: a rise on
 *  a spring, a fade, a blur that clears (in em, in proportion to the type), one stagger gap after
 *  the unit before. */
export function Reveal({ as = "div", className, children }: {
  as?: RevealTag;
  kind?: "text" | "card";
  className?: string;
  children: ReactNode;
}) {
  const p = usePersonality("balanced");
  const q = useContext(RevealQueue);
  const ref = useRef<HTMLDivElement>(null);
  // null: not decided yet; "static": below the fold at open, shown without motion; a number: delay in s
  const [plan, setPlan] = useState<number | "static" | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.getBoundingClientRect().top > window.innerHeight) {
      setPlan("static");
      return;
    }
    const now = performance.now();
    const gap = p.delay(p.stagger) * 1000;
    const slot = Math.max(now, q.last + gap);
    q.last = slot;
    setPlan((slot - now) / 1000);
    // decided once, on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const M = motion[as] as typeof motion.div;
  // the units of one page are a group: they all rise the same shared distance, whatever their size,
  // so the page opens the same way every time (never measured per unit)
  const hidden = { opacity: 0, y: p.travel.group, filter: p.textBlur };
  const shown = { opacity: 1, y: 0, filter: NO_BLUR, transitionEnd: { filter: "none" } };
  const d = typeof plan === "number" ? plan : 0;
  const transition =
    plan === "static"
      ? { duration: 0 }
      : { y: { ...p.spring("large", 0), delay: d }, opacity: { ...p.tween(260), delay: d }, filter: { ...p.tween(360), delay: d } };
  return (
    <M
      ref={ref}
      className={className}
      initial={hidden}
      animate={plan === null ? hidden : shown}
      transition={transition}
    >
      {children}
    </M>
  );
}

/** One section of the showcase page: a title, then its tiles as one grid. Mood and speed come from
 *  the top bar (App). */
export function Gallery({ id, title, tiles, className = "" }: { id: string; title: string; tiles: TileDef[]; className?: string }) {
  return (
    <section className={`fd__section ${className}`} data-section={id}>
      <Reveal as="header" className="fd__head">
        <h1>{title}</h1>
      </Reveal>
      {/* the grid is one unit: the tiles arrive together, not one by one */}
      <Reveal className="fd__grid">
        {tiles.map((t) => <Tile key={t.title} {...t} tileKey={`${id}/${t.title}`} />)}
      </Reveal>
    </section>
  );
}

export type TileDef = { title: string; replayable?: boolean; render: (key: number) => ReactNode; /** an extra control in the tile head, on the right */ action?: ReactNode };

/** The Foundations tiles, in order. The showcase side nav lists these titles. */
export const FOUNDATION_TILES: TileDef[] = [
  { title: "Buttons", render: () => <ButtonsDemo /> },
  { title: "Icon swaps", render: () => <IconSwapsDemo /> },
  { title: "Morphing", render: () => <MorphDemo /> },
  { title: "Switch and checkbox", render: () => <TogglesDemo /> },
  { title: "Tabs", render: () => <TabsDemo /> },
  { title: "Text appears", replayable: true, render: (k) => <TextAppearDemo key={k} /> },
  { title: "Text replaces", render: () => <TextReplaceDemo /> },
  { title: "Word roll", render: () => <WordRollDemo /> },
  { title: "Amount input", render: () => <AmountInputDemo /> },
  { title: "Numbers", render: () => <NumberDemo /> },
  { title: "Counter", render: () => <CounterDemo /> },
  { title: "List", render: () => <ListDemo /> },
  { title: "Popover", render: () => <PopoverDemo /> },
  { title: "Tooltips", render: () => <TooltipsDemo /> },
  { title: "Toasts", render: () => <ToastDemo /> },
  { title: "Drag", render: () => <DragDemo /> },
  { title: "Error and recover", render: () => <ErrorDemo /> },
  { title: "Loader", render: () => <LoaderDemo /> },
];

// ---------- shell

export function Tile({ title, replayable, render, action, tileKey }: TileDef & { tileKey: string }) {
  const [k, setK] = useState(0);
  const [speed, setSpeed] = useState(1); // this tile's own speed
  return (
    <section className="fd__tile" data-tile={tileKey}>
      <div className="fd__tile-head">
        <span className="fd__tile-title">{title}</span>
        <TileSpeed value={speed} onChange={setSpeed} />
        {replayable && <PressButton variant="ghost" onClick={() => setK((x) => x + 1)}>Replay</PressButton>}
        {action}
      </div>
      <SpeedContext.Provider value={speed}>
        <div className="fd__tile-stage">{render(k)}</div>
      </SpeedContext.Provider>
    </section>
  );
}

// ---------- top bar controls

const MOOD_NAMES: Record<Personality, string> = { calm: "Calm", balanced: "Balanced", playful: "Playful", quick: "Quick" };

// The mood menu follows the popover rules: it opens from the trigger's corner (here the top right)
// with a small scale and a gentle clip resize, closes with one quick fade, and one hover highlight
// glides between items. The trigger label swaps like any changing word.
export function MoodMenu({ value, onChange }: { value: Personality; onChange: (v: Personality) => void }) {
  const p = usePersonality();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const last = useRef<{ top: number; height: number } | null>(null);
  const prevHover = useRef<number | null>(null);
  const el = hover === null ? null : items.current[hover];
  if (el) last.current = { top: el.offsetTop, height: el.offsetHeight };
  const jump = prevHover.current === null;
  useEffect(() => {
    prevHover.current = hover;
  }, [hover]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const closed = "inset(0% 0% 18% 10% round 12px)";
  return (
    <div className="pg__menu" ref={root}>
      <PressButton variant="ghost" className={`pg__ctl${open ? " is-open" : ""}`} onClick={() => { setOpen((x) => !x); setHover(null); }}>
        <span className="pg__ctl-dim">Mood</span>
        <SwapWord word={MOOD_NAMES[value]} />
        <motion.span className="pg__chev" initial={false} animate={{ rotate: open ? 180 : 0 }} transition={p.spring("small", 0)}>
          <ChevronDown className="fd__icon fd__icon--sm" aria-hidden strokeWidth={2} />
        </motion.span>
      </PressButton>
      <AnimatePresence>
        {open && (
          <motion.div
            className="pg__menu-panel"
            role="menu"
            style={{ originX: 1, originY: 0 }}
            initial={{ opacity: 0, scale: p.enterScale, y: -2 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { scale: p.spring("small", 0), y: p.spring("small", 0), opacity: p.tween(100) } }}
            exit={{ opacity: 0, scale: 1 - (1 - p.enterScale) / 2, transition: p.tween(110) }}
          >
            <motion.div
              className="fd__popover-body"
              initial={{ clipPath: closed }}
              animate={{ clipPath: "inset(0% 0% 0% 0% round 12px)", transition: p.tween(200) }}
              onMouseLeave={() => setHover(null)}
            >
              <motion.span
                className="fd__popover-hl"
                aria-hidden="true"
                initial={false}
                animate={{ y: last.current?.top ?? 0, opacity: hover === null ? 0 : 1 }}
                transition={{ y: jump ? { duration: 0 } : p.spring("small", Math.min(p.bounce("small"), 0.2)), opacity: p.tween(hover === null ? 140 : 90) }}
                style={{ height: last.current?.height ?? 0 }}
              />
              {PERSONALITIES.map((m, i) => (
                <button
                  key={m}
                  role="menuitemradio"
                  aria-checked={m === value}
                  ref={(node) => { items.current[i] = node; }}
                  className="fd__popover-item pg__menu-item"
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onClick={() => { onChange(m); setOpen(false); }}
                >
                  {MOOD_NAMES[m]}
                  {m === value && <Check className="fd__icon fd__icon--sm" aria-hidden strokeWidth={2} />}
                </button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Speed: one button that steps 1x, 0.5x, 0.25x and round again. The value swaps like a word.
export const SPEED_STEPS = [1, 0.5, 0.25] as const;
/** The speed of one tile or one example card, shown inside it: only the value (1x, 0.5x, 0.25x),
 *  and it slows only what is in that container. Hidden until the container is hovered or focused;
 *  it stays visible while slowed, so a slowed tile always says so, and on touch screens. */
export function TileSpeed({ value, onChange, className = "" }: { value: number; onChange: (v: number) => void; className?: string }) {
  return <span className={`fd__tile-speed${value !== 1 ? " is-slowed" : ""} ${className}`}><SpeedToggle value={value} onChange={onChange} /></span>;
}

export function SpeedToggle({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const next = SPEED_STEPS[(SPEED_STEPS.indexOf(value as (typeof SPEED_STEPS)[number]) + 1) % SPEED_STEPS.length];
  return (
    <PressButton variant="ghost" className={`pg__ctl${value !== 1 ? " is-slowed" : ""}`} onClick={() => onChange(next)} ariaLabel={`Animation speed ${value}x, click for ${next}x`}>
      <span className="pg__ctl-val"><SwapWord word={`${value}x`} /></span>
    </PressButton>
  );
}

// Press: scale in fast on a tween, out on the personality's small spring. Disabled never scales.
// Press color is a tint layer, not a CSS :active swap: it comes in almost at once and fades out
// slowly after release. A click is shorter than any fade, so a symmetric or instant color only
// flashes for a frame; and with a slow fade, rapid clicks build on the tint that is still there
// instead of blinking on and off.
// The default button is the white one: a surface with a hairline and a small lift. The black
// primary stays available but the playground does not use it: it dirties the page.
export function PressButton({ variant = "secondary", disabled, onClick, children, className = "", ariaLabel, ariaExpanded }: {
  variant?: "primary" | "secondary" | "ghost" | "icon";
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
  ariaExpanded?: boolean;
}) {
  const p = usePersonality();
  // Driven by hand, not by whileTap variants: a trackpad tap is a press and a release a few
  // milliseconds apart, so a 50 ms tint would be cut off at a few percent and the tap would look
  // like nothing happened. The release always finishes the press first (tint to full, scale to
  // its depth, from wherever they are), then lets go. So the shortest tap is as visible as a hold,
  // and rapid taps build on the live values instead of blinking.
  const scale = useMotionValue(1);
  const tint = useMotionValue(0);
  const held = useRef(false);
  const run = useRef(0);
  const down = () => {
    if (disabled) return;
    held.current = true;
    run.current++;
    animate(tint, 1, { duration: 0.05 / p.speed });
    animate(scale, p.pressScale, { duration: 0.1 / p.speed, ease: p.easeOut });
  };
  const up = () => {
    if (!held.current) return;
    held.current = false;
    const id = ++run.current;
    const rise = (1 - tint.get()) * 0.05 / p.speed; // what the tint still needs to reach full
    const fade = 0.38 / p.speed; // 350-400 ms in every personality
    animate(tint, [tint.get(), 1, 0], { duration: rise + fade, times: [0, rise / (rise + fade), 1], ease: ["linear", p.easeOut] });
    const left = Math.abs(scale.get() - p.pressScale) / Math.max(1e-3, 1 - p.pressScale); // share of the dip still to go
    const settle = () => { if (run.current === id) animate(scale, 1, p.spring("small")); };
    if (left < 0.15) settle();
    else animate(scale, p.pressScale, { duration: (0.1 * left) / p.speed, ease: p.easeOut }).then(settle);
  };
  return (
    <motion.button
      className={`fd__btn fd__btn--${variant} ${className}`}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      style={{ scale }}
      onTapStart={down}
      onTap={up}
      onTapCancel={up}
    >
      <motion.span className="fd__btn-tint" aria-hidden="true" style={{ opacity: tint }} />
      <span className="fd__btn-label">{children}</span>
    </motion.button>
  );
}

// Lucide, at its native 2px stroke. The burger below is drawn on the same grid.
export const icon = { className: "fd__icon", "aria-hidden": true, strokeWidth: 2 } as const;

// A loader is time passing, so its pace and curve come from the personality's loader token.
// Calm, Balanced and Quick turn at a steady linear pace (Calm slower, Quick faster). Playful turns
// faster and eases in and out of every turn, so it whips round and rests for a beat between
// turns: the pause comes only from the easing, never from a delay.
// The loop is started imperatively on mount, not as a declarative `animate`: a loader often sits
// inside an AnimatePresence with initial={false} (an icon swap), which would block a mount
// animation and freeze the loop on its last frame. It restarts when the personality or speed changes.
export function Spinner({ small, label = "Loading" }: { small?: boolean; label?: string }) {
  const p = usePersonality();
  const rotate = useMotionValue(0);
  useEffect(() => {
    const a = animate(rotate, [0, 360], { duration: p.loader.turn / 1000 / p.speed, ease: p.loader.ease as Bezier, repeat: Infinity });
    return () => a.stop();
  }, [p.name, p.speed]);
  return (
    <motion.span className="fd__spinner" role="status" aria-label={label} style={{ rotate }}>
      <LoaderCircle {...icon} className={`fd__icon${small ? " fd__icon--sm" : ""}`} />
    </motion.span>
  );
}

function LoaderDemo() {
  return <Spinner />;
}

// ---------- buttons

function ButtonsDemo() {
  return (
    <div className="fd__row">
      <PressButton variant="primary">Pay $24.00</PressButton>
      <PressButton variant="secondary">Cancel</PressButton>
      <PressButton variant="icon" ariaLabel="Add"><Plus {...icon} /></PressButton>
    </div>
  );
}

// ---------- icons

// Cross-fade with scale and blur: two shapes read as one changing icon. Both share one grid
// cell (no popLayout), so rapid clicks only reverse animations, they never reposition anything.
export function SwapIcon({ state, children }: { state: string; children: ReactNode }) {
  const p = usePersonality();
  const hidden = { opacity: 0, scale: 0.25, filter: `blur(${p.blur}px)` };
  return (
    <span className="fd__swap">
      <AnimatePresence initial={false}>
        <motion.span
          key={state}
          className="fd__swap-item"
          initial={hidden}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ ...hidden, transition: p.tween(150) }} // exits never bounce
          transition={{ ...p.spring("small", p.name === "playful" ? undefined : 0), opacity: p.tween(150), filter: p.tween(150) }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function IconSwapsDemo() {
  const p = usePersonality();
  const [copied, setCopied] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [liked, setLiked] = useState(false);
  const [menu, setMenu] = useState(false);
  const timer = useRef<number>(0);

  const copy = () => {
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1500 / p.speed);
  };
  const pop = p.name === "playful" ? 1.3 : p.name === "balanced" ? 1.15 : 1;

  return (
    <div className="fd__row">
      <PressButton variant="icon" onClick={copy} ariaLabel={copied ? "Copied" : "Copy"}>
        <SwapIcon state={copied ? "check" : "copy"}>{copied ? <Check {...icon} /> : <Copy {...icon} />}</SwapIcon>
      </PressButton>
      <PressButton variant="icon" onClick={() => setPlaying((x) => !x)} ariaLabel={playing ? "Pause" : "Play"}>
        <SwapIcon state={playing ? "pause" : "play"}>{playing ? <Pause {...icon} fill="currentColor" /> : <Play {...icon} fill="currentColor" />}</SwapIcon>
      </PressButton>
      <PressButton variant="icon" onClick={() => setLiked((x) => !x)} ariaLabel={liked ? "Unlike" : "Like"} className={liked ? "is-liked" : ""}>
        <motion.span
          className="fd__swap"
          // null = start from the live value, so a click mid-pop never snaps back to 1 first
          animate={liked && pop > 1 ? { scale: [null, pop, 1] } : { scale: 1 }}
          transition={{ duration: p.ms(320) / 1000, ease: p.easeOut, times: liked ? [0, 0.35, 1] : undefined }}
        >
          <SwapIcon state={liked ? "on" : "off"}>{liked ? <Heart {...icon} fill="currentColor" /> : <Heart {...icon} />}</SwapIcon>
        </motion.span>
      </PressButton>
      <PressButton variant="icon" onClick={() => setMenu((x) => !x)} ariaLabel={menu ? "Close menu" : "Open menu"}>
        <MenuIcon open={menu} />
      </PressButton>
    </div>
  );
}

// Related states morph: the same three lines become a cross. Outer lines slide to the middle and
// turn around their own centers; the middle line fades. Same geometry and stroke as the icon set.
function MenuIcon({ open }: { open: boolean }) {
  const p = usePersonality();
  const t = p.spring("small", Math.min(p.bounce("small"), 0.35));
  const line = { transformBox: "fill-box", transformOrigin: "center" } as const;
  return (
    <svg className="fd__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <motion.path d="M4 6h16" style={line} animate={open ? { y: 6, rotate: 45 } : { y: 0, rotate: 0 }} transition={t} />
      <motion.path d="M4 12h16" style={line} animate={{ opacity: open ? 0 : 1, scaleX: open ? 0.3 : 1 }} transition={p.tween(140)} />
      <motion.path d="M4 18h16" style={line} animate={open ? { y: -6, rotate: -45 } : { y: 0, rotate: 0 }} transition={t} />
    </svg>
  );
}

// ---------- toggles

// A spring may overshoot only where there is room. The knob cannot leave its track, so its
// position never bounces; each personality's character lives in how the knob travels:
// - Calm: one soft glide on the calm curve, the track color fades slowly. No shape change.
// - Balanced: a quick spring and a slight stretch mid-travel.
// - Playful: fast, with impact. The knob stretches long as it shoots across, slams into the end
//   (squashes narrow, never taller than its track), rebounds and settles. All of it in about 400 ms.
// - Quick: a short, flat snap. Nothing else.
// Origin stays centered so a reversal mid-way never jumps; keyframes start from the live value.
function toggleMotion(p: ReturnType<typeof usePersonality>) {
  const s = p.speed;
  if (p.name === "calm") return { x: p.tween(280, [0.25, 0.6, 0.2, 1]), shape: null, track: 320 };
  if (p.name === "quick") return { x: { type: "spring" as const, visualDuration: 0.15 / s, bounce: 0 }, shape: null, track: 120 };
  if (p.name === "balanced")
    return {
      x: p.spring("small", 0),
      shape: { sx: [1.15, 1], t: { duration: 0.28 / s, ease: EASE_IN_OUT, times: [0, 0.4, 1] } },
      track: 200,
    };
  return {
    x: { type: "spring" as const, visualDuration: 0.2 / s, bounce: 0 },
    // still a swing (stretch, a narrow landing, settle), but small enough not to wobble like jelly
    shape: { sx: [1.22, 0.92, 1.02, 1], t: { duration: 0.36 / s, ease: EASE_IN_OUT, times: [0, 0.22, 0.5, 0.75, 1] } },
    track: 160,
  };
}

function TogglesDemo() {
  const p = usePersonality();
  const [on, setOn] = useState(false);
  const [checked, setChecked] = useState(false);
  const pop = p.name === "playful" ? 1.08 : 1; // a small box takes a small share of swing (a knob stretches about 1.2)
  const t = toggleMotion(p);
  // The shape is driven imperatively from its live value on each click, so every flip plays
  // (identical declarative keyframes would be skipped) and a click mid-squash continues smoothly.
  // Horizontal only: the knob lives inside its track, so it stretches and squashes along the way
  // it travels and never grows taller than the track.
  const sx = useMotionValue(1);
  const knobW = useTransform(sx, (v) => 22 * v);
  const flip = () => {
    setOn((x) => !x);
    if (!t.shape) return;
    animate(sx, [sx.get(), ...t.shape.sx], t.shape.t);
  };
  useEffect(() => { sx.set(1); }, [p.name]);
  return (
    <div className="fd__row">
      <button
        className={`fd__switch${on ? " is-on" : ""}`}
        style={{ transitionDuration: `${Math.round(t.track / p.speed)}ms` }}
        role="switch"
        aria-checked={on}
        aria-label="Switch"
        onClick={flip}
      >
        <motion.span className="fd__switch-slot" initial={false} animate={{ x: on ? 20 : 0 }} transition={{ x: t.x }}>
          {/* the knob stretches by its width around its center, so its ends stay round: a scaleX
              would squash the round ends into an oval */}
          <motion.span className="fd__switch-knob" style={{ width: knobW, x: "-50%" }} />
        </motion.span>
      </button>
      <motion.button
        className={`fd__check${checked ? " is-on" : ""}`}
        role="checkbox"
        aria-checked={checked}
        aria-label="Checkbox"
        onClick={() => setChecked((x) => !x)}
        whileTap={{ scale: p.pressScale - 0.03, transition: { duration: 0.1 / p.speed } }}
        // Playful: the box pops when it gets checked; from the live value, so spam-clicks stay smooth
        animate={pop > 1 && checked ? { scale: [null, pop, 1] } : { scale: 1 }}
        transition={pop > 1 && checked ? { duration: p.ms(280) / 1000, ease: p.easeOut, times: [0, 0.35, 1] } : p.spring("small")}
      >
        <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {/* Draws once, from the short stroke. Unchecking fades it out instead of un-drawing it;
              the stroke resets only once invisible. Checking again mid-fade fades it straight back. */}
          <motion.path
            d="M5 12.75l4.5 4.5L19 6.75"
            initial={false}
            animate={checked ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={
              checked
                ? { pathLength: p.tween(240), opacity: { duration: 0.06 / p.speed } }
                : { opacity: p.tween(100), pathLength: { duration: 0, delay: p.ms(110) / 1000 } }
            }
          />
        </svg>
      </motion.button>
    </div>
  );
}

// ---------- tabs

/** One selection pill for a bar of tabs. It is a single element that glides to the active tab: its
 *  place and size are read from the tab itself, in the bar's own layout pixels (offsetLeft and
 *  friends), and driven by motion values. No shared-layout animation: that measures in screen
 *  pixels, so inside anything scaled (the phone frame) the pill started from the wrong spot. It
 *  appears in place the first time and re-measures when the bar resizes. Render it as the bar's
 *  first child; the bar needs `position: relative` and tabs with `role="tab"`. */
export function GlidePill({ index, transition, className, children }: { index: number; transition: Transition; className: string; children?: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const width = useMotionValue(0);
  const height = useMotionValue(0);
  const placed = useRef(false);
  const live = useRef({ index, transition });
  live.current = { index, transition };
  const read = () => {
    const tab = ref.current?.parentElement?.querySelectorAll<HTMLElement>('[role="tab"]')[live.current.index];
    return tab ? { x: tab.offsetLeft, y: tab.offsetTop, width: tab.offsetWidth, height: tab.offsetHeight } : null;
  };
  useLayoutEffect(() => {
    const to = read();
    if (!to) return;
    if (!placed.current) {
      placed.current = true;
      x.jump(to.x); y.jump(to.y); width.jump(to.width); height.jump(to.height);
      return;
    }
    // from wherever it is now, so a new pick mid-glide turns toward the new tab
    const runs = [animate(x, to.x, transition), animate(y, to.y, transition), animate(width, to.width, transition), animate(height, to.height, transition)];
    return () => runs.forEach((r) => r.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);
  useEffect(() => {
    const bar = ref.current?.parentElement;
    if (!bar) return;
    const ro = new ResizeObserver(() => {
      const to = read();
      if (!to || x.isAnimating()) return;
      x.jump(to.x); y.jump(to.y); width.jump(to.width); height.jump(to.height);
    });
    ro.observe(bar);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <motion.span ref={ref} className={className} aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, x, y, width, height }}>
      {children}
    </motion.span>
  );
}

/** Playful: the pill's fill squashes as it lands (wider, then settles), along the bar only, so it
 *  stays inside the bar's padding. Replays on every move after the first render. */
export function PillFill({ className, index, delay }: { className: string; index: number; delay: number }) {
  const p = usePersonality();
  const first = useRef(index);
  const moved = first.current !== index || undefined;
  if (moved) first.current = -1;
  return (
    <motion.span
      key={p.name === "playful" && first.current === -1 ? index : "fill"}
      className={className}
      initial={{ scaleX: 1 }}
      animate={p.name === "playful" && first.current === -1 ? { scaleX: [1, 1.08, 0.97, 1] } : { scaleX: 1 }}
      transition={{ duration: p.ms(420) / 1000, ease: EASE_IN_OUT, times: [0, 0.35, 0.7, 1], delay }}
    />
  );
}

export function Segmented<T extends string>({ options, value, onChange, labels, className = "" }: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labels: Record<T, string>;
  id?: string;
  className?: string;
}) {
  const p = usePersonality();
  // no room past the track ends: the position barely overshoots; Playful swings in the squash
  const move = p.spring("medium", Math.min(p.bounce("medium"), 0.15));
  const index = options.indexOf(value);
  return (
    <div className={`fd__seg ${className}`} role="tablist">
      <GlidePill index={index} transition={move} className="fd__seg-indicator">
        <PillFill className="fd__seg-fill" index={index} delay={springSeconds(move) * 0.6 /* squash once the pill has landed, not mid-travel */} />
      </GlidePill>
      {options.map((o) => (
        <button key={o} role="tab" aria-selected={o === value} className={`fd__seg-item${o === value ? " is-active" : ""}`} onClick={() => onChange(o)}>
          <span className="fd__seg-label">{labels[o]}</span>
        </button>
      ))}
    </div>
  );
}

// Navigation tabs on the docs pages: one pill that glides to the selected item and always sits
// under every label (tabs are not buttons: no press background, the pill and label color are the
// feedback). Same idea as Segmented, in the lighter top-bar style.
export function PillTabs<T extends string>({ options, value, onChange, labels, className = "" }: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labels: Record<T, string>;
  id?: string;
  className?: string;
}) {
  const p = usePersonality();
  return (
    <div className={`pills ${className}`} role="tablist">
      <GlidePill index={options.indexOf(value)} transition={p.spring("medium", Math.min(p.bounce("medium"), 0.15))} className="pills__pill" />
      {options.map((o) => (
        <button key={o} role="tab" aria-selected={o === value} className={`pills__item${o === value ? " is-active" : ""}`} onClick={() => onChange(o)}>
          <span className="pills__label">{labels[o]}</span>
        </button>
      ))}
    </div>
  );
}

function TabsDemo() {
  const [tab, setTab] = useState<"week" | "month" | "year">("week");
  return <Segmented options={["week", "month", "year"] as const} value={tab} onChange={setTab} labels={{ week: "Week", month: "Month", year: "Year" }} id="tabs-demo" />;
}

// ---------- text

// Headings animate by line, never word by word. A hidden copy measures where the browser breaks
// the lines; the visible copy mounts only once the lines are known, so every part mounts with
// its entrance (Motion ignores `initial` on an element that is already on screen).
function useLines(text: string) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [lines, setLines] = useState<string[] | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const out: string[][] = [];
      let top = Number.NaN;
      for (const w of el.querySelectorAll<HTMLElement>("[data-word]")) {
        if (w.offsetTop !== top) {
          out.push([]);
          top = w.offsetTop;
        }
        out[out.length - 1].push(w.textContent?.trim() ?? "");
      }
      const next = out.map((l) => l.join(" "));
      setLines((prev) => (prev && prev.join("\n") === next.join("\n") ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);
  return { ref, lines };
}

function TextAppearDemo() {
  const p = usePersonality();
  const title = "Your money, finally organised in one place";
  const { ref, lines } = useLines(title);
  // Travel, duration and curve come from the personality's reveal token. Calm travels furthest,
  // on a soft curve with a long settle: unhurried and elegant. Quick barely moves.
  const travel = p.reveal.travel;
  const ease = p.reveal.ease as Bezier;
  const gap = p.reveal.gap; // between lines, then between blocks
  // Blur stays subtle on whole blocks: a hint of focus, not a smear.
  const enter = (at: number, blur = true) => ({
    initial: { opacity: 0, y: travel, filter: blur ? p.textBlur : NO_BLUR },
    animate: { opacity: 1, y: 0, filter: NO_BLUR },
    transition: {
      // Playful swings into place (bounce capped for text); the others glide on the reveal curve.
      y: p.name === "playful"
        ? { type: "spring" as const, visualDuration: p.ms(p.reveal.duration) / 1000, bounce: 0.35, delay: p.delay(at) }
        : { ...p.tween(p.reveal.duration, ease), delay: p.delay(at) },
      opacity: { ...p.tween(p.reveal.duration * 0.85, ease), delay: p.delay(at) },
      filter: { ...p.tween(p.reveal.duration * 1.15, ease), delay: p.delay(at) },
    },
  });
  const n = lines?.length ?? 0;
  return (
    <div className="fd__text">
      <h3 className="fd__headline fd__measure" ref={ref} aria-hidden="true">
        {title.split(" ").map((w, i) => (
          <span key={i} data-word>{w} </span>
        ))}
      </h3>
      {lines && (
        <>
          <h3 className="fd__headline" aria-label={title}>
            {lines.map((line, i) => (
              <motion.span key={i} className="fd__line" {...enter(i * gap)}>
                {line}
              </motion.span>
            ))}
          </h3>
          <motion.p className="fd__body" {...enter(n * gap)}>
            Every account, card and bill together. No spreadsheets.
          </motion.p>
          <motion.div {...enter((n + 1) * gap, false)}>
            <PressButton>Get started</PressButton>
          </motion.div>
        </>
      )}
    </div>
  );
}

// Only the part that changed moves, on a curve (bouncy letters jitter). Old and new share one
// grid cell, so rapid changes only reverse, never reposition. The box eases to the new word's
// measured width, so neighbours glide instead of jumping.
// blur=false for button labels and small dark surfaces (toasts): blur there reads as a smudge, and
// the word glides flat (no swing) since toasts never bounce and the button already gives the press.
export function SwapWord({ word, blur = true }: { word: string; blur?: boolean }) {
  const p = usePersonality();
  const t = p.textTravel;
  const b = blur ? { filter: p.textBlur } : {};
  const nb = blur ? { filter: NO_BLUR } : {};
  const measure = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | "auto">("auto");
  useLayoutEffect(() => {
    if (measure.current) setWidth(measure.current.offsetWidth);
  }, [word]);
  return (
    <motion.span className="fd__swap-word" initial={false} animate={{ width }} transition={p.tween(220)}>
      <span ref={measure} className="fd__swap-measure" aria-hidden="true">{word}</span>
      <AnimatePresence initial={false}>
        <motion.span
          key={word}
          className="fd__swap-text"
          initial={{ opacity: 0, y: t, ...b }}
          animate={{ opacity: 1, y: 0, ...nb }}
          exit={{ opacity: 0, y: -t, ...b, transition: p.tween(150) }}
          transition={{ y: blur ? p.textSpring("small") : p.tween(220), opacity: p.tween(200), filter: p.tween(220) }}
        >
          {word}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

function TextReplaceDemo() {
  const p = usePersonality();
  const [step, setStep] = useState<"tinue" | "firm">("tinue");
  return (
    <div className="fd__stack">
      {/* Continue to Confirm: "Con" stays, only the end changes */}
      <PressButton variant="primary" onClick={() => setStep((s) => (s === "tinue" ? "firm" : "tinue"))} className="fd__btn--wide">
        <span>Con<SwapWord word={step} /></span>
      </PressButton>
    </div>
  );
}

// Whole word replaced: the old word rolls up letter by letter and the new one rolls in from
// below, each letter a beat after the one before. Different from a partial swap (only the
// changed letters move): use it when the whole word is new, on a heading, now and then.
// Old and new overlap in one grid cell; the box eases to the new word's width.
const ROLL_WORDS = ["friends", "landlord", "team", "family", "barber"];

export function RollingWord({ word }: { word: string }) {
  const p = usePersonality();
  // Distance in proportion to the type size (26 px here), and modest even when playful:
  // the swing comes from the spring, not from a long trip.
  const travel = Math.round(26 * p.textTravel * 0.045);
  const step = p.delay(p.stagger * 0.35);
  const measure = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | "auto">("auto");
  useLayoutEffect(() => {
    if (measure.current) setWidth(measure.current.offsetWidth);
  }, [word]);
  const letter = {
    enter: { y: travel, opacity: 0, filter: p.textBlur },
    shown: { y: 0, opacity: 1, filter: NO_BLUR, transition: { y: p.textSpring("small"), opacity: p.tween(200), filter: p.tween(260) } },
    exit: { y: -travel, opacity: 0, filter: p.textBlur, transition: p.tween(180) },
  };
  return (
    <motion.span className="fd__roll" initial={false} animate={{ width }} transition={p.tween(300)}>
      <span ref={measure} className="fd__swap-measure" aria-hidden="true">{word}</span>
      <AnimatePresence initial={false}>
        <motion.span
          key={word}
          className="fd__roll-word"
          aria-label={word}
          initial="enter"
          animate="shown"
          exit="exit"
          variants={{
            enter: {},
            shown: { transition: { staggerChildren: step, delayChildren: step * 2 } },
            exit: { transition: { staggerChildren: step } },
          }}
        >
          {word.split("").map((ch, i) => (
            <motion.span key={i} className="fd__char" variants={letter} aria-hidden="true">
              {ch}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

function WordRollDemo() {
  const p = usePersonality();
  const [i, setI] = useState(0);
  // the words change by themselves: a new one every couple of seconds, long enough to read it
  useEffect(() => {
    const t = window.setInterval(() => setI((x) => x + 1), 2200 / p.speed);
    return () => window.clearInterval(t);
  }, [p.speed]);
  return (
    <div className="fd__stack fd__stack--left">
      <h3 className="fd__headline fd__roll-line">
        Pay your <RollingWord word={ROLL_WORDS[i % ROLL_WORDS.length]} />
      </h3>
    </div>
  );
}

// ---------- typed input

// How much a field animates its typing depends on its size. A small everyday field (a name, a
// note) does not animate letters at all: typing must feel instant. A big hero field (an amount
// to send) is the one place where each new digit arrives with motion, because the number is the
// whole point of the screen. The real input keeps focus, caret and selection; its text is
// transparent and an overlay draws the same characters. The amount stays centered: digits slide
// over as new ones arrive, and grouping commas appear like any other new character.
function cleanAmount(raw: string) {
  const clean = raw.replace(/[^\d.]/g, "");
  const [int = "", ...rest] = clean.split(".");
  const intPart = int.replace(/^0+(?=\d)/, "").slice(0, 7);
  return intPart + (rest.length ? "." + rest.join("").slice(0, 2) : "");
}

export const springSeconds = (t: unknown) => (t as { visualDuration: number }).visualDuration;
/** The spring for a screen or view morph: the personality's large spring, but never longer than
 *  the morph ceiling. A morph is navigation, a passing moment, so Calm and Balanced must not linger
 *  on it; the faster moods keep their own shorter time. */
export const morphSpring = (p: { spring: (size: Size, bounce?: number) => Transition; speed: number; ceiling: number }, bounce?: number, size: Size = "large"): Transition => {
  const s = p.spring(size, bounce);
  return { ...s, visualDuration: Math.min(springSeconds(s), p.ceiling / 1000 / p.speed) };
};

type Typed = { id: number; ch: string };
/** The characters of a typed amount, in display order, with grouping commas. */
function amountChars(digits: Typed[], hopCommas: boolean) {
  const dot = digits.findIndex((d) => d.ch === ".");
  const intCount = dot === -1 ? digits.length : dot;
  const out: { key: string; ch: string; comma?: boolean }[] = [];
  digits.forEach((d, i) => {
    const fromRight = intCount - i;
    // Playful: a comma keeps its identity (thousands, millions) and hops to its new place.
    // Otherwise a comma belongs to its spot: when the grouping shifts, the old one fades out and a
    // new one fades in at the new spot. Never one comma sliding across the digits.
    if (i > 0 && i < intCount && fromRight % 3 === 0) out.push({ key: hopCommas ? `group-${fromRight / 3}` : `comma-at-${i}`, ch: ",", comma: true });
    out.push({ key: `d${d.id}`, ch: d.ch });
  });
  return out;
}

/** A grouping comma that hops (Playful only): it moves with the layout and dips below the
 *  baseline on the way, in an arc under the digits, so it never passes over a glyph. */
function HopComma({ at, slide }: { at: number; slide: Transition }) {
  const y = useMotionValue("0em");
  const last = useRef(at);
  useEffect(() => {
    if (last.current === at) return;
    last.current = at;
    animate(y, ["0em", "0.16em", "0em"], { duration: springSeconds(slide), ease: EASE_IN_OUT, times: [0, 0.45, 1] });
  }, [at]);
  return <motion.span style={{ y, display: "inline-block" }}>,</motion.span>;
}

/** The animated characters of a typed amount. A new digit grows from its bottom-left corner,
 *  the corner that touches the digit before it, so it never seems to come out from under its
 *  neighbour; the digits already there only slide. */
export function AmountChars({ digits, before }: { digits: Typed[]; before?: ReactNode }) {
  const p = usePersonality();
  const hop = p.name === "playful";
  const shown = amountChars(digits, hop);
  const letterScale = 1 - (1 - p.enterScale) * 3;
  const slide = p.follow("small");
  let digitsSeen = 0;
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {before}
      {shown.map((s) => {
        if (!s.comma) digitsSeen++;
        if (s.comma && hop)
          return (
            <motion.span key={s.key} layout="position" className="fd__char" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: p.tween(100) }} transition={{ layout: slide, opacity: p.tween(160) }}>
              <HopComma at={digitsSeen} slide={slide} />
            </motion.span>
          );
        if (s.comma) {
          // A comma arrives like a digit (rises with blur, grows from its bottom-left), a beat after
          // the digits have started making room, so it never lands on a glyph still moving.
          const at = springSeconds(slide) * 0.35;
          return (
            <motion.span
              key={s.key}
              layout="position"
              className="fd__char"
              style={{ originX: 0, originY: 1 }}
              initial={{ opacity: 0, y: p.textTravel * 2, scale: letterScale, filter: p.textBlur }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: NO_BLUR }}
              exit={{ opacity: 0, y: p.textTravel, filter: p.textBlur, transition: p.tween(110) }}
              transition={{ layout: slide, y: { ...p.textSpring("small"), delay: at }, scale: { ...p.textSpring("small"), delay: at }, opacity: { ...p.tween(160), delay: at }, filter: { ...p.tween(220), delay: at } }}
            >
              ,
            </motion.span>
          );
        }
        return (
          <motion.span
            key={s.key}
            layout="position"
            className="fd__char"
            style={{ originX: 0, originY: 1 }}
            initial={{ opacity: 0, y: p.textTravel * 2, scale: letterScale, filter: p.textBlur }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: NO_BLUR }}
            exit={{ opacity: 0, scale: letterScale, filter: p.textBlur, transition: p.tween(120) }}
            transition={{ layout: slide, y: p.textSpring("small"), scale: p.textSpring("small"), opacity: p.tween(140), filter: p.tween(220) }}
          >
            {s.ch}
          </motion.span>
        );
      })}
    </AnimatePresence>
  );
}

// Identity lives on the digits the user typed, never on the formatted string. Diffing the raw
// digits means typing a 0 adds exactly one new 0, and every digit already there only slides.
// Grouping commas are keyed by their place from the right (thousands, millions), so an existing
// comma slides to its new spot and only a genuinely new one fades in.
function AmountInputDemo() {
  const p = usePersonality();
  const [digits, setDigits] = useState<{ id: number; ch: string }[]>([]);
  const next = useRef(0);
  const raw = digits.map((c) => c.ch).join("");
  const onChange = (typed: string) => {
    const v = cleanAmount(typed);
    setDigits((prev) => {
      const old = prev.map((c) => c.ch).join("");
      let a = 0;
      while (a < old.length && a < v.length && old[a] === v[a]) a++;
      let b = 0;
      while (b < old.length - a && b < v.length - a && old[old.length - 1 - b] === v[v.length - 1 - b]) b++;
      const inserted = v.slice(a, v.length - b).split("").map((ch) => ({ id: next.current++, ch }));
      return [...prev.slice(0, a), ...inserted, ...prev.slice(prev.length - b)];
    });
  };
  const display = amountChars(digits, false).map((s) => s.ch).join("");
  const fitRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  useLayoutEffect(() => {
    const el = fitRef.current;
    const box = el?.parentElement; // full-width row that centers the amount
    if (!el || !box) return;
    const room = box.clientWidth;
    // offsetWidth ignores the transform, so this is the natural width of the amount
    setFit(Math.min(1, room / el.offsetWidth));
  }, [display]);
  const slide = p.follow("small"); // digits making room slide flat; only the new digit swings
  return (
    <div className="fd__stack fd__stack--full">
      {/* A long amount shrinks to fit (a scale, eased), never spills out of its container. */}
      <div className="fd__amount-fit">
      <motion.div ref={fitRef} className="fd__amount" animate={{ scale: fit }} transition={p.spring("small", 0)}>
        <motion.span layout="position" transition={{ layout: slide }} className={`fd__amount-currency${raw ? " is-filled" : ""}`}>$</motion.span>
        <span className="fd__amount-field">
          <input
            className="fd__amount-input"
            value={display}
            onChange={(e) => onChange(e.target.value)}
            placeholder="0"
            inputMode="decimal"
            spellCheck={false}
            autoComplete="off"
            aria-label="Amount"
          />
          <span className="fd__amount-chars" aria-hidden="true">
            <AmountChars digits={digits} />
          </span>
        </span>
      </motion.div>
      </div>
    </div>
  );
}

// Digits roll like a drum in the direction of change. No mask: a glyph is faded and blurred
// before it travels far, so nothing visible is ever cut off. Slots are keyed from the right,
// so a new leading digit is a new slot, and everything to its left (the currency sign too)
// slides over to make room instead of jumping.
/** Per-character delays for a number that rolls: only the characters that changed count, left to
 *  right, a small gap apart, so a change ripples across the number instead of every digit
 *  flipping in the same frame. Positions are compared from the right (ones with ones). */
export function useRollDelays(chars: string[]) {
  const p = usePersonality();
  const prev = useRef(chars);
  const gap = p.delay(p.stagger * 0.5);
  const old = prev.current;
  let rank = 0;
  const delays = chars.map((ch, i) => {
    const before = old[old.length - chars.length + i];
    if (before === ch) return 0;
    return rank++ * gap;
  });
  useEffect(() => {
    prev.current = chars;
  });
  return delays;
}

export function Digit({ ch, dir, delay }: { ch: string; dir: number; delay: number }) {
  const p = usePersonality();
  const travel = p.textTravel * 1.6;
  const hidden = (y: number) => ({ y, opacity: 0, filter: p.textBlur });
  return (
    <span className="fd__digit-cell">
      <AnimatePresence initial={false} custom={dir}>
        <motion.span
          key={ch}
          custom={dir}
          variants={{
            enter: (d: number) => hidden(d * travel),
            center: { y: 0, opacity: 1, filter: NO_BLUR },
            exit: (d: number) => ({ ...hidden(-d * travel), transition: p.tween(180) }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            y: { ...p.textSpring("small"), delay },
            opacity: { ...p.tween(200), delay },
            filter: { ...p.tween(240), delay },
          }}
        >
          {ch}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function NumberDemo() {
  const p = usePersonality();
  const [value, setValue] = useState(9840.5);
  const [dir, setDir] = useState(1);
  const text = value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const chars = text.split("");
  const change = (delta: number) => {
    setDir(Math.sign(delta));
    setValue((v) => Math.max(0, Math.round((v + delta) * 100) / 100));
  };
  const slide = p.follow("small");
  const travel = p.textTravel * 1.6;
  const delays = useRollDelays(chars);
  return (
    <div className="fd__stack">
      <div className="fd__number" aria-live="polite" aria-label={`$${text}`}>
        <motion.span layout="position" transition={{ layout: slide }} className="fd__digit">$</motion.span>
        <AnimatePresence mode="popLayout" initial={false}>
          {chars.map((ch, i) => (
            <motion.span
              key={chars.length - i}
              layout="position"
              className="fd__digit"
              initial={{ opacity: 0, y: travel, filter: p.textBlur }}
              animate={{ opacity: 1, y: 0, filter: NO_BLUR }}
              exit={{ opacity: 0, filter: p.textBlur, transition: p.tween(160) }}
              transition={{ layout: slide, y: p.textSpring("small"), opacity: p.tween(200), filter: p.tween(240) }}
            >
              <Digit ch={ch} dir={dir} delay={delays[i]} />
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <div className="fd__row">
        <PressButton variant="icon" ariaLabel="Take $85.25 away" onClick={() => change(-85.25)}><Minus {...icon} /></PressButton>
        <PressButton variant="icon" ariaLabel="Add $320" onClick={() => change(320)}><Plus {...icon} /></PressButton>
      </div>
    </div>
  );
}

// A counter runs through many values fast (0 to 12,480 in about a second). Here each digit does
// NOT roll, blur or fade: at this speed that would be noise. Only the characters change, on
// tabular figures so every digit has the same width and nothing jitters. The one motion is the
// whole number sliding sideways when it gains or loses a digit, so a centered number re-centers
// smoothly instead of jumping. (Discrete changes, like adding $320, use the drum roll above.)
function CounterDemo() {
  const p = usePersonality();
  const mv = useMotionValue(0);
  const [n, setN] = useState(0);
  useMotionValueEvent(mv, "change", (v) => setN(Math.round(v)));
  const run = (to: number) => {
    animate(mv, to, { duration: p.ms(1100) / 1000, ease: p.easeOut });
  };
  return (
    <div className="fd__stack">
      <div className="fd__counter-row">
        <motion.span layout="position" transition={{ layout: p.follow("small") }} className="fd__counter" aria-live="off">
          ${n.toLocaleString("en-US")}
        </motion.span>
      </div>
      <div className="fd__row">
        <PressButton variant="secondary" onClick={() => run(0)}>Reset</PressButton>
        <PressButton onClick={() => run(mv.get() < 1000 || mv.get() > 900000 ? 12480 : Math.round(mv.get() * 9.7))}>Count up</PressButton>
      </div>
    </div>
  );
}

// ---------- list

const NAMES = ["Rent", "Groceries", "Gym", "Coffee", "Train pass", "Phone", "Cinema", "Books"];

function ListDemo() {
  const p = usePersonality();
  const initial = () => NAMES.slice(0, 4).map((n, i) => ({ id: i, name: n }));
  const [items, setItems] = useState(initial);
  const [round, setRound] = useState(0);
  const next = useRef(4);
  const add = () => {
    const id = next.current++;
    setItems((xs) => {
      // the next name not on the list already: spam never shows the same item twice
      const taken = new Set(xs.map((x) => x.name));
      let k = 0;
      while (k < NAMES.length - 1 && taken.has(NAMES[(id + k) % NAMES.length])) k++;
      return [{ id, name: NAMES[(id + k) % NAMES.length] }, ...xs].slice(0, 6);
    });
  };
  const remove = (id: number) => setItems((xs) => xs.filter((x) => x.id !== id));
  return (
    <>
      <ul className="fd__list" key={round}>
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <ListRow key={item.id} spring={p.follow("medium")} pop mask={false} className="fd__list-li">
              <div className="fd__list-row">
                <span>{item.name}</span>
                <button className="fd__list-x" onClick={() => remove(item.id)} aria-label={`Remove ${item.name}`}>
                  <X className="fd__icon fd__icon--sm" aria-hidden="true" />
                </button>
              </div>
            </ListRow>
          ))}
        </AnimatePresence>
      </ul>
      {/* the controls never move: pinned to the bottom of the tile, centered, one height */}
      <div className="fd__controls">
        <PressButton variant="secondary" onClick={add}><Plus {...icon} className="fd__icon fd__icon--sm" />Add</PressButton>
      </div>
    </>
  );
}


// ---------- morphing

// Morphing: when an element changes state, what both states share is kept and moved, never
// removed and redrawn. Only what is new appears, and only what is gone leaves.
// A row that opens into a card: the avatar grows and moves, the name grows into the heading, both
// travel to their new places on one spring (layout), and the new details fade in only once there is
// room. Every shared part is measured against the card itself (no layout on in-between wrappers),
// so each one takes one straight path; nested layout boxes add their paths and drift sideways.
// Closing, the details leave first and at once (out of the flow, so they never reshape the row),
// then the shared parts glide back.
function MorphDemo() {
  const p = usePersonality();
  const [open, setOpen] = useState(false);
  // A morph is a passage, not a moment to watch: one step quicker than an ordinary move of this size
  // (the small spring instead of the medium one), and never past the morph ceiling.
  const move = morphSpring(p, p.name === "playful" ? Math.min(p.bounce("small"), 0.25) : 0, "small");
  return (
    <LayoutGroup id="morph-card">
      <motion.button
        layout
        className={`fd__morph-card${open ? " is-open" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        transition={{ layout: move }}
        style={{ borderRadius: 20 }}
      >
        <motion.span layout transition={{ layout: move }} className="fd__morph-avatar" style={{ borderRadius: 999 }}>
          <motion.span layout transition={{ layout: move }}>JM</motion.span>
        </motion.span>
        <span className="fd__morph-text">
          {/* the name keeps its identity and grows into the heading: a layout scale, not a swap */}
          <motion.span layout transition={{ layout: move }} className="fd__morph-name">Jack Miller</motion.span>
          <motion.span layout="position" transition={{ layout: move }} className="fd__morph-sub">Friend · last sent $40</motion.span>
        </span>
        <AnimatePresence initial={false} mode="popLayout">
          {open && (
            <motion.span
              key="more"
              // layout: as it leaves it is scale-corrected against the card, never stretched by it
              layout="position"
              transition={{ layout: move }}
              className="fd__morph-more"
              initial={{ opacity: 0, y: p.textTravel }}
              animate={{ opacity: 1, y: 0, transition: { ...p.tween(240), delay: springSeconds(move) * 0.45 } }}
              exit={{ opacity: 0, transition: p.tween(80) }}
            >
              <span className="fd__morph-line"><span>Phone</span><b>+1 415 555 0142</b></span>
              <span className="fd__morph-line"><span>Bank</span><b>•••• 4821</b></span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </LayoutGroup>
  );
}

// ---------- list rows (kit)

/** A row in a list, used by every list in the playground. No layout animation anywhere: the rows
 *  around it move only because its real height changes, so nothing can fight (a layout animation
 *  re-measured mid-growth made the list jerk when a row re-rendered, e.g. Saving to Saved).
 *  Arriving: it opens its own room (its height grows on the spring that pushes the rows below) and
 *  fades and settles in as that room opens, from the first frame; what lies past its room fades
 *  out on a soft gradient edge, never a hard cut. Leaving: it fades and shrinks a touch in place,
 *  keeping its room, then the room closes on the same spring ("fade"); a row that already left
 *  on its own (swiped away) only closes its room ("collapse"). An undo mid-exit returns the row. */
export const ListRow = forwardRef<HTMLElement, { spring: Transition; className?: string; children: ReactNode; pop?: boolean; as?: "li" | "div"; leave?: "fade" | "collapse"; mask?: boolean }>(
  function ListRow({ spring, className = "", children, pop, as = "li", leave = "fade", mask: masked = true }, ref) {
    const p = usePersonality();
    const presence = useContext(PresenceContext);
    const [present, safeToRemove] = usePresence();
    const wasThere = presence?.initial === false;
    const inner = useRef<HTMLDivElement>(null);
    const room = useMotionValue(wasThere ? 1 : 0); // share of its own height that is open
    const full = useRef(0);
    const entering = useRef(!wasThere);
    // 0 px on the very first frame: "auto" there would make the rows below jump down and back
    const height = useTransform(room, (r) => (r >= 1 ? "auto" : `${Math.max(0, r) * full.current}px`));
    // Is a mask needed at all? Only when the row has no surface of its own (bare text and icons): then
    // its lower part would show over the next row while its room opens. A row in its own container
    // (a card, a filled row) needs none: it simply appears, one layer below its neighbours, whose
    // own surfaces cover what is not in its room yet.
    const mask = useTransform(room, (r) => (!masked || r >= 1 || !entering.current ? "none" : `linear-gradient(to bottom, #000 calc(${r * 100}% - 28px), transparent ${r * 100}%)`));
    const zIndex = useTransform(room, (r) => (entering.current && r < 1 ? 0 : 1));
    const enterOpacity = useTransform(room, (r) => (entering.current ? Math.min(1, Math.max(0, (r - 0.2) / 0.7)) : 1));
    const enterScale = useTransform(room, (r) => (entering.current ? (pop ? p.enterScale : 0.97) + (1 - (pop ? p.enterScale : 0.97)) * Math.min(1, r) : 1));
    const leaveOpacity = useMotionValue(1);
    const leaveScale = useMotionValue(1);
    const opacity = useTransform([enterOpacity, leaveOpacity], ([a, b]: number[]) => a * b);
    const scale = useTransform([enterScale, leaveScale], ([a, b]: number[]) => a * b);
    useLayoutEffect(() => {
      if (inner.current) full.current = inner.current.offsetHeight;
    });
    useEffect(() => {
      const runs: { stop: () => void }[] = [];
      if (present) {
        runs.push(animate(leaveOpacity, 1, p.tween(160)), animate(leaveScale, 1, p.follow("small")));
        if (room.get() < 1) {
          const a = animate(room, 1, entering.current && pop ? p.spring("medium", Math.min(p.bounce("medium"), 0.2)) : spring);
          a.then(() => { entering.current = false; });
          runs.push(a);
        }
        return () => runs.forEach((r) => r.stop());
      }
      entering.current = false;
      if (inner.current) full.current = inner.current.offsetHeight;
      const close = () => {
        const c = animate(room, 0, spring);
        c.then(() => safeToRemove?.());
        runs.push(c);
      };
      if (leave === "collapse") close();
      else {
        runs.push(animate(leaveScale, 0.97, p.tween(140)));
        const a = animate(leaveOpacity, 0, p.tween(140));
        a.then(() => { if (!usePresenceGone.current) close(); });
        runs.push(a);
      }
      return () => runs.forEach((r) => r.stop());
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [present]);
    const usePresenceGone = useRef(false);
    // set back on every mount: StrictMode runs effects twice, and a flag left true would keep a
    // faded row holding its room forever
    useEffect(() => {
      usePresenceGone.current = false;
      return () => { usePresenceGone.current = true; };
    }, []);
    const Tag = as === "li" ? motion.li : motion.div;
    return (
      <Tag ref={ref as never} className={className} style={{ height, maskImage: mask, WebkitMaskImage: mask, overflow: useTransform(room, (r) => (r >= 1 || (!masked && entering.current) ? "visible" : "clip")), position: "relative", zIndex, pointerEvents: present ? undefined : "none" }}>
        <motion.div ref={inner} style={{ opacity, scale, originY: 0 }}>
          {children}
        </motion.div>
      </Tag>
    );
  },
);

// ---------- presence

// The popover grows from its trigger's corner: a small scale (it reads as coming out of the
// button) plus a gentle clip-path resize. It leaves quicker and simpler than it came: one fade
// with a slight shrink, no clip and no per-item motion, so the exit never looks messy.
// Hover is one highlight that glides to the hovered item (it appears in place the first time,
// then travels), the same idea as a tab indicator. Labels always sit above it.
// The shadow sits on a wrapper so the clip does not cut it.
const POPOVER_ITEMS = ["Income", "Spending", "Transfers"];

function PopoverDemo() {
  const p = usePersonality();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const last = useRef<{ top: number; height: number } | null>(null);
  const prevHover = useRef<number | null>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const closed = "inset(0% 10% 18% 0% round 12px)"; // a gentle resize, not a collapse
  const el = hover === null ? null : items.current[hover];
  if (el) last.current = { top: el.offsetTop, height: el.offsetHeight };
  const jump = prevHover.current === null; // first appearance: place it, do not slide in from elsewhere
  useEffect(() => {
    prevHover.current = hover;
  }, [hover]);
  const wrap = useRef<HTMLDivElement>(null);
  // Escape (focus goes back to the trigger) or a press anywhere outside closes it
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      wrap.current?.querySelector("button")?.focus();
    };
    const down = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", down);
    };
  }, [open]);
  return (
    <div className="fd__popover-wrap" ref={wrap}>
      <PressButton variant="secondary" ariaExpanded={open} onClick={() => { setOpen((x) => !x); setHover(null); }}>Filters</PressButton>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fd__popover"
            style={{ originX: 0, originY: 0 }}
            initial={{ opacity: 0, scale: p.enterScale, y: -2, ...p.squash.initial }}
            // Playful: the size swings past full and the panel squashes as it lands; it has room
            animate={{ opacity: 1, scale: 1, y: 0, ...p.squash.animate, transition: { scale: p.spring("small", p.name === "playful" ? 0.4 : 0), ...p.squash.transition, y: p.spring("small", 0), opacity: p.tween(100) } }}
            exit={{ opacity: 0, scale: 1 - (1 - p.enterScale) / 2, scaleX: 1, scaleY: 1, transition: p.tween(110) }}
          >
            <motion.div
              className="fd__popover-body"
              initial={{ clipPath: closed }}
              animate={{ clipPath: "inset(0% 0% 0% 0% round 12px)", transition: p.tween(200) }}
              onMouseLeave={() => setHover(null)}
            >
              <motion.span
                className="fd__popover-hl"
                aria-hidden="true"
                initial={false}
                animate={{ y: last.current?.top ?? 0, opacity: hover === null ? 0 : 1 }}
                transition={{ y: jump ? { duration: 0 } : p.spring("small", Math.min(p.bounce("small"), 0.2)), opacity: p.tween(hover === null ? 140 : 90) }}
                style={{ height: last.current?.height ?? 0 }}
              />
              {POPOVER_ITEMS.map((x, i) => (
                <motion.button
                  key={x}
                  ref={(node) => { items.current[i] = node; }}
                  className="fd__popover-item"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { ...p.tween(160), delay: p.delay(30 + i * p.stagger * 0.4) } }}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onClick={() => setOpen(false)}
                >
                  {x}
                </motion.button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// One tooltip for the whole group. The first one waits a moment (passing over icons should not
// flash tooltips). Once it is open, moving to a neighbour does not close it: the same tooltip
// glides over to the new icon and its text swaps, so the eye follows one object. It closes only
// after the pointer has left the group for a beat, which also bridges the gaps between icons.
const TOOLTIP_DELAY = 250;
const TOOLTIP_LINGER = 120;
const TIP_ITEMS = [
  { id: "Send", Icon: ArrowUpRight },
  { id: "Request", Icon: ArrowDownLeft },
  { id: "Exchange", Icon: ArrowLeftRight },
];

function TooltipsDemo() {
  const p = usePersonality();
  const [active, setActive] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const openTimer = useRef<number>(0);
  const closeTimer = useRef<number>(0);
  const anchors = useRef<(HTMLSpanElement | null)[]>([]);
  const enter = (i: number) => {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    setActive(i);
    if (openRef.current) return; // already open: it just moves
    openTimer.current = window.setTimeout(() => {
      openRef.current = true;
      setOpen(true);
    }, TOOLTIP_DELAY);
  };
  const leave = () => {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      openRef.current = false;
      setOpen(false);
    }, TOOLTIP_LINGER);
  };
  const a = active === null ? null : anchors.current[active];
  const x = a ? a.offsetLeft + a.offsetWidth / 2 : 0;
  const move = p.spring("small", Math.min(p.bounce("small"), 0.35));
  const pop = p.spring("small", p.name === "playful" ? 0.4 : 0);
  return (
    <div className="fd__row fd__tips">
      {TIP_ITEMS.map(({ id, Icon }, i) => (
        <span key={id} ref={(n) => { anchors.current[i] = n; }} className="fd__tip-anchor" onMouseEnter={() => enter(i)} onMouseLeave={leave}>
          <PressButton variant="icon" ariaLabel={id}><Icon {...icon} /></PressButton>
        </span>
      ))}
      <AnimatePresence>
        {open && active !== null && (
          <motion.span
            className="fd__tip"
            role="tooltip"
            // grows from the edge that faces its trigger (it sits above the icon), never from its center
            style={{ originY: 1 }}
            initial={{ opacity: 0, x, y: 3, scale: p.enterScale, ...p.squash.initial }}
            animate={{ opacity: 1, x, y: 0, scale: 1, ...p.squash.animate }}
            exit={{ opacity: 0, transition: p.tween(90) }}
            transition={{ x: move, y: p.tween(120), scale: pop, ...p.squash.transition, opacity: p.tween(100) }}
          >
            <SwapWord word={TIP_ITEMS[active].id} />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

// Toasts stack: the newest sits in front; older ones tuck behind it, smaller, with a white veil
// over them (not see-through, so a deep stack never shows toasts through each other).
// Hovering the stack fans it out and pauses the timers. A system message: no blur on such a small
// dark surface, and no bounce outside Playful.
//
// The fan-out is one motion: a single `spread` value (0 folded, 1 fanned) drives every toast's
// offset and size, so the stack moves as one object and every toast arrives in the same phase.
// Toasts animating on their own springs, or a scale on the whole list (it stretches the text), make
// the stack twitch. Playful: the spread swings a little past full as it fans out, so the stack
// stretches like one elastic thing; it folds back flat and quicker. Only the new toast pops on its own.
const TOAST_MESSAGES = ["Payment sent", "Card frozen", "Copied to clipboard", "Limit updated", "Receipt saved"];
const TOAST_VISIBLE = 3;
const TOAST_STEP = 10; // offset of each tucked toast
const TOAST_GAP = 52; // offset of each toast when fanned out

function ToastDemo() {
  const p = usePersonality();
  const [toasts, setToasts] = useState<number[]>([]);
  const [expanded, setExpanded] = useState(false);
  const hovering = useRef(false);
  const leaveTimer = useRef<number>(0);
  const count = useRef(0);
  const life = 4000 / p.speed;
  const spread = useMotionValue(0);
  const dismiss = (id: number) => setToasts((xs) => xs.filter((x) => x !== id));
  const expire = (id: number) => {
    window.setTimeout(() => (hovering.current ? expire(id) : dismiss(id)), life);
  };
  const add = () => {
    const id = count.current++;
    setToasts((xs) => [id, ...xs]);
    expire(id);
  };
  const fan = (open: boolean) => {
    setExpanded(open);
    // from the live value, so a quick in and out reverses instead of restarting
    animate(spread, open ? 1 : 0, open ? p.spring("medium", p.name === "playful" ? 0.25 : 0) : p.follow("small"));
  };
  const enter = () => {
    clearTimeout(leaveTimer.current);
    hovering.current = true;
    if (!expanded) fan(true);
  };
  const leave = () => {
    hovering.current = false;
    leaveTimer.current = window.setTimeout(() => fan(false), 120);
  };
  useEffect(() => () => clearTimeout(leaveTimer.current), []);
  return (
    <div className="fd__toast-wrap">
      <PressButton variant="primary" onClick={add}>Show toast</PressButton>
      <ol className="fd__toasts">
        <AnimatePresence initial={false}>
          {toasts.map((id, i) => (
            <Toast
              key={id}
              index={i}
              spread={spread}
              expanded={expanded}
              text={TOAST_MESSAGES[id % TOAST_MESSAGES.length]}
              onEnter={enter}
              onLeave={leave}
              onUndo={() => dismiss(id)}
            />
          ))}
        </AnimatePresence>
      </ol>
    </div>
  );
}

function Toast({ index, spread, expanded, text, onEnter, onLeave, onUndo }: {
  index: number;
  spread: ReturnType<typeof useMotionValue<number>>;
  expanded: boolean;
  text: string;
  onEnter: () => void;
  onLeave: () => void;
  onUndo: () => void;
}) {
  const p = usePersonality();
  const d = Math.min(index, TOAST_VISIBLE - 1); // deeper toasts wait exactly behind the last visible one
  // Depth changes when a toast is added: it eases to its new place flat (it follows the change).
  const depth = useMotionValue(d);
  useEffect(() => {
    animate(depth, d, p.follow("medium"));
  }, [d]);
  // Entrance: only the new toast pops (Playful swings and squashes), the rest just follow.
  // it rises by a share of its own height
  const [toastRef, enterY] = useEntranceTravel<HTMLLIElement>(p);
  const enterS = useMotionValue(p.enterScale);
  useEffect(() => {
    animate(enterY, 0, p.name === "playful" ? p.spring("medium") : p.follow("medium"));
    animate(enterS, 1, p.name === "playful" ? p.spring("small") : p.follow("small"));
  }, []);
  const y = useTransform([spread, depth, enterY], ([s, k, e]: number[]) => -(k * TOAST_STEP + k * (TOAST_GAP - TOAST_STEP) * s) + e);
  const scale = useTransform([spread, depth, enterS], ([s, k, e]: number[]) => (1 - k * 0.05 * (1 - Math.min(Math.max(s, 0), 1))) * e);
  return (
    <motion.li
      ref={toastRef}
      className="fd__toast"
      role="status"
      // anchored to the bottom edge it comes from, so it scales from there, not from its center
      style={{ zIndex: 100 - index, y, scale, originY: 1 }}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      initial={{ opacity: 0, ...p.squash.initial }}
      animate={{ opacity: index < TOAST_VISIBLE ? 1 : 0, ...p.squash.animate }}
      exit={{ opacity: 0, scaleX: 0.94, scaleY: 0.94, transition: p.tween(160) }}
      transition={{ ...p.squash.transition, opacity: p.tween(200) }}
    >
      <span className="fd__toast-text">{text}</span>
      <button className="fd__toast-undo" onClick={onUndo}>Undo</button>
      <motion.span
        className="fd__toast-veil"
        aria-hidden="true"
        initial={false}
        animate={{ opacity: expanded ? 0 : d * 0.28 }}
        transition={p.tween(200)}
      />
    </motion.li>
  );
}

// ---------- drag: follows the finger 1:1, resists past an edge, release continues its speed

const DRAG_CARDS = [
  { title: "Coffee subscription", sub: "$4.99 a month" },
  { title: "Music streaming", sub: "$10.99 a month" },
  { title: "Cloud storage", sub: "$2.99 a month" },
  { title: "Gym membership", sub: "$39 a month" },
  { title: "News app", sub: "$6 a month" },
  { title: "Language course", sub: "$12 a month" },
];

// Always three cards. Swiping one away removes it (its room closes, the cards above slide down)
// and a new one arrives on top, opening its own room at the same time, so the list keeps its
// size and nothing overlaps.
function DragDemo() {
  const p = usePersonality();
  const next = useRef(3);
  const [cards, setCards] = useState(() => [0, 1, 2].map((i) => ({ id: i })));
  const dismiss = (id: number) => {
    const n = next.current++;
    setCards((cs) => [{ id: n }, ...cs.filter((c) => c.id !== id)]);
  };
  return (
    <div className="fd__drag-area">
      <AnimatePresence initial={false}>
        {cards.map((c) => (
          <ListRow key={c.id} as="div" spring={p.follow("medium")} pop mask={false} leave="collapse" className="fd__drag-slot">
            <SwipeCard card={DRAG_CARDS[c.id % DRAG_CARDS.length]} onGone={() => dismiss(c.id)} />
          </ListRow>
        ))}
      </AnimatePresence>
    </div>
  );
}

function SwipeCard({ card, onGone }: { card: { title: string; sub: string }; onGone: () => void }) {
  const p = usePersonality();
  const x = useMotionValue(0);
  const tilt = p.name === "playful" ? 10 : p.name === "balanced" ? 4 : 0;
  const rotate = useTransform(x, [-200, 200], [-tilt, tilt]);
  const opacity = useTransform(x, [-260, -150, 0, 150, 260], [0, 1, 1, 1, 0]);
  const elastic = p.name === "calm" || p.name === "quick" ? 0.15 : p.name === "playful" ? 0.45 : 0.3;
  const drag = useRef<{ id: number; startX: number; samples: { x: number; t: number }[] } | null>(null);
  const done = useRef(false);
  const LIMIT = 150;
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (drag.current || done.current) return; // one finger owns the drag
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
    x.stop(); // grabbing mid-flight takes over from wherever the card is
    drag.current = { id: e.pointerId, startX: e.clientX - x.get(), samples: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const raw = e.clientX - d.startX;
    // Phase 1: 1:1 with the finger; past the soft edge, move only a fraction (rubber band).
    const over = Math.abs(raw) - LIMIT;
    x.set(over > 0 ? Math.sign(raw) * (LIMIT + over * elastic) : raw);
    d.samples = [...d.samples.slice(-4), { x: e.clientX, t: e.timeStamp }];
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const velocity = last.t > first.t ? ((last.x - first.x) / (last.t - first.t)) * 1000 : 0; // px/s
    const offset = x.get();
    // Phase 2: a spring takes over with the finger's speed. Commit on distance OR velocity.
    if (Math.abs(offset) > 110 || Math.abs(velocity) > 500) {
      done.current = true;
      const dir = Math.sign(offset || velocity);
      const fly = animate(x, dir * 420, { type: "spring", visualDuration: 0.35 / p.speed, bounce: 0, velocity });
      // its room starts closing as it clears the list, not after a pause
      window.setTimeout(onGone, 160 / p.speed);
      void fly;
    } else {
      animate(x, 0, { ...p.spring("medium"), velocity });
    }
  };
  return (
    <motion.div
      className="fd__drag-card"
      style={{ x, rotate, opacity, touchAction: "pan-y" }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div className="fd__drag-title">{card.title}</div>
      <div className="fd__drag-sub">{card.sub} · swipe to dismiss</div>
    </motion.div>
  );
}

// ---------- error

function ErrorDemo() {
  const p = usePersonality();
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const amp = p.name === "calm" || p.name === "quick" ? 3 : p.name === "playful" ? 8 : 5;
  const submit = () => {
    if (!value.trim()) {
      setError(true);
      // Imperative, from the live position (null): repeated submits never snap the field back first
      if (input.current) animate(input.current, { x: [null, -amp, amp, -amp * 0.6, amp * 0.6, 0] }, { duration: p.ms(320) / 1000, ease: EASE_IN_OUT });
    }
  };
  return (
    <div className="fd__stack fd__stack--left">
      <input
        ref={input}
        className={`fd__input${error ? " is-error" : ""}`}
        placeholder="Email"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          if (e.target.value) setError(false);
        }}
      />
      <div className="fd__error-slot">
        <AnimatePresence initial={false}>
          {error && (
            <motion.span
              className="fd__error"
              initial={{ opacity: 0, y: -p.textTravel * 0.5, filter: `blur(${p.blur / 2}px)` }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, transition: p.tween(120) }}
              transition={p.tween(220)}
            >
              Enter an email to continue
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <PressButton onClick={submit}>Submit</PressButton>
    </div>
  );
}
