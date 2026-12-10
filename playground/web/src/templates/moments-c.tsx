// Moments C: tab bar, error and recover, empty state. Each is a full phone screen (shared Phone).
// Every number comes from usePersonality(); every timer is divided by the speed.
import "./moments-c.css";
import { forwardRef, useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { AnimatePresence, LayoutGroup, animate, motion, useMotionValue, usePresence, type Transition } from "motion/react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  CircleAlert,
  Coffee,
  Compass,
  House,
  ListChecks,
  Plane,
  Plus,
  ShoppingBag,
  User,
  Wallet,
  UserRound,
  CreditCard,
  Landmark,
  Bell,
  Lock,
  CircleHelp,
  ChevronRight,
} from "lucide-react";
import { EASE_IN_OUT, GlidePill, NO_BLUR, PillFill, PressButton, Segmented, Spinner, SwapIcon, icon, springSeconds, usePersonality, type Bezier } from "../Foundations";
import { Phone } from "./phone";
import tokens from "../../../../skills/motion-foundations/references/tokens.json";

type P = ReturnType<typeof usePersonality>;

// ---------- 1. tab bar

const TABS = [
  { id: "home", label: "Home", Icon: House, fill: true },
  { id: "activity", label: "Activity", Icon: Wallet, fill: true },
  { id: "discover", label: "Discover", Icon: Compass, fill: false }, // filled, its needle would vanish
  { id: "profile", label: "Profile", Icon: User, fill: true },
] as const;

const ACTIVITY = [
  { Icon: Coffee, name: "Corner Café", when: "Today, 09:12", amount: "−$4.80" },
  { Icon: ArrowDownLeft, name: "Salary", when: "Yesterday", amount: "+$3,100.00", plus: true },
  { Icon: ShoppingBag, name: "Groceries", when: "Mon", amount: "−$86.40" },
  { Icon: ArrowUpRight, name: "To Jack", when: "Sun", amount: "−$25.00" },
  { Icon: Plane, name: "Flights", when: "Sat", amount: "−$312.00" },
];

const DISCOVER = [
  { title: "Savings goals", tone: "#f2f2f2" },
  { title: "Round-ups", tone: "#f2f2f2" },
  { title: "Travel card", tone: "#f2f2f2" },
  { title: "Split bills", tone: "#f2f2f2" },
];

// One screen per tab, made of a few big units (a heading, a card, a list). Each tab holds a
// different kind of content, so the swap reads clearly.
function tabUnits(tab: number): ReactNode[] {
  if (tab === 0)
    return [
      <h3 key="h" className="tmc__title">Home</h3>,
      <div key="card" className="tmc__hero">
        <span className="tmc__hero-kicker">Balance</span>
        <span className="tmc__hero-amount">$4,280.50</span>
      </div>,
      <div key="pair" className="tmc__pair">
        <div className="tmc__small-card"><span>Savings</span><b>$1,200</b></div>
        <div className="tmc__small-card"><span>Spent this month</span><b>$640</b></div>
      </div>,
    ];
  if (tab === 1)
    return [
      <h3 key="h" className="tmc__title">Activity</h3>,
      <ul key="list" className="tmc__tx-list">
        {ACTIVITY.map(({ Icon, name, when, amount, plus }) => (
          <li key={name} className="tmc__tx">
            <span className="tmc__tx-icon"><Icon {...icon} className="fd__icon fd__icon--sm" /></span>
            <span className="tmc__tx-text"><b>{name}</b><small>{when}</small></span>
            <span className={`tmc__tx-amount${plus ? " is-plus" : ""}`}>{amount}</span>
          </li>
        ))}
      </ul>,
    ];
  if (tab === 2)
    return [
      <h3 key="h" className="tmc__title">Discover</h3>,
      <div key="grid" className="tmc__grid">
        {DISCOVER.map((d) => (
          <div key={d.title} className="tmc__tile" style={{ background: d.tone }}>
            <span>{d.title}</span>
          </div>
        ))}
      </div>,
    ];
  return [
    <div key="who" className="tmc__who">
      <span className="tmc__avatar">AM</span>
      <b>Alex Morgan</b>
      <small>alex.morgan@mail.com</small>
    </div>,
    <ProfileGroup key="g1" title="Account" rows={[
      { Icon: UserRound, label: "Personal details" },
      { Icon: CreditCard, label: "Cards", value: "2" },
      { Icon: Landmark, label: "Statements" },
    ]} />,
    <ProfileGroup key="g2" title="Settings" rows={[
      { Icon: Bell, label: "Notifications", value: "On" },
      { Icon: Lock, label: "Privacy and security" },
      { Icon: CircleHelp, label: "Help" },
    ]} />,
  ];
}

// A plain settings list: grey rounded groups, an outline icon, a quiet value and a chevron.
function ProfileGroup({ title, rows }: { title: string; rows: { Icon: typeof Bell; label: string; value?: string }[] }) {
  return (
    <section className="tmc__group">
      <h4 className="tmc__group-title">{title}</h4>
      <ul className="tmc__group-list">
        {rows.map(({ Icon, label, value }) => (
          <li key={label} className="tmc__group-row">
            <Icon {...icon} className="fd__icon tmc__group-icon" />
            <span className="tmc__group-label">{label}</span>
            {value && <span className="tmc__group-value">{value}</span>}
            <ChevronRight {...icon} className="fd__icon tmc__group-chev" />
          </li>
        ))}
      </ul>
    </section>
  );
}

// The tab bar floats above the screen. The selection pill glides at once on the click (state on
// the click); the screen does a page change: the old content only fades out, fast, then the new
// content reveals by units, coming in a few pixels from the side of the tab you moved toward.
// Old and new never share the screen, so nothing overlaps; a click during the fade just retargets.
const NAV_OUT = 80; // ms: the old screen's fade, the same in every mood
export function TabIndicatorDemo() {
  const p = usePersonality();
  const [tab, setTab] = useState(0); // the selection: changes on the click
  const [shown, setShown] = useState({ tab: 0, dir: 1, n: 0 }); // the content on screen
  const want = useRef(0);
  const screen = useRef<HTMLDivElement>(null);
  const fade = useRef<ReturnType<typeof animate> | null>(null);
  const screenOpacity = useMotionValue(1);
  const moved = useRef(false);
  useEffect(() => () => fade.current?.stop(), []);

  const shownTab = useRef(0); // the content on screen, read live (the closure's `shown` can be stale)
  shownTab.current = shown.tab;
  // The old screen fades out first (a motion value, so the swap waits for the real end of the
  // fade: an element animation's promise resolved at once and the old screen vanished in one frame)
  const fadeTo = (i: number) => {
    fade.current?.stop();
    const run = animate(screenOpacity, 0, {
      duration: NAV_OUT / 1000 / p.speed, ease: p.easeOut,
      onComplete: () => {
        if (want.current !== i || fade.current !== run) return; // a newer tap took over
        setShown((s) => ({ tab: i, dir: Math.sign(i - s.tab) || 1, n: s.n + 1 }));
      },
    });
    fade.current = run;
  };
  const go = (i: number) => {
    if (i === want.current) return; // a second tap on the tab already chosen (or on its way) changes nothing
    moved.current = true;
    setTab(i);
    want.current = i;
    if (i === shownTab.current) {
      fade.current?.stop();
      fade.current = animate(screenOpacity, 1, { duration: NAV_OUT / 1000 / p.speed, ease: p.easeOut });
      return;
    }
    fadeTo(i);
  };
  // the new content is mounted invisible-by-units; the screen itself comes back at once. If a tap
  // landed between the swap and this commit, carry on to that tab instead of stopping its fade.
  useEffect(() => {
    if (want.current === shown.tab) screenOpacity.jump(1);
    else fadeTo(want.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown.n]);

  const quick = p.name === "quick";
  const units = tabUnits(shown.tab);
  // Switching tabs is navigation: the user wants the next screen, not a show. The whole change, from
  // the tap to the last unit at rest (old screen out, the gaps between units, the move itself), fits
  // under the navigation ceiling (the morph ceiling token) in every mood; a mood only decides how
  // the time inside it is spent, and Quick stays shorter than the ceiling on its own.
  const gapMs = Math.min(p.stagger * 0.35, 30);
  const gap = gapMs / 1000 / p.speed;
  const small = p.spring("small", 0) as { duration?: number; visualDuration?: number };
  const moveMs = Math.min((small.visualDuration ?? small.duration ?? 0.3) * 1000 * p.speed, tokens.duration.morphMax - NAV_OUT - gapMs * (units.length - 1));
  const move = { type: "spring" as const, bounce: 0, visualDuration: moveMs / 1000 / p.speed };
  const fadeIn = { duration: (moveMs * 0.7) / 1000 / p.speed, ease: p.easeOut };
  const iconPop = p.name === "playful" ? 1.22 : p.name === "calm" ? 1.06 : p.name === "quick" ? 1.08 : 1.12;
  const pillMove = p.spring("medium", p.name === "playful" ? undefined : Math.min(p.bounce("medium"), 0.15));
  return (
    <Phone className="tmc__tabs-screen">
      <motion.div ref={screen} className="tmc__tab-content" style={{ opacity: screenOpacity }}>
        <div key={shown.n} className="tmc__units">
          {units.map((u, k) => (
            <motion.div
              key={k}
              className="tmc__unit"
              // strictly sideways, from the side of the tab you moved toward: tabs sit side by side,
              // so their screens do too; any vertical drift would make it read as diagonal
              initial={shown.n === 0 ? false : { opacity: 0, x: shown.dir * p.travelFor(402) /* a whole screen swaps: one distance for the series, from the screen's size */, filter: quick ? NO_BLUR : p.textBlur }}
              animate={{ opacity: 1, x: 0, filter: NO_BLUR }}
              transition={{
                x: { ...move, delay: k * gap },
                opacity: { ...fadeIn, delay: k * gap },
                filter: { ...fadeIn, delay: k * gap },
              }}
            >
              {u}
            </motion.div>
          ))}
        </div>
      </motion.div>
      <div className="tmc__dock">
        <LayoutGroup id="tmc-tabbar">
          <div className="tmc__tabbar" role="tablist" aria-label="Sections">
            {/* one pill for the whole bar; Playful squashes its fill as it lands, along the bar only */}
            <GlidePill index={tab} transition={pillMove} className="tmc__tab-pill">
              <PillFill className="tmc__tab-fill" index={tab} delay={(pillMove.visualDuration ?? 0) * 0.6} />
            </GlidePill>
            {TABS.map(({ id, label, Icon, fill }, i) => {
              const on = i === tab;
              return (
                <motion.button
                  key={id}
                  role="tab"
                  aria-selected={on}
                  aria-label={label}
                  className="tmc__tab"
                  onClick={() => go(i)}
                  initial={false}
                  animate={{ color: on ? "#111111" : "#8a8a8a" }}
                  transition={p.tween(on ? 200 : 260)}
                >
                  {/* Only the tab you go to plays: its icon gives a small pop. The one you leave
                      just changes colour; it has nothing to say. */}
                  <motion.span
                    className="tmc__tab-icon"
                    initial={false}
                    animate={on && moved.current ? { scale: [null, iconPop, 1] } : { scale: 1 }}
                    transition={on && moved.current ? { duration: p.ms(320) / 1000, ease: p.easeOut, times: [0, 0.35, 1] } : { duration: 0 }}
                  >
                    <Icon {...icon} />
                  </motion.span>
                </motion.button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>
    </Phone>
  );
}

// ---------- 2. error and recover

const BAD_CARD = "4000 1234 5678 9010";
const GOOD_CARD = "4242 4242 4242 4242";
type PayPhase = "idle" | "loading" | "error" | "success";

const formatCard = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
const isValidCard = (v: string) => {
  const d = v.replace(/\D/g, "");
  if (d.length !== 16) return false;
  let sum = 0;
  for (let i = 0; i < 16; i++) {
    let n = Number(d[15 - i]);
    if (i % 2) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
};

// The button keeps its size; its content morphs (see Foundations, Morphing). Save card -> a
// spinner -> a check with "Card saved": the spinner and the check are one icon that swaps in place,
// and when the label arrives the icon slides aside to make room for it, never removed and redrawn.
// Words that are not shared (Save card, Try again, Card saved) leave and arrive on their own.
// No blur inside buttons, only a short rise and a fade.
function SaveLabel({ phase }: { phase: PayPhase }) {
  const p = usePersonality();
  const t = p.textTravel;
  const move = p.spring("small", p.name === "playful" ? undefined : 0);
  const iconOn = phase === "loading" || phase === "success";
  const text = phase === "error" ? "Try again" : phase === "success" ? "Card saved" : phase === "idle" ? "Save card" : null;
  return (
    <LayoutGroup id="tmc-save">
      <span className="tmc__pay-row">
        <AnimatePresence initial={false} mode="popLayout">
          {iconOn && (
            <motion.span
              key="icon"
              layout="position"
              className="tmc__pay-icon"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6, transition: p.tween(120) }}
              transition={{ layout: move, scale: move, opacity: p.tween(160) }}
            >
              <SwapIcon state={phase === "loading" ? "spin" : "check"}>
                {phase === "loading" ? <Spinner label="Saving" /> : <Check {...icon} className="fd__icon fd__icon--sm" />}
              </SwapIcon>
            </motion.span>
          )}
          {text && (
            <motion.span
              key={text}
              layout="position"
              className="tmc__pay-text"
              initial={{ opacity: 0, y: t }}
              animate={{ opacity: 1, y: 0, transition: { y: move, opacity: { ...p.tween(200), delay: phase === "success" ? springSeconds(move) * 0.3 : 0 } } }}
              exit={{ opacity: 0, y: -t, transition: p.tween(120) }}
              transition={{ layout: move }}
            >
              {text}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </LayoutGroup>
  );
}

function Field({ label, children, className = "", fieldRef, state }: { label: string; children: ReactNode; className?: string; fieldRef?: Ref<HTMLDivElement>; state?: string }) {
  const p = usePersonality();
  return (
    <label className={`tmc__f ${className}`}>
      <span className="tmc__f-label">{label}</span>
      <div ref={fieldRef} className={`tmc__field is-${state ?? "idle"}`} style={{ transitionDuration: `${p.ms(200)}ms` }}>
        {children}
      </div>
    </label>
  );
}

// An error is said three ways at once: the field shakes, its ring turns red, and a line says what
// to do, with an icon so color is never the only signal. Recovery is quieter than the error:
// editing clears it at once, success is one check drawn once. The shake starts from the live
// position, so repeated fails never snap.
export function ErrorRecoverDemo() {
  const p = usePersonality();
  const [card, setCardState] = useState(BAD_CARD);
  const cardRef = useRef(BAD_CARD);
  const [phase, setPhaseState] = useState<PayPhase>("idle");
  const phaseRef = useRef<PayPhase>("idle");
  const [mode, setMode] = useState<"fail" | "pass">("fail");
  const timer = useRef(0);
  const field = useRef<HTMLDivElement>(null);
  const setPhase = (x: PayPhase) => {
    phaseRef.current = x;
    setPhaseState(x);
  };
  const setCard = (v: string) => {
    cardRef.current = v;
    setCardState(v);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const amp = p.name === "calm" || p.name === "quick" ? 3 : p.name === "playful" ? 8 : 5;
  const save = () => {
    // One request at a time: spam-clicks while saving (or once saved) do nothing
    if (phaseRef.current === "loading" || phaseRef.current === "success") return;
    setPhase("loading");
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (isValidCard(cardRef.current)) {
        setPhase("success");
        return;
      }
      setPhase("error");
      if (field.current) animate(field.current, { x: [null, -amp, amp, -amp * 0.6, amp * 0.6, 0] }, { duration: p.ms(320) / 1000, ease: EASE_IN_OUT });
    }, 800 / p.speed);
  };
  const edit = (v: string) => {
    if (phaseRef.current === "loading" || phaseRef.current === "success") return;
    setCard(formatCard(v));
    if (phaseRef.current === "error") setPhase("idle");
  };
  // The quiet control: which card is in the field. Switching also resets the form.
  const pick = (m: "fail" | "pass") => {
    setMode(m);
    clearTimeout(timer.current);
    if (field.current) animate(field.current, { x: 0 }, p.tween(120));
    setCard(m === "pass" ? GOOD_CARD : BAD_CARD);
    setPhase("idle");
  };
  const locked = phase === "loading" || phase === "success";

  return (
    <Phone className="tmc__form-screen">
      <div className="tmc__nav">
        <PressButton variant="secondary" className="tmc__round" ariaLabel="Back"><ChevronLeft {...icon} /></PressButton>
        <span className="tmc__nav-title">Add card</span>
        <span className="tmc__round-spacer" />
      </div>
      <div className="tmc__form">
        <Field label="Name on card">
          <input defaultValue="Alex Morgan" readOnly={locked} autoComplete="off" spellCheck={false} />
        </Field>
        <Field label="Card number" fieldRef={field} state={phase}>
          <input
            value={card}
            onChange={(e) => edit(e.target.value)}
            readOnly={locked}
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={phase === "error"}
            aria-describedby="tmc-card-error"
          />
          <span className="tmc__field-end">
            <AnimatePresence initial={false}>
              {phase === "success" && (
                <motion.svg
                  key="ok"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#111"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.06 / p.speed } }}
                  exit={{ opacity: 0, transition: p.tween(120) }}
                >
                  {/* Draws once; it fades out on reset, never un-draws */}
                  <motion.path d="M5 12.75l4.5 4.5L19 6.75" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ ...p.tween(300), delay: p.delay(60) }} />
                </motion.svg>
              )}
            </AnimatePresence>
          </span>
        </Field>
        {/* reserved slot: the error never pushes the fields below */}
        <div className="tmc__error-slot" id="tmc-card-error">
          <AnimatePresence initial={false}>
            {phase === "error" && (
              <motion.span
                className="tmc__error"
                role="alert"
                initial={{ opacity: 0, y: -p.textTravel * 0.5, filter: p.textBlur }}
                animate={{ opacity: 1, y: 0, filter: NO_BLUR }}
                exit={{ opacity: 0, transition: p.tween(100) }}
                transition={p.tween(220)}
              >
                <CircleAlert {...icon} className="fd__icon fd__icon--sm" />
                This card number isn't valid.
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="tmc__row2">
          <Field label="Expiry"><input defaultValue="08 / 28" readOnly={locked} autoComplete="off" /></Field>
          <Field label="CVC"><input defaultValue="123" readOnly={locked} autoComplete="off" /></Field>
        </div>
      </div>
      <div className="tmc__form-foot">
        <div className="tmc__mode">
          <Segmented options={["fail", "pass"] as const} value={mode} onChange={pick} labels={{ fail: "Bad card", pass: "Valid card" }} id="tmc-card-mode" className="tmc__seg" />
        </div>
        <PressButton variant="primary" onClick={save} className={`tmc__cta${phase === "success" ? " is-success" : ""}`}>
          <SaveLabel phase={phase} />
        </PressButton>
      </div>
    </Phone>
  );
}

// ---------- 3. empty state (a task list)

const TASKS = [
  { title: "Pay the electricity bill", sub: "Today", tone: "#8a8a8a" },
  { title: "Book a dentist appointment", sub: "Tomorrow", tone: "#8a8a8a" },
  { title: "Renew car insurance", sub: "Friday", tone: "#8a8a8a" },
  { title: "Send rent to Jack", sub: "Next week", tone: "#8a8a8a" },
  { title: "Cancel the gym trial", sub: "No date", tone: "#8a8a8a" },
];

// An empty state is a small welcome, so it reveals: the picture assembles from a few shapes,
// then the title, the text and the call to action, each a beat after the last. It leaves in one
// quick, simple move (a fade with a slight shrink): by then the user has moved on.
function TasksEmpty() {
  const p = usePersonality();
  const ease = p.reveal.ease as Bezier;
  const gap = p.reveal.gap;
  const shape = p.stagger;
  const at = (ms: number) => p.delay(ms);
  const reveal = (start: number, from: string, to: string) => ({
    initial: { opacity: 0, y: p.reveal.travel, filter: from },
    animate: { opacity: 1, y: 0, filter: to },
    transition: {
      y: { ...p.tween(p.reveal.duration, ease), delay: at(start) },
      opacity: { ...p.tween(p.reveal.duration * 0.85, ease), delay: at(start) },
      filter: { ...p.tween(p.reveal.duration * 1.15, ease), delay: at(start) },
    },
  });
  const iconBlur = `blur(${p.blur}px)`; // icons keep the px token; text uses em
  const textStart = shape * 2 + gap;
  return (
    <motion.div
      className="tmc__empty"
      initial={{ opacity: 1, scale: 1 }}
      animate={{ opacity: 1, scale: 1, transition: p.tween(200) }}
      exit={{ opacity: 0, scale: 1 - (1 - p.enterScale) / 2, transition: p.tween(140) }}
    >
      <div className="tmc__art" aria-hidden="true">
        {/* backdrop settles in place, never from scale 0 */}
        <motion.span
          className="tmc__art-bg"
          initial={{ opacity: 0, scale: p.enterScale }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ scale: p.spring("medium", 0), opacity: p.tween(300) }}
        />
        <motion.span className="tmc__art-icon" {...reveal(shape, iconBlur, "blur(0px)")}>
          <ListChecks {...icon} />
        </motion.span>

      </div>
      <motion.h5 {...reveal(textStart, p.textBlur, NO_BLUR)}>All clear</motion.h5>
      <motion.p {...reveal(textStart + gap, p.textBlur, NO_BLUR)}>Nothing on your list. Tap + when something comes up.</motion.p>
    </motion.div>
  );
}

// A dashed arrow from the empty state to the add button. It draws in after the text, as the last
// beat of the reveal (a mask runs along the path, so the dashes never shift), and leaves with a fade.
function HintArrow() {
  const p = usePersonality();
  const draw = { duration: p.ms(520) / 1000, ease: p.easeOut, delay: p.delay(p.stagger * 2 + p.reveal.gap * 2 + 120) };
  return (
    <motion.svg className="tmc__hint" viewBox="0 0 402 874" aria-hidden="true" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: p.tween(120) }}>
      <defs>
        <mask id="tmc-hint-mask">
          <motion.path d={HINT_PATH} fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={draw} />
        </mask>
      </defs>
      <path d={HINT_PATH} fill="none" stroke="#bababa" strokeWidth={2} strokeDasharray="5 7" strokeLinecap="round" mask="url(#tmc-hint-mask)" />
      <motion.path d={HINT_HEAD} fill="none" stroke="#bababa" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...p.tween(160), delay: draw.delay + draw.duration * 0.8 }} />
    </motion.svg>
  );
}
const HINT_PATH = "M 214 590 C 214 680, 290 700, 334 750"; // starts clear of the text, not touching it
const HINT_HEAD = "M 333 738 L 334 750 L 323 746";

// A task row. Leaving is driven by hand from usePresence, so its delay is read at the moment it
// starts leaving: rows go bottom first, one short gap apart, each fading and shrinking a little in
// place. (A declarative exit keeps the props of an earlier render and lost the cascade.)
const TaskLi = forwardRef<HTMLLIElement, { enter: boolean; delay: number; leaveDelay: () => number; move: Transition; children: ReactNode }>(function TaskLi({ enter, delay, leaveDelay, move, children }, ref) {
  const p = usePersonality();
  const [present, safeToRemove] = usePresence();
  const el = useRef<HTMLLIElement | null>(null);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    if (present) {
      if (!enter) return;
      const a = animate(node, { opacity: [0, 1], y: [p.travel.group * 0.5, 0] /* rows of a list share one distance */, scale: [p.enterScale, 1], filter: [p.textBlur, NO_BLUR] }, {
        y: { ...move, delay }, scale: { ...move, delay }, opacity: { ...p.tween(220), delay }, filter: { ...p.tween(280), delay },
      });
      return () => a.stop();
    }
    const a = animate(node, { opacity: 0, scale: 1 - (1 - p.enterScale) / 2, filter: p.textBlur }, { ...p.tween(220), delay: leaveDelay() });
    a.then(() => safeToRemove?.());
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [present]);
  return (
    <motion.li
      ref={(n) => { el.current = n; if (typeof ref === "function") ref(n); else if (ref) ref.current = n; }}
      layout
      className="tmc__task"
      initial={enter ? { opacity: 0 } : false}
      transition={{ layout: p.follow("medium") }}
    >
      {children}
    </motion.li>
  );
});

// The empty state and the list never fight over the same space: they share one cell, and the
// empty state comes back only after the last row has finished leaving (onExitComplete), so
// spam-clicking Add and Clear all can never show both at once. Rows leave one by one, bottom
// first, each fading as a whole row: nothing inside a row empties before the row itself goes.
export function EmptyStateDemo() {
  const p = usePersonality();
  // it opens on the empty state: that is the moment this template is about
  const [items, setItemsState] = useState<{ id: number; task: number; wait: number }[]>([]);
  const itemsRef = useRef(items);
  const [settled, setSettledState] = useState(true); // no rows still on their way out
  const settledRef = useRef(true);
  const lastExit = useRef(0); // how long the last "Clear all" takes to finish, in base ms
  const next = useRef(TASKS.length);
  const clearedCount = useRef(0);
  const added = useRef(false); // rows on screen at first load do not animate in
  const showEmpty = items.length === 0 && settled;
  const setItems = (xs: typeof items) => {
    itemsRef.current = xs;
    setItemsState(xs);
  };
  const setSettled = (x: boolean) => {
    settledRef.current = x;
    setSettledState(x);
  };
  const add = () => {
    const cur = itemsRef.current;
    if (cur.length >= TASKS.length) return;
    added.current = true;
    const used = new Set(cur.map((x) => x.task));
    const task = TASKS.findIndex((_, i) => !used.has(i));
    // The first row waits for whatever is leaving its spot: a beat after the empty state, or the
    // rest of the clear if rows are still on their way out. The two never sit on top of each other.
    const wait = cur.length ? 0 : settledRef.current ? 120 : lastExit.current;
    setItems([...cur, { id: next.current++, task, wait }].sort((a, b) => a.task - b.task));
  };
  const clear = () => {
    const count = itemsRef.current.length;
    if (!count) return;
    lastExit.current = (count - 1) * p.stagger * 0.8 + 220;
    clearedCount.current = count;
    setItems([]);
    setSettled(false);
  };
  const n = items.length;
  const exitStep = p.delay(p.stagger * 0.8); // matches lastExit above
  // rows leave bottom first; the order is counted from the list as it was when Clear all was
  // pressed (after the click the list is already empty, so its length would give negative delays
  // and every row would vanish in the same frame)
  const move = p.spring("medium", p.name === "playful" ? undefined : 0);
  return (
    <Phone className="tmc__tasks-screen">
      <div className="tmc__tasks-head">
        <h3 className="tmc__title">Tasks</h3>
        <motion.span className="tmc__dim" initial={false} animate={{ opacity: n ? 1 : 0.35 }} transition={p.tween(200)} style={{ pointerEvents: n ? "auto" : "none" }}>
          <PressButton variant="secondary" className="tmc__pill-btn tmc__pill-btn--quiet" onClick={clear}>Clear all</PressButton>
        </motion.span>
      </div>
      <div className="tmc__tasks-body">
        <AnimatePresence>{showEmpty && <TasksEmpty key="empty" />}</AnimatePresence>
        <ul className="tmc__task-list">
          <AnimatePresence mode="popLayout" initial={false} onExitComplete={() => setSettled(true)}>
            {items.map((item, i) => {
              const t = TASKS[item.task];
              const delay = p.delay(item.wait);
              return (
                <TaskLi key={item.id} enter={added.current} delay={delay} leaveDelay={() => Math.max(0, clearedCount.current - 1 - i) * exitStep} move={move}>
                  <span className="tmc__task-check" aria-hidden="true" />
                  <span className="tmc__task-text">
                    <span>{t.title}</span>
                    <small style={{ color: t.tone }}>{t.sub}</small>
                  </span>
                </TaskLi>
              );
            })}
          </AnimatePresence>
        </ul>
      </div>
      {/* one action on the screen, so the empty state points at it instead of repeating it */}
      <AnimatePresence>{showEmpty && <HintArrow key="hint" />}</AnimatePresence>
      <motion.span className="tmc__fab-wrap" initial={false} animate={{ opacity: n < TASKS.length ? 1 : 0.35 }} transition={p.tween(200)} style={{ pointerEvents: n < TASKS.length ? "auto" : "none" }}>
        <PressButton variant="primary" className="tmc__fab" onClick={add} ariaLabel="Add a task">
          <Plus {...icon} strokeWidth={2.5} />
        </PressButton>
      </motion.span>
    </Phone>
  );
}

