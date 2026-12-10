// Moments B: onboarding steps, bottom sheets, toast with undo, optimistic list. Each lives in the
// shared phone frame. Built only from the Foundations kit and tokens: every number comes from
// usePersonality().

import "./moments-b.css";
import { forwardRef, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent as RPointerEvent } from "react";
import { AnimatePresence, PresenceContext, animate, motion, useMotionValue, usePresence, useTransform, type MotionValue, type Transition } from "motion/react";
import {
  ArrowLeftRight,
  Bell,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronLeft,
  CircleAlert,
  Coffee,
  Gift,
  LoaderCircle,
  PiggyBank,
  Plus,
  Send,
  ShieldCheck,
  ShoppingBag,
  Star,
  Target,
  Trash2,
  Wallet,
  Wifi,
  WifiOff,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { EASE_IN_OUT, NO_BLUR, PressButton, SwapIcon, SwapWord, icon, springSeconds, usePersonality, type Bezier } from "../Foundations";
import { PHONE_SCALE, Phone } from "./phone";
import { ListRow } from "./list-row";

type Controls = ReturnType<typeof animate>;
const EASE_HOVER: Bezier = [0.25, 0.1, 0.25, 1];

/** The perceived duration (s) of a personality spring, to build a shorter variant of it. */

/** A Lucide glyph drawn filled: the shape takes the ink, its inner lines are cut out in the
 *  surface colour behind it. */
function Filled({ Icon, size = 20 }: { Icon: LucideIcon; size?: number; cut?: string }) {
  // drawn as an outline: filled Lucide glyphs lose their inner lines and read as blobs
  return <Icon width={size} height={size} strokeWidth={1.8} aria-hidden="true" style={{ display: "block" }} />;
}


// ---------- 1. onboarding steps

type Feature = { Icon: LucideIcon; title: string; body: string };
type Step = { key: string; Icon: LucideIcon; title: string; body: string; tint: string; ink: string; features: Feature[] };
const STEPS: Step[] = [
  {
    key: "save", Icon: PiggyBank, title: "Saving, made simple", body: "Put money aside a little at a time.", tint: "#f2f2f2", ink: "#202020",
    features: [
      { Icon: Zap, title: "Start with $1", body: "No fees and no minimum balance." },
      { Icon: Star, title: "Earn every day", body: "Interest lands daily, in real time." },
    ],
  },
  {
    key: "goal", Icon: Target, title: "Set a monthly goal", body: "Pick an amount and we keep count.", tint: "#f2f2f2", ink: "#202020",
    features: [
      { Icon: Gift, title: "Name it", body: "A trip, a gift, a rainy day." },
      { Icon: CalendarDays, title: "Make it monthly", body: "We split it into small steps." },
    ],
  },
  {
    key: "alerts", Icon: Bell, title: "Stay ahead of bills", body: "A gentle nudge before one is due.", tint: "#f2f2f2", ink: "#202020",
    features: [
      { Icon: ShieldCheck, title: "Protected balance", body: "Bills never dip into savings." },
      { Icon: Wallet, title: "Withdraw anytime", body: "Your money, whenever you need it." },
    ],
  },
];
const DONE: Step = { key: "done", Icon: Check, title: "You're all set", body: "Your space is ready. Have a look around.", tint: "#f2f2f2", ink: "#202020", features: [] };

// Direction is the lesson: forward, the old step leaves to the left and the new one comes from
// the right; back mirrors it, so the user always knows which way they are going. Old and new
// share one grid cell, so a quick Back during a Next only reverses the same two panels. The sheet
// keeps one height on every step, so nothing around the words has to move.
export function OnboardingStepsDemo() {
  const p = usePersonality();
  const [step, setStep] = useState(0); // 0..2 are steps, 3 is the finished screen
  const [dir, setDir] = useState(1);
  const done = step === 3;
  const s = done ? DONE : STEPS[step];
  const go = (d: number) => {
    setDir(d);
    setStep((x) => Math.min(3, Math.max(0, x + d)));
  };
  const restart = () => {
    setDir(-1);
    setStep(0);
  };

  // The icon stays anchored and swaps in place; only the words travel. Playful gives the tile
  // a small kick on every change, from its live scale so spam-clicks never snap it back.
  const kick = useMotionValue(1);
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return; // not on mount
    shownStep.current = step;
    if (p.name === "playful") animate(kick, [null, 1.08, 1], { duration: p.ms(360) / 1000, ease: p.easeOut, times: [0, 0.35, 1] });
  }, [step]);

  // a step is the whole panel, so it travels the panel's share: the screen's width, clamped
  const travel = p.travelFor(402);
  // steps sit side by side, so a step changes strictly sideways: nothing inside drifts up or down
  const reveal = p.tween(p.reveal.duration, p.reveal.ease as Bezier);
  const panel = {
    enter: (d: number) => ({ x: d * travel, opacity: 0, filter: p.textBlur }),
    center: {
      x: 0,
      opacity: 1,
      filter: NO_BLUR,
      // Playful swings on x (there is room sideways); the rest land without overshoot.
      transition: { x: p.spring("medium", p.name === "playful" ? undefined : 0), opacity: p.tween(220), filter: p.tween(320) },
    },
    // Leaving is shorter and travels half as far: once the user moved on, it is only in the way.
    exit: (d: number) => ({ x: -d * travel * 0.5, opacity: 0, filter: p.textBlur, transition: p.tween(160) }),
  };
  const label = step < 2 ? "Next" : step === 2 ? "Get started" : "Start over";
  const back = step > 0 && !done;

  return (
    <Phone className="tmb__ob-screen">
      {/* the app behind, quiet and dimmed: the sheet is the only thing to read */}
      <div className="tmb__ob-behind" aria-hidden="true">
        <div className="tmb__ob-kicker">Savings</div>
        <div className="tmb__ob-amount">$1,790<span>.84</span></div>
        <div className="tmb__ob-sub">Estimated in 10 years</div>
      </div>
      <div className="tmb__ob-dim" aria-hidden="true" />
      <div className="tmb__ob-sheet" role="dialog" aria-label="Get started">
        <div className="tmb__ob-top">
          <motion.div className="tmb__ob-back" initial={false} animate={{ opacity: back ? 1 : 0, scale: back ? 1 : p.enterScale }} transition={{ opacity: p.tween(160), scale: p.spring("small", 0) }} style={{ pointerEvents: back ? "auto" : "none" }} inert={!back} aria-hidden={!back}>
            <PressButton variant="icon" className="tmb__round" ariaLabel="Back" onClick={() => go(-1)}>
              <ChevronLeft {...icon} />
            </PressButton>
          </motion.div>
          <span />
          <span className="tmb__ob-spacer" />
        </div>
        <motion.div
          className="tmb__ob-icon"
          style={{ scale: kick }}
          initial={false}
          animate={{ backgroundColor: s.tint, color: s.ink }}
          transition={p.tween(300, EASE_HOVER)}
        >
          <SwapIcon state={s.key}>
            <Filled Icon={s.Icon} size={40} />
          </SwapIcon>
        </motion.div>
        <div className="tmb__ob-cell" aria-live="polite">
          <AnimatePresence initial={false} custom={dir}>
            <motion.div key={s.key} className="tmb__ob-panel" custom={dir} variants={panel} initial="enter" animate="center" exit="exit">
              <motion.h3 className="tmb__ob-title">
                {s.title}
              </motion.h3>
              <motion.p className="tmb__ob-body" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...reveal, delay: p.delay(p.stagger) }}>
                {s.body}
              </motion.p>
              {s.features.length > 0 && (
                <ul className="tmb__ob-features">
                  {s.features.map((f) => (
                    <li key={f.title} className="tmb__ob-feature">
                      <span className="tmb__ob-ficon"><Filled Icon={f.Icon} size={26} /></span>
                      <span>
                        <span className="tmb__ob-ftitle">{f.title}</span>
                        <span className="tmb__ob-fbody">{f.body}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="tmb__ob-steps"><StepDots step={step} /></div>
        <PressButton variant="primary" className="tmb__ob-next tmb__pill" onClick={() => (done ? restart() : go(1))}>
          <SwapWord word={label} blur={false} />
        </PressButton>
      </div>
    </Phone>
  );
}

// The active dot grows into a pill and its neighbours slide to make room. Widths are springs;
// each dot's position is derived from the widths before it, so the row can never drift apart
// mid-move. The width shows through a clip-path, so the pill's round ends never distort (a
// scaleX would squash them). Playful lets the pill squash as it lands, on the pill only.
const DOT = 6;
const PILL = 20;
const GAP = 6;
const SLOT = 28; // room for a playful overshoot of the width

function StepDots({ step }: { step: number }) {
  const p = usePersonality();
  const active = Math.min(step, 2);
  const w0 = useMotionValue(active === 0 ? PILL : DOT);
  const w1 = useMotionValue(active === 1 ? PILL : DOT);
  const w2 = useMotionValue(active === 2 ? PILL : DOT);
  const x1 = useTransform(w0, (a) => a + GAP);
  const x2 = useTransform([w0, w1], ([a, b]: number[]) => a + b + GAP * 2);
  // No squash on first render, only once the selection has moved.
  const startActive = useRef(active);
  const moved = useRef(false);
  if (active !== startActive.current) moved.current = true;
  const runs = useRef<Controls[]>([]);
  const prev = useRef(active);
  useEffect(() => {
    if (prev.current === active) return;
    prev.current = active;
    // No stop() first: a new animation on a motion value keeps its velocity, so a reversal turns.
    const t = p.spring("medium", p.name === "playful" ? undefined : p.name === "balanced" ? 0.1 : 0);
    runs.current = [w0, w1, w2].map((w, i) => animate(w, i === active ? PILL : DOT, t));
  }, [active]);
  useEffect(() => () => runs.current.forEach((c) => c.stop()), []);
  const xs: (MotionValue<number> | number)[] = [0, x1, x2];
  return (
    <motion.div
      className="tmb__dots"
      role="img"
      aria-label={step === 3 ? "All steps done" : `Step ${active + 1} of 3`}
      initial={false}
      animate={{ opacity: step === 3 ? 0 : 1 }}
      transition={p.tween(200)}
    >
      {[w0, w1, w2].map((w, i) => (
        <Dot key={i} w={w} x={xs[i]} active={i === active} squash={p.name === "playful" && moved.current && i === active} />
      ))}
    </motion.div>
  );
}

function Dot({ w, x, active, squash }: { w: MotionValue<number>; x: MotionValue<number> | number; active: boolean; squash: boolean }) {
  const p = usePersonality();
  const clipPath = useTransform(w, (v) => `inset(0px ${SLOT - v}px 0px 0px round ${DOT / 2}px)`);
  return (
    <motion.span
      className="tmb__dot"
      style={{ x, clipPath }}
      initial={false}
      animate={{ backgroundColor: active ? "#111111" : "#d6d6d6", scaleY: squash ? [null, 0.72, 1.08, 1] : 1 }}
      transition={{
        backgroundColor: p.tween(220, EASE_HOVER),
        scaleY: squash ? { duration: p.ms(420) / 1000, ease: EASE_IN_OUT, times: [0, 0.45, 0.75, 1] } : p.tween(150),
      }}
    />
  );
}

// ---------- 2. bottom sheets

type SheetKind = "floating" | "default" | "layered";
const KINDS: { id: SheetKind; label: string; hint: string }[] = [
  { id: "floating", label: "Floating", hint: "A small card with space all round it" },
  { id: "default", label: "Default", hint: "Edge to edge, the screen behind dims" },
  { id: "layered", label: "Layered", hint: "The screen steps back behind the sheet" },
];
// how far each kind runs below the screen edge, so an upward swing never shows a gap
const EXTRA: Record<SheetKind, number> = { floating: 0, default: 64, layered: 64 };
const BAND = 40; // the most a sheet can be pulled above its open position
const SHEET_ROWS = [
  { Icon: ArrowLeftRight, label: "Between my accounts" },
  { Icon: Send, label: "To someone else" },
  { Icon: CalendarClock, label: "Schedule a transfer" },
];
const LAYERED_ROWS = ["Jack Miller", "Ana Costa", "Sam Lee", "Priya Shah", "Tom Becker"];

// One number drives each sheet: its y. The backdrop, the screen stepping back and its corners are
// derived from it, never animated on their own, so whatever moves the sheet (a button, a finger, a
// spring carrying a flick) moves them in exact step. Finger down: y follows 1:1. Release: a spring
// takes over with the finger's speed. Bounce needs a cause: a flick may swing, a button close may not.
// The kind can only change while the sheet is closed: the choice sits under the backdrop, and an
// open sheet keeps its own kind until it is fully gone.
const SHEET_EASE: Bezier = [0.32, 0.72, 0, 1];

export function BottomSheetDemo() {
  const p = usePersonality();
  const [choice, setChoice] = useState<SheetKind>("default");
  const [kind, setKind] = useState<SheetKind>("default"); // the kind on screen, set on open
  const kindRef = useRef(kind);
  kindRef.current = kind;
  const [open, setOpen] = useState(false);
  const [opens, setOpens] = useState(0); // remounts the rows, so they stagger in on every open
  const y = useMotionValue(2000);
  const h = useRef(400); // visible height of the open sheet, measured on open
  const closedAt = () => h.current + 80; // far enough that its shadow is fully below the screen too
  const sheet = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLDivElement>(null);
  const progress = useTransform(y, (v) => Math.min(1, Math.max(0, 1 - v / h.current)));
  const backdrop = useTransform(progress, (t) => t * (kindRef.current === "floating" ? 0.22 : kindRef.current === "layered" ? 0.05 : 0.32));
  // Layered: the screen steps back as the sheet comes up: it shrinks from its top edge, slides down to
  // just under the status bar and rounds its corners, over black. A strip of it stays visible above the
  // sheet, so the two read as a stack of cards. All three come from the sheet's position.
  const layered = () => kindRef.current === "layered";
  const behindScale = useTransform(progress, (t) => (layered() ? 1 - 0.085 * t : 1));
  // its top edge settles well clear of the status bar, so the two never touch
  const behindY = useTransform(progress, (t) => (layered() ? 64 * t : 0));
  const behindRadius = useTransform(progress, (t) => (layered() ? 56 - 30 * t : 56));
  const elastic = p.name === "calm" || p.name === "quick" ? 0.15 : p.name === "playful" ? 0.45 : 0.3;
  const drag = useRef<{ id: number; startY: number; from: number; active: boolean; samples: { y: number; t: number }[] } | null>(null);
  const measure = () => {
    const el = sheet.current;
    if (el) h.current = el.offsetHeight - EXTRA[kindRef.current];
  };

  useEffect(() => () => y.stop(), []);
  // A button applies no force, so the sheet opens without a swing; only Playful keeps a small one.
  // Timing from the platform sheet: 500 ms on a curve that leaves fast and settles long
  // (0.32, 0.72, 0, 1), scaled by the mood (Calm 600, Quick 375). Most of the trip is done in the
  // first third, so it feels immediate, never like waiting. A button applies no force, so there is
  // no swing; Playful alone lands with a small one.
  const openSpring = (): Transition =>
    p.name === "playful" ? { type: "spring", visualDuration: p.ms(460) / 1000, bounce: 0.15 } : { duration: p.ms(500) / 1000, ease: SHEET_EASE };
  // A new kind mounts closed, measured, then opens. Same kind: continue from wherever it is.
  const pendingOpen = useRef(false);
  useLayoutEffect(() => {
    measure();
    // jump, not set: a set would read the teleport as speed and the open would overshoot
    if (!pendingOpen.current) {
      y.jump(closedAt());
      return;
    }
    pendingOpen.current = false;
    y.jump(closedAt());
    animate(y, 0, openSpring());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  const show = () => {
    setOpen(true);
    setOpens((n) => n + 1);
    if (choice !== kind) {
      pendingOpen.current = true;
      setKind(choice);
      return;
    }
    measure();
    animate(y, 0, openSpring());
  };
  // Closing is the user's decision, so it is quicker than opening and never bounces.
  const hide = (velocity = 0) => {
    setOpen(false);
    // a flick hands its speed to a spring; a button close uses the same curve, a bit shorter
    animate(y, closedAt(), velocity ? { type: "spring", bounce: 0, visualDuration: p.ms(380) / 1000, velocity } : { duration: p.ms(420) / 1000, ease: SHEET_EASE });
  };
  // Escape closes it at any point, mid-open included, and focus goes back to the button that opened it.
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      hide();
      opener.current?.querySelector<HTMLButtonElement>("button")?.focus();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open, kind]);

  // Past the top the sheet resists more the further it is pulled, and never passes BAND.
  const band = (raw: number) => -BAND * (1 - 1 / (1 + (-raw * elastic) / BAND));
  const unband = (v: number) => (v >= 0 ? v : -(BAND / elastic) * (-v / (BAND + v)));

  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (drag.current) return; // one finger owns the drag; a second touch would make the sheet jump to it
    y.stop(); // grabbing mid-flight takes over from wherever the sheet is
    drag.current = { id: e.pointerId, startY: e.clientY, from: unband(y.get()), active: false, samples: [{ y: e.clientY, t: e.timeStamp }] };
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    if (!d.active) {
      // A few pixels first, so a tap on a row stays a tap.
      if (Math.abs(e.clientY - d.startY) < 4) return;
      d.active = true;
      d.startY = e.clientY;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const raw = d.from + (e.clientY - d.startY) / PHONE_SCALE; // screen pixels to in-phone points
    y.set(raw < 0 ? band(raw) : Math.min(raw, closedAt()));
    d.samples = [...d.samples.slice(-4), { y: e.clientY, t: e.timeStamp }];
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return; // only the finger that started the drag can end it
    drag.current = null;
    if (!d.active) {
      // A tap that interrupted a motion: carry on to where it was going.
      if (open) animate(y, 0, openSpring());
      else hide();
      return;
    }
    const a = d.samples[0];
    const b = d.samples[d.samples.length - 1];
    const v = b.t > a.t ? ((b.y - a.y) / (b.t - a.t)) * 1000 / PHONE_SCALE : 0; // points/s, down is positive
    // Commit on distance OR speed: a short fast flick closes as surely as a long slow drag.
    if (v > 500 || (y.get() > h.current * 0.3 && v > -500)) hide(v);
    else {
      setOpen(true);
      animate(y, 0, { type: "spring", visualDuration: p.ms(400) / 1000, bounce: p.name === "playful" ? 0.2 : 0, velocity: v });
    }
  };

  const rows = (
    <div className="tmb__sheet-rows">
      {(kind === "layered" ? LAYERED_ROWS.map((n) => ({ Icon: null, label: n })) : SHEET_ROWS).map(({ Icon, label }) => (
        // the sheet is one object: its rows ride with it, they never move on their own
        <button key={label} className="tmb__sheet-row" tabIndex={open ? 0 : -1} onClick={() => hide()}>
          <span className="tmb__sheet-icon">
            {Icon ? <Filled Icon={Icon} size={18} /> : <span className="tmb__avatar">{label.split(" ").map((w) => w[0]).join("")}</span>}
          </span>
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <Phone className={`tmb__bs tmb__bs--${kind}`}>
      <motion.div className="tmb__bs-screen" style={{ scale: behindScale, y: behindY, borderRadius: behindRadius }}>
        <div className="tmb__bs-intro">
          <h3 className="tmb__bs-title">Bottom sheets</h3>
          <p className="tmb__bs-text">A sheet can come up over a screen in three ways. Pick one and open it to see how it moves.</p>
        </div>
        <div className="tmb__bs-bottom">
        <div className="tmb__radios" role="radiogroup" aria-label="Sheet style">
          {KINDS.map((k) => (
            <Radio key={k.id} on={choice === k.id} label={k.label} hint={k.hint} onPick={() => setChoice(k.id)} />
          ))}
        </div>
        <div className="tmb__bs-cta" ref={opener}>
          <PressButton variant="primary" onClick={show} className="tmb__pill tmb__pill--big">Open sheet</PressButton>
        </div>
        </div>
        <motion.div className="tmb__backdrop" style={{ opacity: backdrop, pointerEvents: open ? "auto" : "none" }} onClick={() => hide()} aria-hidden="true" />
      </motion.div>
      <motion.div
        ref={sheet}
        className={`tmb__sheet tmb__sheet--${kind}`}
        role="dialog"
        aria-label={kind === "layered" ? "New transfer" : "Transfer options"}
        aria-hidden={!open}
        inert={!open}
        style={{ y, paddingBottom: EXTRA[kind] ? `calc(${EXTRA[kind]}px + var(--ph-bottom))` : undefined, bottom: -EXTRA[kind] || undefined }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div className="tmb__grabber" aria-hidden="true" />
        <div className="tmb__sheet-title">{kind === "layered" ? "New transfer" : kind === "floating" ? "Move money" : "Transfer options"}</div>
        {kind === "layered" && <div className="tmb__sheet-search">Search people</div>}
        {rows}
        {kind !== "floating" && (
          <PressButton variant="secondary" className="tmb__pill tmb__sheet-close" onClick={() => hide()}>
            {kind === "layered" ? "Done" : "Cancel"}
          </PressButton>
        )}
      </motion.div>
    </Phone>
  );
}

// A radio: the dot inside grows from the center when picked (from a small dot, never from 0), the ring darkens.
function Radio({ on, label, hint, onPick }: { on: boolean; label: string; hint: string; onPick: () => void }) {
  const p = usePersonality();
  return (
    <button type="button" role="radio" aria-checked={on} className={`tmb__radio${on ? " is-on" : ""}`} onClick={onPick}>
      <span className="tmb__radio-ring">
        <motion.span
          className="tmb__radio-dot"
          initial={false}
          animate={{ scale: on ? 1 : 0.4, opacity: on ? 1 : 0 }}
          transition={{ scale: p.spring("small"), opacity: p.tween(120) }}
        />
      </span>
      <span className="tmb__radio-text">
        <span className="tmb__radio-label">{label}</span>
        <span className="tmb__radio-hint">{hint}</span>
      </span>
    </button>
  );
}

// ---------- 3. toast with undo

type Task = { id: number; title: string; due: string; tone: "today" | "soon" | "later" };
const TASKS: Task[] = [
  { id: 1, title: "Pay the electricity bill", due: "Today 6:00 PM", tone: "today" },
  { id: 2, title: "Book a dentist appointment", due: "Tomorrow", tone: "soon" },
  { id: 3, title: "Send the rent receipt", due: "Friday", tone: "later" },
  { id: 4, title: "Renew the car insurance", due: "Friday", tone: "later" },
  { id: 5, title: "Water the plants", due: "Saturday", tone: "later" },
];
const UNDO_LIFE = 5000;
const CHECK_BEAT = 260; // the tick is seen before the row leaves

// Resolving is instant and safe because it can be undone: the box ticks, the row folds away (its
// neighbours close the gap on the same spring), and one toast offers the way back. Several
// resolves update that one toast in place rather than stacking, so Undo always means "undo all of
// this". The countdown is time passing, so it is linear; a new resolve refills it smoothly. The
// add button makes room for the toast instead of sitting under it.
export function ToastWithUndoDemo() {
  const p = usePersonality();
  const [checked, setChecked] = useState<number[]>([]); // ticked, about to leave
  const [pending, setPending] = useState<number[]>([]); // gone from the list, undoable
  const [gone, setGone] = useState<number[]>([]);
  const pendingRef = useRef<number[]>([]);
  const beats = useRef(new Map<number, number>());
  const left = useMotionValue(1);
  const run = useRef<{ id: number; controls: Controls | null }>({ id: 0, controls: null });
  const hovering = useRef(false);
  const lastCount = useRef(1);

  const stopRun = () => {
    run.current.id++;
    run.current.controls?.stop();
    run.current.controls = null;
  };
  useEffect(() => () => {
    stopRun();
    beats.current.forEach((t) => clearTimeout(t));
  }, []);

  const settle = (commit: boolean) => {
    stopRun();
    const ids = pendingRef.current;
    pendingRef.current = [];
    hovering.current = false; // the toast is leaving; a missed mouseleave must not pause the next one
    setPending([]);
    setChecked((c) => c.filter((x) => !ids.includes(x)));
    if (commit) setGone((g) => [...g, ...ids]);
  };
  const startCountdown = () => {
    stopRun();
    const id = run.current.id;
    const refill = p.ms(240) / 1000;
    const life = UNDO_LIFE / p.speed / 1000;
    const controls = animate(left, [null, 1, 0], {
      duration: refill + life,
      times: [0, refill / (refill + life), 1],
      ease: [p.easeOut, "linear"],
      onComplete: () => {
        if (run.current.id === id) settle(true);
      },
    });
    run.current.controls = controls;
    if (hovering.current) controls.pause();
  };
  const resolve = (id: number) => {
    // a second click during the beat unticks it: nothing has left yet
    if (beats.current.has(id)) {
      clearTimeout(beats.current.get(id));
      beats.current.delete(id);
      setChecked((c) => c.filter((x) => x !== id));
      return;
    }
    if (pendingRef.current.includes(id)) return;
    setChecked((c) => [...c, id]);
    beats.current.set(
      id,
      window.setTimeout(() => {
        beats.current.delete(id);
        if (pendingRef.current.length === 0) left.set(1); // a fresh toast arrives full
        pendingRef.current = [...pendingRef.current, id];
        lastCount.current = pendingRef.current.length;
        setPending(pendingRef.current);
        startCountdown();
      }, CHECK_BEAT / p.speed),
    );
  };
  const reset = () => {
    settle(false);
    beats.current.forEach((t) => clearTimeout(t));
    beats.current.clear();
    setChecked([]);
    setGone([]);
  };

  const visible = TASKS.filter((t) => !pending.includes(t.id) && !gone.includes(t.id));
  const count = pending.length || lastCount.current; // keeps its text while it leaves
  const fold = p.follow("medium");
  const toastUp = pending.length > 0;

  return (
    <Phone className="tmb__tasks">
      <div className="tmb__tasks-bar">
        <AnimatePresence initial={false}>
          {gone.length > 0 && (
            <motion.span key="reset" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: p.tween(120) }} transition={p.tween(200)}>
              <PressButton variant="secondary" className="tmb__pill tmb__pill--sm" onClick={reset}>Reset</PressButton>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <h3 className="tmb__h1">Tasks</h3>
      <ul className="tmb__task-list">
        <AnimatePresence initial={false}>
          {visible.map((t) => (
            <ListRow key={t.id} spring={fold} className="tmb__task">
              <TaskRow task={t} checked={checked.includes(t.id)} onToggle={() => resolve(t.id)} />
            </ListRow>
          ))}
        </AnimatePresence>
      </ul>
      <AnimatePresence initial={false}>
        {visible.length === 0 && pending.length === 0 && (
          <motion.div key="empty" className="tmb__tasks-empty" initial={{ opacity: 0, y: p.textTravel }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: p.tween(100) }} transition={p.tween(240)}>
            All done for now
          </motion.div>
        )}
      </AnimatePresence>
      {/* the add button moves up to make room for the toast: it follows, so it moves flat */}
      <motion.div className="tmb__fab-wrap" initial={false} animate={{ y: toastUp ? -68 : 0 }} transition={p.follow("medium")}>
        <PressButton variant="primary" className="tmb__fab" ariaLabel="Add a task">
          <Plus {...icon} strokeWidth={2.4} />
        </PressButton>
      </motion.div>
      {/* A system message: white, a soft shadow and a hairline ring. No bounce, no blur. It rises
          from the bottom edge it is anchored to. */}
      <AnimatePresence>
        {toastUp && (
          <motion.div
            key="toast"
            className="tmb__toast"
            role="status"
            style={{ originY: 1 }}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98, transition: p.tween(160) }}
            transition={{ y: p.spring("medium", 0), scale: p.spring("medium", 0), opacity: p.tween(200) }}
            onMouseEnter={() => {
              hovering.current = true;
              run.current.controls?.pause(); // reading it is not running out of time
            }}
            onMouseLeave={() => {
              hovering.current = false;
              run.current.controls?.play();
            }}
          >
            <span className="tmb__toast-check"><Check {...icon} className="fd__icon fd__icon--sm" strokeWidth={2.6} /></span>
            <span className="tmb__toast-text">
              <SwapWord word={count === 1 ? "Task" : `${count} tasks`} blur={false} /> completed
            </span>
            <PressButton variant="secondary" className="tmb__pill tmb__pill--sm tmb__toast-undo" onClick={() => settle(false)}>Undo</PressButton>
            <motion.span className="tmb__toast-bar" style={{ scaleX: left }} aria-hidden="true" />
          </motion.div>
        )}
      </AnimatePresence>
    </Phone>
  );
}

// The whole row is the target, full width: a check that only works on a 24 px circle is a miss
// waiting to happen. Pressing anywhere on the row presses the circle.
function TaskRow({ task, checked, onToggle }: { task: Task; checked: boolean; onToggle: () => void }) {
  const p = usePersonality();
  return (
    <motion.button
      type="button"
      className="tmb__task-in"
      role="checkbox"
      aria-checked={checked}
      aria-label={`Complete ${task.title}`}
      onClick={onToggle}
      whileTap="pressed"
    >
      <motion.span className="tmb__rcheck-press" variants={{ pressed: { scale: p.pressScale - 0.03, transition: { duration: 0.1 / p.speed } } }} transition={p.spring("small")}>
        <RoundCheck checked={checked} />
      </motion.span>
      <span className="tmb__task-text">
        <span className={`tmb__task-title${checked ? " is-done" : ""}`}>{task.title}</span>
        <span className={`tmb__task-due tmb__task-due--${task.tone}`}>
          <CalendarDays className="tmb__task-due-icon" aria-hidden="true" strokeWidth={2} />
          {task.due}
        </span>
      </span>
    </motion.button>
  );
}

// The round check: the ring fills and the tick draws once; Playful gives it a short pop (it is
// the cause), from its live scale.
function RoundCheck({ checked }: { checked: boolean }) {
  const p = usePersonality();
  return (
    <motion.span
      className={`tmb__rcheck${checked ? " is-on" : ""}`}
      aria-hidden="true"
      animate={p.name === "playful" && checked ? { scale: [null, 1.18, 1] } : { scale: 1 }}
      transition={p.name === "playful" && checked ? { duration: p.ms(300) / 1000, ease: p.easeOut, times: [0, 0.35, 1] } : p.spring("small")}
    >
      <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <motion.path
          d="M5 12.75l4.5 4.5L19 6.75"
          initial={false}
          animate={checked ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
          transition={checked ? { pathLength: p.tween(220), opacity: { duration: 0.06 / p.speed } } : { opacity: p.tween(100), pathLength: { duration: 0, delay: p.ms(110) / 1000 } }}
        />
      </svg>
    </motion.span>
  );
}

// ---------- 4. optimistic list

type Status = "pending" | "done" | "error";
type Expense = { id: number; label: string; amount: string; Icon: LucideIcon; status: Status; fail: boolean };
const PRESETS: { label: string; amount: string; Icon: LucideIcon }[] = [
  { label: "Lunch", amount: "$14.00", Icon: Coffee },
  { label: "Taxi", amount: "$23.00", Icon: Send },
  { label: "Groceries", amount: "$62.40", Icon: ShoppingBag },
  { label: "Coffee", amount: "$4.50", Icon: Coffee },
  { label: "Cinema", amount: "$18.00", Icon: Star },
  // enough presets that a burst of adds (with leaving rows still on screen) never repeats a name
  { label: "Bakery", amount: "$6.20", Icon: ShoppingBag },
  { label: "Train pass", amount: "$32.00", Icon: Send },
  { label: "Books", amount: "$27.90", Icon: Star },
  { label: "Pharmacy", amount: "$11.40", Icon: ShoppingBag },
  { label: "Parking", amount: "$9.00", Icon: Send },
  { label: "Flowers", amount: "$21.00", Icon: Star },
  { label: "Haircut", amount: "$35.00", Icon: Coffee },
];
const SAVE_MS = 900; // the pretend network: a duration of the world, scaled only by the speed
const MAX_ROWS = 5;

// Optimistic: the item is there the moment the user adds it, because waiting for the server
// makes the app feel slow. Pending is a quieter look (lower opacity, a spinner), never a blocker.
// Confirmation is a small swap, not a celebration. Failure has to be noticed: a short shake,
// red text, an icon and the words, plus a way out (Retry, or remove it). Rows come and go through
// a mask while the others make room on the same spring.
export function OptimisticListDemo() {
  const p = usePersonality();
  const [items, setItems] = useState<Expense[]>([
    { id: 2, label: "Rent", amount: "$1,200.00", Icon: Wallet, status: "done", fail: false },
    { id: 1, label: "Gym", amount: "$35.00", Icon: Zap, status: "done", fail: false },
    { id: 0, label: "Phone plan", amount: "$22.00", Icon: Bell, status: "done", fail: false },
  ]);
  const [failMode, setFailMode] = useState(false);
  const nextId = useRef(3);
  const preset = useRef(0);
  const timers = useRef(new Map<number, number>());

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => clearTimeout(id));
  }, []);

  // Each item owns its timer, so rapid adds settle one by one, in order, whatever happens around them.
  const save = (id: number, fail: boolean) => {
    clearTimeout(timers.current.get(id));
    timers.current.set(
      id,
      window.setTimeout(() => {
        timers.current.delete(id);
        setItems((xs) => xs.map((x) => (x.id === id ? { ...x, status: fail ? "error" : "done" } : x)));
      }, SAVE_MS / p.speed),
    );
  };
  const add = () => {
    const start = preset.current++;
    const id = nextId.current++;
    const fail = failMode;
    setItems((xs) => {
      // the next preset that is not on the list already, so spam never shows the same expense twice
      const taken = new Set(xs.map((x) => x.label));
      let k = 0;
      while (k < PRESETS.length - 1 && taken.has(PRESETS[(start + k) % PRESETS.length].label)) k++;
      const pre = PRESETS[(start + k) % PRESETS.length];
      const next = [{ id, ...pre, status: "pending" as Status, fail }, ...xs];
      // Over the limit, the oldest confirmed item makes way; never one still in flight.
      while (next.length > MAX_ROWS) {
        let i = next.length - 1;
        while (i > 0 && next[i].status !== "done") i--;
        next.splice(i > 0 ? i : next.length - 1, 1);
      }
      return next;
    });
    save(id, fail);
  };
  const retry = (id: number) => {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, status: "pending", fail: false } : x)));
    save(id, false);
  };
  const remove = (id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((xs) => xs.filter((x) => x.id !== id));
  };
  const fold = p.follow("medium");

  return (
    <Phone className="tmb__opt">
      <h3 className="tmb__h1">Expenses</h3>
      <div className="tmb__opt-sub">This month</div>
      <ul className="tmb__opt-list">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <ListRow key={item.id} spring={fold} pop mask={false} className="tmb__exp-li">
              <ExpenseRow item={item} onRetry={() => retry(item.id)} onRemove={() => remove(item.id)} />
            </ListRow>
          ))}
        </AnimatePresence>
      </ul>
      <div className="tmb__opt-bar">
        <PressButton variant="primary" className="tmb__pill tmb__pill--big tmb__opt-add" onClick={add}>
          <Plus {...icon} strokeWidth={2.4} /> Add expense
        </PressButton>
        <PressButton
          variant="icon"
          className={`tmb__round tmb__round--big tmb__mode${failMode ? " is-fail" : ""}`}
          ariaLabel={failMode ? "Next saves fail. Switch to succeed" : "Next saves succeed. Switch to fail"}
          onClick={() => setFailMode((x) => !x)}
        >
          <SwapIcon state={failMode ? "fail" : "ok"}>{failMode ? <WifiOff {...icon} /> : <Wifi {...icon} />}</SwapIcon>
        </PressButton>
      </div>
    </Phone>
  );
}

function ExpenseRow({ item, onRetry, onRemove }: { item: Expense; onRetry: () => void; onRemove: () => void }) {
  const p = usePersonality();
  const body = useRef<HTMLDivElement>(null);
  const prev = useRef(item.status);
  const amp = p.name === "calm" || p.name === "quick" ? 3 : p.name === "playful" ? 8 : 5;
  useEffect(() => {
    // The shake starts from the live position (null), so it never snaps the row first.
    if (item.status === "error" && prev.current !== "error" && body.current) {
      animate(body.current, { x: [null, -amp, amp, -amp * 0.6, amp * 0.6, 0] }, { duration: p.ms(320) / 1000, ease: EASE_IN_OUT });
    }
    prev.current = item.status;
  }, [item.status]);
  const error = item.status === "error";
  const pendingNow = item.status === "pending";
  return (
    <div className={`tmb__exp${error ? " is-error" : ""}`}>
      <motion.div className="tmb__exp-dim" initial={false} animate={{ opacity: pendingNow ? 0.5 : 1 }} transition={p.tween(220, EASE_HOVER)}>
        <div className="tmb__exp-body" ref={body}>
          <span className="tmb__exp-icon"><Filled Icon={item.Icon} size={22} cut="#f2f2f2" /></span>
          <span className="tmb__exp-text">
            <span className="tmb__exp-label">{item.label}</span>
            <span className="tmb__exp-sub">
              <span className="tmb__exp-status">
                <SwapIcon state={item.status}>
                  {pendingNow ? (
                    <LoaderCircle {...icon} className="fd__icon tmb__spin" style={{ animationDuration: `${0.8 / p.speed}s` }} />
                  ) : error ? (
                    <CircleAlert {...icon} className="fd__icon" />
                  ) : (
                    <Check {...icon} className="fd__icon" />
                  )}
                </SwapIcon>
              </span>
              <SwapWord word={pendingNow ? "Saving…" : error ? "Couldn't save" : "Saved"} />
            </span>
          </span>
          <span className="tmb__exp-amount">{item.amount}</span>
        </div>
      </motion.div>
      <AnimatePresence initial={false}>
        {error ? (
          <motion.div
            key="actions"
            className="tmb__exp-actions"
            initial={{ opacity: 0, x: p.travelFor(72) /* its own width: two 36 px buttons */ }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: p.tween(120) }}
            transition={{ x: p.spring("small", 0), opacity: p.tween(180) }}
          >
            <PressButton variant="secondary" className="tmb__pill tmb__pill--sm" onClick={onRetry}>Retry</PressButton>
            <PressButton variant="icon" className="tmb__round tmb__round--sm" ariaLabel={`Remove ${item.label}`} onClick={onRemove}>
              <X {...icon} className="fd__icon fd__icon--sm" />
            </PressButton>
          </motion.div>
        ) : (
          // on hover (or always, on touch) a delete button slides in over the amount
          <motion.div key="del" className="tmb__exp-del" initial={false} exit={{ opacity: 0, transition: p.tween(100) }}>
            <PressButton variant="icon" className="tmb__round tmb__round--sm tmb__trash" ariaLabel={`Delete ${item.label}`} onClick={onRemove}>
              <Trash2 {...icon} className="fd__icon fd__icon--sm" />
            </PressButton>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
