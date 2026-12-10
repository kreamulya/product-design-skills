// Moments A: AI thinking, skeleton to content, money sent, number ticker. Each is a whole phone
// screen (the shared Phone frame), light and minimal, with fully rounded buttons.
// Built only from the Foundations kit: every duration, curve, travel and blur comes from
// usePersonality(), so the same scene reads Calm, Balanced, Playful or Quick, and the speed
// switch slows all of it (timers included).

import "./moments-a.css";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useTransform } from "motion/react";
import {
  AlignLeft,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowUpRight,
  Ban,
  Bell,
  Briefcase,
  Check,
  ChevronLeft,
  Coffee,
  Copy,
  Delete,
  Dumbbell,
  Ellipsis,
  Film,
  Fuel,
  Landmark,
  ListFilter,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Snail,
  Sparkles,
  Square,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  TrainFront,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import { AmountChars, Digit, EASE_IN_OUT, NO_BLUR, PillTabs, useEntranceTravel, useRollDelays, PressButton, Spinner, SwapIcon, SwapWord, icon, usePersonality, type Bezier } from "../Foundations";
import { Phone } from "./phone";
import { ListRow } from "./list-row";

type Controls = ReturnType<typeof animate>;
type P = ReturnType<typeof usePersonality>;

// One place for a scene's timers: every new action clears the old sequence, and unmount clears
// everything, so a stale step can never land in a newer state.
function useTimers() {
  const ids = useRef<number[]>([]);
  const clear = () => {
    ids.current.forEach((id) => clearTimeout(id));
    ids.current = [];
  };
  const after = (ms: number, fn: () => void) => {
    ids.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => clear, []);
  return { after, clear };
}

// Blocks of text appear with the reveal token (Calm travels furthest on its long soft curve,
// Quick barely moves). Small UI text uses a share of the travel so it never drifts far.
function reveal(p: P, at: number, travelShare = 1, blur = true) {
  const ease = p.reveal.ease as Bezier;
  return {
    initial: { opacity: 0, y: Math.round(p.reveal.travel * travelShare), filter: blur ? p.textBlur : NO_BLUR },
    animate: { opacity: 1, y: 0, filter: NO_BLUR },
    transition: {
      y: { ...p.tween(p.reveal.duration, ease), delay: at },
      opacity: { ...p.tween(p.reveal.duration * 0.85, ease), delay: at },
      filter: { ...p.tween(p.reveal.duration * 1.15, ease), delay: at },
    },
  };
}

const money = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// A round icon button for screen chrome (close, back, filter, menu).
function RoundIcon({ label, onClick, children, className = "" }: { label: string; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <PressButton variant="icon" ariaLabel={label} onClick={onClick} className={`tma__round ${className}`}>
      {children}
    </PressButton>
  );
}

// ======================================================================================
// 1. AI thinking
// ======================================================================================

const QUESTION = "Which plan is cheaper for 15 people?";
const STEPS = ["Reading 2 pricing pages", "Comparing seat prices"];
const ANSWER = "Team is cheaper. At $8 a seat, 15 people cost $120 a month. Pro is a flat $180, so Team saves you $60.";

type AiPhase = "idle" | "thinking" | "streaming" | "done" | "stopped";

// The wait is made of named steps, so it reads as work, not as a stall. Each beat of the
// sequence is a number; everything on screen is derived from (phase, beat, chars), so a Stop or
// a new Ask at any moment just freezes or resets three values and nothing can half-apply.
export function AiThinkingDemo() {
  const p = usePersonality();
  const [phase, setPhase] = useState<AiPhase>("idle");
  const [run, setRun] = useState(0);
  const [beat, setBeat] = useState(0);
  const [chars, setChars] = useState(0);
  const timers = useTimers();
  const stream = useRef<Controls | null>(null);
  const seq = useRef(0); // every Ask or Stop starts a new sequence; late callbacks check it
  useEffect(() => () => stream.current?.stop(), []);

  const busy = phase === "thinking" || phase === "streaming";

  const ask = () => {
    timers.clear();
    stream.current?.stop();
    const token = ++seq.current;
    setRun((r) => r + 1);
    setPhase("thinking");
    setBeat(0);
    setChars(0);
    const live = (fn: () => void) => () => seq.current === token && fn();
    // Beats: indicator, step 1, step 1 done + step 2, step 2 done, then the answer streams.
    timers.after(p.ms(280), live(() => setBeat(1)));
    timers.after(p.ms(620), live(() => setBeat(2)));
    timers.after(p.ms(1450), live(() => setBeat(3)));
    timers.after(p.ms(2250), live(() => setBeat(4)));
    timers.after(p.ms(2600), live(() => {
      setPhase("streaming");
      // Linear pace: letters are information arriving, the curve lives on each letter instead.
      stream.current = animate(0, ANSWER.length, {
        duration: (ANSWER.length * p.ms(24)) / 1000,
        ease: "linear",
        onUpdate: (v) => seq.current === token && setChars(Math.floor(v)),
        onComplete: live(() => {
          setChars(ANSWER.length);
          setPhase("done");
        }),
      });
    }));
  };

  // Stop keeps what has arrived: the stream freezes where it is, the indicator leaves quickly.
  const stop = () => {
    seq.current++;
    timers.clear();
    stream.current?.stop();
    setPhase("stopped");
  };

  // The draft in the composer is the question waiting to be sent; once sent, the field is empty
  // (placeholder) until the answer is done, then the question is offered again.
  const draft = busy ? "" : QUESTION;
  return (
    <Phone className="tma__ai">
      <div className="tma__topbar">
        <RoundIcon label="Menu"><AlignLeft {...icon} /></RoundIcon>
        <RoundIcon label="New chat"><SquarePen {...icon} /></RoundIcon>
      </div>
      <div className="tma__chat">
        {/* the old conversation and the new one share one cell: the old fades up while the new lands */}
        <AnimatePresence initial={false}>
          {run === 0 ? (
            <motion.p key="empty" className="tma__empty" exit={{ opacity: 0, transition: p.tween(120) }}>
              What can I help with?
            </motion.p>
          ) : (
            <Conversation key={run} phase={phase} beat={beat} chars={chars} />
          )}
        </AnimatePresence>
      </div>
      <div className="tma__composer-wrap">
        <div className="tma__composer">
          <PressButton variant="ghost" ariaLabel="Attach" className="tma__plus"><Plus {...icon} /></PressButton>
          <span className="tma__draft">
            <AnimatePresence initial={false}>
              <motion.span
                key={draft ? "draft" : "placeholder"}
                className={`tma__draft-text${draft ? "" : " is-placeholder"}`}
                initial={{ opacity: 0, y: p.textTravel, filter: p.textBlur }}
                animate={{ opacity: 1, y: 0, filter: NO_BLUR }}
                exit={{ opacity: 0, y: -p.textTravel, filter: p.textBlur, transition: p.tween(120) }}
                transition={{ y: p.textSpring("small"), opacity: p.tween(180), filter: p.tween(220) }}
              >
                {draft || "Ask anything"}
              </motion.span>
            </AnimatePresence>
          </span>
          <PressButton variant="primary" onClick={busy ? stop : ask} className="tma__send-round" ariaLabel={busy ? "Stop" : "Send"}>
            <SwapIcon state={busy ? "stop" : "send"}>
              {busy ? (
                <Square {...icon} className="fd__icon fd__icon--sm" fill="currentColor" />
              ) : (
                <Send {...icon} className="fd__icon tma__plane" fill="currentColor" />
              )}
            </SwapIcon>
          </PressButton>
        </div>
      </div>
    </Phone>
  );
}

function Conversation({ phase, beat, chars }: { phase: AiPhase; beat: number; chars: number }) {
  const p = usePersonality();
  // the question rises by a share of its own height and comes in half that from the side it was sent from
  const [bubbleRef, bubbleY] = useEntranceTravel(p);
  const bubbleX = useTransform(bubbleY, (v) => v * 0.5);
  useEffect(() => {
    const a = animate(bubbleY, 0, p.spring("medium"));
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const thinking = phase === "thinking";
  const stepCount = beat >= 3 ? 2 : beat >= 2 ? 1 : 0;
  const stepsDone = beat >= 4 ? 2 : beat >= 3 ? 1 : 0;
  const status = thinking ? "Thinking" : phase === "stopped" ? "Stopped" : "Done";
  return (
    // Leaves faster and simpler than it came: one short fade with a tiny lift.
    <motion.div className="tma__convo" exit={{ opacity: 0, y: -p.textTravel, transition: p.tween(150) }}>
      {/* The question grows from its own corner (the edge it was sent from, the composer below
          right): a small scale and a short trip, never from nothing. */}
      <motion.div
        ref={bubbleRef}
        className="tma__bubble"
        style={{ originX: 1, originY: 1, x: bubbleX, y: bubbleY }}
        initial={{ opacity: 0, scale: p.enterScale - 0.06 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ default: p.spring("medium"), opacity: p.tween(180) }}
      >
        {QUESTION}
      </motion.div>

      {(beat >= 1 || phase === "stopped") && (
        <motion.div className="tma__assistant" {...reveal(p, 0, 0.4)}>
          <div className="tma__status">
            <StatusMark state={thinking ? "dots" : phase === "stopped" ? "stopped" : "done"} />
            <SwapWord word={status} />
          </div>
          {stepCount > 0 && (
            <ul className="tma__steps">
              {STEPS.slice(0, stepCount).map((s, i) => {
                const state = i < stepsDone ? "done" : phase === "stopped" ? "stopped" : "running";
                return (
                  <motion.li key={s} className="tma__step" {...reveal(p, 0, 0.5)}>
                    <span className="tma__step-icon">
                      <SwapIcon state={state}>
                        {state === "done" ? (
                          <Check {...icon} className="fd__icon fd__icon--sm" />
                        ) : state === "stopped" ? (
                          <Minus {...icon} className="fd__icon fd__icon--sm" />
                        ) : (
                          <Spinner small />
                        )}
                      </SwapIcon>
                    </span>
                    <span className="tma__step-label">
                      {s}
                      <AnimatePresence>{state === "running" && <Shimmer key="shimmer" />}</AnimatePresence>
                    </span>
                  </motion.li>
                );
              })}
            </ul>
          )}
          {chars > 0 && (
            <p className="tma__answer" aria-live="polite">
              <StreamText text={ANSWER} count={chars} />
            </p>
          )}
          {/* The answer's actions arrive once it is complete, as one quiet line. */}
          {phase === "done" && (
            <motion.div className="tma__actions" {...reveal(p, p.delay(80), 0.4, false)}>
              {[Copy, ThumbsUp, ThumbsDown].map((I, k) => (
                <PressButton key={k} variant="ghost" ariaLabel={["Copy", "Good answer", "Bad answer"][k]} className="tma__action">
                  <I {...icon} className="fd__icon fd__icon--sm" />
                </PressButton>
              ))}
            </motion.div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}

// The living indicator: three dots breathing in opacity and scale with a phase offset, so the
// eye reads a calm wave rather than a blink. Ambient (no user state), so a loop is fine.
// Playful adds a small hop to each dot; Calm breathes slowest. It leaves fast when work stops,
// and a still mark takes its cell, so the label never moves.
function StatusMark({ state }: { state: "dots" | "stopped" | "done" }) {
  const p = usePersonality();
  const period = p.ms(1050) / 1000;
  const hop = p.name === "playful" ? -p.textTravel * 0.4 : 0; // text: in proportion to the type, not the box
  return (
    <span className="tma__mark">
      {/* No initial={false} here: it would block the mount animation of every descendant, and
          the dots' breathing loop would freeze on its last keyframe. */}
      <AnimatePresence>
        {state === "dots" ? (
          <motion.span
            key="dots"
            className="tma__dots"
            initial={{ opacity: 0, scale: p.enterScale }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: p.tween(90) }}
            transition={p.tween(200)}
          >
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="tma__dot"
                animate={{ opacity: [0.25, 1, 0.25], scale: [0.75, 1, 0.75], y: [0, hop, 0] }}
                transition={{ duration: period, ease: EASE_IN_OUT, repeat: Infinity, delay: (i * period) / 5 }}
              />
            ))}
          </motion.span>
        ) : (
          <motion.span
            key={state}
            className="tma__mark-icon"
            initial={{ opacity: 0, scale: 0.4, filter: `blur(${p.blur}px)` }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, transition: p.tween(90) }}
            transition={{ scale: p.spring("small", p.name === "playful" ? undefined : 0), opacity: p.tween(150), filter: p.tween(150) }}
          >
            {state === "stopped" ? <Ban {...icon} className="fd__icon fd__icon--sm" /> : <Sparkles {...icon} className="fd__icon fd__icon--sm" />}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

// A soft light passing over the active step's label. It moves by transform (never by
// background-position), and it is the band that is clipped, never a glyph.
function Shimmer() {
  const p = usePersonality();
  return (
    <motion.span
      className="tma__shimmer"
      aria-hidden="true"
      initial={{ x: "-100%", opacity: 1 }}
      animate={{ x: "260%" }}
      exit={{ opacity: 0, transition: p.tween(120) }}
      transition={{ x: { duration: p.ms(1300) / 1000, ease: EASE_IN_OUT, repeat: Infinity, repeatDelay: p.ms(150) / 1000 } }}
    />
  );
}

// Letters are new information arriving one by one, so each one fades in with a tiny lift and
// a touch of blur, on a curve (bouncy letters jitter). A word is mounted whole the moment its
// first letter arrives, its later letters still invisible: the word takes its full width at
// once, so it lands on the right line and never jumps to the next one mid-word.
function StreamText({ text, count }: { text: string; count: number }) {
  const p = usePersonality();
  const words: { w: string; start: number }[] = [];
  let at = 0;
  for (const w of text.split(" ")) {
    words.push({ w, start: at });
    at += w.length + 1;
  }
  const lift = Math.max(1, p.textTravel * 0.6);
  const hidden = { opacity: 0, y: lift, filter: p.textBlur };
  const shown = { opacity: 1, y: 0, filter: NO_BLUR };
  const t = { opacity: p.tween(180), y: p.tween(280), filter: p.tween(280) };
  return (
    <>
      {words
        .filter((x) => count > x.start)
        .map(({ w, start }, wi) => (
          <Fragment key={start}>
            {wi > 0 && " "}
            <span className="tma__word">
              {w.split("").map((ch, j) => (
                <motion.span key={j} className="tma__ch" initial={hidden} animate={count > start + j ? shown : hidden} transition={t}>
                  {ch}
                </motion.span>
              ))}
            </span>
          </Fragment>
        ))}
    </>
  );
}

// ======================================================================================
// 2. Skeleton to content
// ======================================================================================

// Grouped by day: a row under "Today" happened today, so its second line is only the time. The
// label says the day once; nothing in a row repeats it or names the payment method.
type Row = { title: string; sub: string; amount: string; Icon: typeof Coffee };
const DAYS: { day: string; rows: Row[] }[] = [
  { day: "Today", rows: [
    { title: "Corner Coffee", sub: "09:12", amount: "−$6.40", Icon: Coffee },
    { title: "Salary", sub: "08:00", amount: "+$3,200.00", Icon: Briefcase },
  ] },
  { day: "Yesterday", rows: [
    { title: "Fresh Market", sub: "19:40", amount: "−$54.12", Icon: ShoppingBag },
    { title: "Metro pass", sub: "08:25", amount: "−$32.00", Icon: TrainFront },
  ] },
  { day: "Monday", rows: [
    { title: "Refund for shoes", sub: "16:05", amount: "+$79.00", Icon: ShoppingBag },
    { title: "City Cinema", sub: "21:10", amount: "−$24.00", Icon: Film },
    { title: "Gas station", sub: "07:48", amount: "−$41.30", Icon: Fuel },
  ] },
];
// one flat list, labels included, so the skeleton and the content lay out the same boxes
const ITEMS: ({ day: string } | Row)[] = DAYS.flatMap((d) => [{ day: d.day }, ...d.rows]);
const SKELETON_AFTER = 200; // a wait shorter than this needs no placeholder at all
const SKELETON_MIN = 400; // once shown, long enough to read as a state, not a flicker

type LoadState = "waiting" | "skeleton" | "content";

// A skeleton is a promise about layout, so it only appears when the wait is long enough to
// notice, and stays long enough not to flicker. Content lands in exactly the skeleton's boxes
// (same rows, one grid cell), so the eye sees the bars turn into text, nothing shifts. While a
// reload waits, the old list stays: a fast network never blinks the screen empty.
const NETS = ["slow", "fast"] as const;
const NET_LABELS = { slow: "Slow network", fast: "Fast network" };

export function SkeletonToContentDemo() {
  const p = usePersonality();
  const [state, setStateRaw] = useState<LoadState>("content");
  const stateRef = useRef<LoadState>("content");
  const [contentId, setContentId] = useState(0); // 0: the list that was there when the page opened
  const setState = (s: LoadState) => {
    stateRef.current = s;
    setStateRaw(s);
    if (s === "content") setContentId((n) => n + 1);
  };
  const shownAt = useRef(0);
  const timers = useTimers();

  // Network times are not motion, so they scale only with the speed switch.
  const load = (net: "slow" | "fast") => {
    timers.clear();
    const s = 1 / p.speed;
    // A skeleton already on screen stays: reloading must not blink it out and back in.
    if (stateRef.current !== "skeleton") {
      stateRef.current = "waiting";
      setStateRaw("waiting");
      timers.after(SKELETON_AFTER * s, () => {
        if (stateRef.current !== "waiting") return;
        shownAt.current = performance.now();
        setState("skeleton");
      });
    }
    timers.after((net === "slow" ? 1800 : 120) * s, () => {
      const left = shownAt.current + SKELETON_MIN * s - performance.now();
      if (stateRef.current === "skeleton" && left > 0) timers.after(left, () => setState("content"));
      else setState("content");
    });
  };

  const [net, setNet] = useState<"slow" | "fast">("slow");
  const showContent = state === "content" || state === "waiting";
  return (
    <div className="tma__demo">
      <Phone className="tma__tx">
        <div className="tma__header">
          <RoundIcon label="Back"><ChevronLeft {...icon} /></RoundIcon>
          <span className="tma__title">Transactions</span>
          <RoundIcon label="Filter"><ListFilter {...icon} /></RoundIcon>
        </div>
        <div className="tma__list">
          <AnimatePresence initial={false}>
            {state === "skeleton" && <SkeletonRows key="skeleton" />}
            {showContent && <ContentRows key={`content-${contentId}`} animateIn={contentId > 0} />}
          </AnimatePresence>
        </div>
      </Phone>
      {/* demo controls live outside the device, pinned under it: they never move the phone */}
      <div className="tma__controls">
        <PillTabs options={NETS} value={net} onChange={(n) => { setNet(n); load(n); }} labels={NET_LABELS} id="skeleton-net" className="pills--sm" />
      </div>
    </div>
  );
}

// The skeleton is time passing, so it moves on its own, and each mood waits in its own way:
// - Calm: no highlight; the rows breathe, one after another, slow and soft (a wave down the list).
// - Balanced: one soft highlight sweeps across the whole list, so the bars read as one surface.
// - Playful: the rows pulse one after another, quick and eased, a lively ripple.
// - Quick: a short, faster sweep.
// The highlight is a wide band whose both edges fade to nothing, drawn straight across (90 deg), so
// no part of it ever shows an edge. Loops start imperatively on mount, never as mount animations.
function SkeletonRows() {
  const p = usePersonality();
  const wave = p.name === "calm" ? { period: 1700, gap: 130, low: 0.45 } : p.name === "playful" ? { period: 1000, gap: 70, low: 0.4 } : null;
  const sweep = useRef<HTMLSpanElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const runs: { stop: () => void }[] = [];
    if (wave && rowsRef.current) {
      [...rowsRef.current.children].forEach((row, i) => {
        runs.push(animate(row, { opacity: [1, wave.low, 1] }, { duration: p.ms(wave.period) / 1000, ease: EASE_IN_OUT, repeat: Infinity, delay: p.delay(i * wave.gap) }));
      });
    } else if (sweep.current) {
      runs.push(animate(sweep.current, { x: ["-100%", "250%"] }, { duration: p.ms(p.name === "quick" ? 950 : 1400) / 1000, ease: EASE_IN_OUT, repeat: Infinity, repeatDelay: p.ms(200) / 1000 }));
    }
    return () => runs.forEach((r) => r.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.name, p.speed]);
  return (
    <motion.div
      className="tma__layer tma__skeleton"
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      // Out quicker than the content comes in: the bars step aside, the text takes over.
      exit={{ opacity: 0, transition: p.tween(140) }}
      transition={p.tween(220)}
    >
      <div ref={rowsRef} style={{ display: "contents" }}>
        {ITEMS.map((r) => "day" in r ? (
          // the days are not known yet either: a short bar where the label will be
          <div key={r.day} className="tma__group-label"><span className="tma__sk tma__sk--sub" style={{ width: Math.round(r.day.length * 7) }} /></div>
        ) : (
          <div key={r.title} className="tma__row">
            <span className="tma__sk tma__sk--avatar" />
            <span className="tma__row-text">
              <span className="tma__sk" style={{ width: Math.round(r.title.length * 7.6) }} />
              <span className="tma__sk tma__sk--sub" style={{ width: Math.round(r.sub.length * 7) }} />
            </span>
            <span className="tma__sk" style={{ width: Math.round(r.amount.length * 8) }} />
          </div>
        ))}
      </div>
      {!wave && <span ref={sweep} className="tma__sweep" />}
    </motion.div>
  );
}

// Rows reveal top to bottom: the eye reads the list in order. The gaps shrink and stop
// growing after the fifth row, so a long list never feels like a metronome. The list that is
// there when the page opens is simply there (the page reveal carries it).
function ContentRows({ animateIn }: { animateIn: boolean }) {
  const p = usePersonality();
  const ease = p.reveal.ease as Bezier;
  const travel = Math.round(p.reveal.travel * 0.5);
  const delayFor = (i: number) => p.delay(p.stagger * Math.log2(Math.min(i, 5) + 1) * 1.2);
  return (
    <motion.div className="tma__layer" exit={{ opacity: 0, transition: p.tween(140) }}>
      {ITEMS.map((r, i) => {
        const delay = delayFor(i);
        const motionProps = {
          initial: animateIn ? { opacity: 0, y: travel, filter: p.textBlur } : (false as const),
          animate: { opacity: 1, y: 0, filter: NO_BLUR },
          transition: {
            // Playful lands rows on its spring (a little swing); the others glide on the reveal curve.
            y: p.name === "playful" ? { ...p.spring("medium"), delay } : { ...p.tween(p.reveal.duration, ease), delay },
            opacity: { ...p.tween(p.reveal.duration * 0.7, ease), delay },
            filter: { ...p.tween(p.reveal.duration, ease), delay },
          },
        };
        // a day label is one more unit of the list: it arrives in order with the rows under it
        if ("day" in r) return <motion.div key={r.day} className="tma__group-label" {...motionProps}>{r.day}</motion.div>;
        const { title, sub, amount, Icon } = r;
        return (
          <motion.div key={title} className="tma__row" {...motionProps}>
            <span className="tma__avatar">
              <Icon {...icon} />
            </span>
            <span className="tma__row-text">
              <span className="tma__row-title">{title}</span>
              <span className="tma__row-sub">{sub}</span>
            </span>
            <span className={`tma__row-amount${amount.startsWith("+") ? " is-in" : ""}`}>{amount}</span>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

// ======================================================================================
// 3. Money sent
// ======================================================================================

type SendPhase = "form" | "sending" | "sent";
const BALANCE = 248000; // cents
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"] as const;

// A hero amount typed on a keypad. Each new character rises in with a little blur and scale,
// the rest slides over flat (the swing belongs to the typed digit), commas are keyed by their
// place from the right, and a long amount shrinks to fit. Sending is serious: the button keeps
// its size and only its label turns into a spinner; the success mark is the one place with
// character, the amount itself never bounces.
export function MoneySentDemo() {
  const p = usePersonality();
  const [phase, setPhaseRaw] = useState<SendPhase>("form");
  const phaseRef = useRef<SendPhase>("form");
  const setPhase = (s: SendPhase) => {
    phaseRef.current = s;
    setPhaseRaw(s);
  };
  const [digits, setDigits] = useState<{ id: number; ch: string }[]>([]);
  const nextId = useRef(0);
  const [sentAmount, setSentAmount] = useState("0");
  const timers = useTimers();

  const raw = digits.map((d) => d.ch).join("");
  const cents = Math.round(parseFloat(raw || "0") * 100);
  const over = cents > BALANCE;
  const canSend = cents > 0 && !over;

  const press = (k: (typeof KEYS)[number]) => {
    if (phaseRef.current !== "form") return; // the amount is locked while money is moving
    setDigits((prev) => {
      const r = prev.map((d) => d.ch).join("");
      const add = (ch: string) => ({ id: nextId.current++, ch });
      if (k === "back") return prev.slice(0, -1);
      if (k === ".") {
        if (r.includes(".")) return prev;
        return r ? [...prev, add(".")] : [add("0"), add(".")];
      }
      const dot = r.indexOf(".");
      if (dot !== -1 && r.length - dot > 2) return prev; // cents: two places
      if (dot === -1 && r.length >= 6) return prev;
      if (r === "0") return [add(k)]; // a lone zero is replaced, never "05"
      return [...prev, add(k)];
    });
  };

  const send = () => {
    if (phaseRef.current !== "form" || !canSend) return; // one send per press, however fast the clicks
    setPhase("sending");
    setSentAmount(money(cents));
    timers.clear();
    timers.after(900 / p.speed, () => {
      setPhase("sent");
      // clear the field under the success screen once it covers it, so nothing is seen leaving
      timers.after(p.ms(400), () => setDigits([]));
    }); // network time: speed only
  };
  const done = () => {
    timers.clear();
    setDigits([]);
    setPhase("form");
  };

  const display = raw ? Number(raw.split(".")[0] || "0").toLocaleString("en-US") + (raw.includes(".") ? "." + raw.split(".")[1] : "") : "";
  const fitRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  useLayoutEffect(() => {
    const el = fitRef.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    setFit(Math.min(1, box.clientWidth / el.offsetWidth));
  }, [display]);
  const slide = p.follow("small");

  return (
    <Phone className="tma__send">
      <div className="tma__header">
        <RoundIcon label="Close"><X {...icon} /></RoundIcon>
        <span className="tma__title-stack">
          <span className="tma__title">Send money</span>
          <span className="tma__subtitle">To Jack</span>
        </span>
        <span className="tma__round-spacer" />
      </div>

      <div className="tma__amount-area">
        <div className="fd__amount-fit">
          <motion.div ref={fitRef} className="fd__amount tma__amount" animate={{ scale: fit }} transition={p.spring("small", 0)} aria-label={`$${display || "0"}`}>
            <motion.span layout="position" transition={{ layout: slide }} className={`fd__amount-currency${raw ? " is-filled" : ""}`}>$</motion.span>
            <span className="fd__amount-chars" aria-hidden="true">
              <AmountChars
                digits={digits}
                before={
                  digits.length === 0 && (
                    <motion.span key="zero" layout="position" className="fd__char tma__zero" exit={{ opacity: 0, transition: p.tween(80) }} transition={{ layout: slide }}>
                      0
                    </motion.span>
                  )
                }
              />
            </span>
          </motion.div>
        </div>
        <span className={`tma__balance-line${over ? " is-over" : ""}`}>
          <SwapWord word={over ? "More than your balance" : `Balance $${money(BALANCE)}`} />
        </span>
      </div>

      <div className="tma__keypad">
        {KEYS.map((k) => (
          <PressButton key={k} variant="ghost" className="tma__key" onClick={() => press(k)} ariaLabel={k === "back" ? "Delete" : k === "." ? "Decimal point" : k}>
            {k === "back" ? <Delete {...icon} className="fd__icon tma__key-icon" /> : k}
          </PressButton>
        ))}
      </div>

      <div className="tma__send-wrap">
        <PressButton variant="primary" onClick={send} disabled={!canSend && phase === "form"} className="tma__send-btn" ariaLabel={phase === "sending" ? "Sending" : "Send"}>
          <SendLabel sending={phase === "sending"} />
        </PressButton>
      </div>

      <AnimatePresence>{phase === "sent" && <SendSuccess key="sent" amount={sentAmount} onDone={done} />}</AnimatePresence>
    </Phone>
  );
}

// Label and spinner share one cell: the button never changes size. No blur inside buttons.
function SendLabel({ sending }: { sending: boolean }) {
  const p = usePersonality();
  return (
    <span className="tma__btn-swap">
      <AnimatePresence initial={false}>
        {sending ? (
          <motion.span
            key="spin"
            className="tma__btn-swap-item"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: p.tween(100) }}
            transition={{ scale: p.spring("small", 0), opacity: p.tween(160) }}
          >
            <Spinner />
          </motion.span>
        ) : (
          <motion.span
            key="label"
            className="tma__btn-swap-item"
            initial={{ opacity: 0, y: p.textTravel }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -p.textTravel, transition: p.tween(120) }}
            transition={p.tween(220)}
          >
            Send
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

// The success screen covers the form (it does not wait for it to leave): its white fades in,
// then the mark and the lines reveal. Done fades it away and the empty form is already there.
function SendSuccess({ amount, onDone }: { amount: string; onDone: () => void }) {
  const p = usePersonality();
  // The circle arrives with scale, never from nothing. Calm eases in with no overshoot;
  // Balanced overshoots a touch; Playful pops (there is room around it, nothing to poke
  // through); Quick lands flat and fast.
  const from = p.name === "playful" ? 0.5 : p.name === "balanced" ? 0.7 : 0.85;
  const circle =
    p.name === "calm"
      ? p.tween(p.reveal.duration, p.reveal.ease as Bezier)
      : p.spring("medium", p.name === "playful" ? 0.3 : undefined);
  const drawAt = p.delay(p.name === "calm" ? 220 : 140);
  const textAt = drawAt + p.delay(180);
  const gap = p.delay(p.reveal.gap);
  const ring = p.name === "quick" ? 0 : p.name === "playful" ? 1.5 : 1.3;
  return (
    <motion.div
      className="tma__success"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: p.tween(160) }}
      transition={p.tween(200)}
    >
      <div className="tma__success-body">
        <div className="tma__success-mark">
          {/* A single soft ring goes out once: the moment lands, then the screen is still. */}
          {ring > 0 && (
            <motion.span
              className="tma__ring"
              initial={{ opacity: 0.35, scale: 1 }}
              animate={{ opacity: 0, scale: ring }}
              transition={{ ...p.tween(700), delay: drawAt }}
            />
          )}
          <motion.span className="tma__circle" initial={{ scale: from, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ scale: circle, opacity: p.tween(160) }}>
            <svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {/* Draws once, from the short stroke; the opacity hides the round cap before it starts. */}
              <motion.path
                d="M6.5 12.5l3.8 3.8L17.5 8.5"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ pathLength: { ...p.tween(320), delay: drawAt }, opacity: { duration: 0.01, delay: drawAt } }}
              />
            </svg>
          </motion.span>
        </div>
        {/* Lines reveal one after another with the reveal token; the amount is just a line, no bounce. */}
        <motion.div className="tma__success-amount" {...reveal(p, textAt)}>${amount}</motion.div>
        <motion.h3 className="tma__success-title" {...reveal(p, textAt + gap)}>Sent to Jack</motion.h3>
      </div>
      <motion.div className="tma__send-wrap" {...reveal(p, textAt + gap * 2, 0.6, false)}>
        <PressButton variant="primary" onClick={onDone} className="tma__send-btn">Done</PressButton>
      </motion.div>
    </motion.div>
  );
}

// ======================================================================================
// 4. Number ticker
// ======================================================================================

const START = 1248050; // cents: whole numbers keep every click exact
type Tx = { id: number; title: string; sub: string; delta: number; Icon: typeof Coffee; tone: string };
const INCOMES = [
  { title: "Top up", sub: "From card ·· 4021", Icon: Plus },
  { title: "From Maria", sub: "Transfer", Icon: ArrowDownLeft },
];
const OUTGOING = [
  { title: "To savings", sub: "Withdrawal", Icon: Landmark },
  { title: "Cash out", sub: "To bank ·· 7730", Icon: ArrowUpRight },
];
const FIRST_TX: Tx[] = [
  { id: -1, title: "Fresh Market", sub: "18:40", delta: -5412, Icon: ShoppingBag, tone: "#0ea5e9" },
  { id: -2, title: "Gym membership", sub: "16:05", delta: -4500, Icon: Dumbbell, tone: "#ef4444" },
  { id: -3, title: "Metro pass", sub: "13:20", delta: -3200, Icon: TrainFront, tone: "#6366f1" },
  { id: -4, title: "City Cinema", sub: "12:02", delta: -2400, Icon: Film, tone: "#a855f7" },
  { id: -5, title: "Corner Coffee", sub: "09:12", delta: -640, Icon: Coffee, tone: "#f59e0b" },
  { id: -6, title: "Salary", sub: "08:00", delta: 320000, Icon: Briefcase, tone: "#16a34a" },
];

// A discrete change rolls like a drum: only the digits that changed, in the direction of change,
// one row of slots keyed from the right, so a new leading digit slides the rest (and the $) over.
// The new transaction is the cause, so it enters at the top; the rows below make room flat, all
// on one spring, and the new row is masked open on that same spring, so it never sits over the
// row still moving out of its way.
export function NumberTickerDemo() {
  const p = usePersonality();
  const [cents, setCents] = useState(START);
  const target = useRef(START);
  const [dir, setDir] = useState(1);
  const [txs, setTxs] = useState<Tx[]>(FIRST_TX);
  const txId = useRef(0);
  const turn = useRef(0);

  const change = (kind: "in" | "out") => {
    const delta = kind === "in" ? 25000 : -12000;
    const next = target.current + delta;
    if (next < 0) return;
    target.current = next;
    const pick = (kind === "in" ? INCOMES : OUTGOING)[turn.current++ % 2];
    const id = txId.current++;
    setDir(Math.sign(delta));
    setCents(next);
    setTxs((list) => [{ id, title: pick.title, sub: "Just now", delta, Icon: pick.Icon, tone: kind === "in" ? "#16a34a" : "#202020" }, ...list].slice(0, 12));
  };

  const chars = money(cents).split("");
  const delays = useRollDelays(chars);
  const slide = p.follow("small");
  const travel = p.textTravel * 1.6;
  const rows = p.follow("medium");
  return (
    <Phone className="tma__home">
      <div className="tma__home-top">
        <span className="tma__me">JM</span>
        <RoundIcon label="Notifications"><Bell {...icon} /></RoundIcon>
      </div>
      <div className="tma__hero">
        <div className="tma__balance" aria-live="polite" aria-label={`$${money(cents)}`}>
          <motion.span layout="position" transition={{ layout: slide }} className="fd__digit">$</motion.span>
          <AnimatePresence mode="popLayout" initial={false}>
            {chars.map((ch, i) => (
              <motion.span
                key={chars.length - i}
                layout="position"
                className={`fd__digit${i >= chars.length - 3 ? " tma__cents" : ""}`}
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
      </div>
      <div className="tma__actions-row">
        {[
          { label: "Add money", I: Plus, on: () => change("in") },
          { label: "Withdraw", I: ArrowUpRight, on: () => change("out") },
          { label: "Details", I: Landmark },
          { label: "More", I: Ellipsis },
        ].map(({ label, I, on }) => (
          <div key={label} className="tma__action-cell">
            <PressButton variant="secondary" ariaLabel={label} onClick={on} className="tma__action-btn">
              <I {...icon} />
            </PressButton>
            <span className="tma__action-label">{label}</span>
          </div>
        ))}
      </div>
      <div className="tma__card">
        <div className="tma__card-head">Today</div>
        <AnimatePresence initial={false}>
          {txs.map((t) => (
            <ListRow key={t.id} as="div" spring={rows} pop>
              <div className="tma__row">
              <span className="tma__avatar">
                <t.Icon {...icon} />
              </span>
              <span className="tma__row-text">
                <span className="tma__row-title">{t.title}</span>
                <span className="tma__row-sub">{t.sub}</span>
              </span>
              <span className={`tma__row-amount${t.delta > 0 ? " is-in" : ""}`}>
                {t.delta > 0 ? "+" : "−"}${money(Math.abs(t.delta))}
              </span>
              </div>
            </ListRow>
          ))}
        </AnimatePresence>
      </div>
    </Phone>
  );
}

