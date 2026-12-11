// Core: the idea behind the whole system, written as a short document. Why one motion style can't
// fit every product, what each of the four moods is, and the same simple actions played in all four
// moods side by side, so the difference is visible at a glance. Every number comes from tokens.json
// through usePersonality(); each lane is wrapped in its own personality.

import "./core.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { spring as springCurve } from "motion";
import { Check, Copy } from "lucide-react";
import tokens from "../../../skills/motion-foundations/references/tokens.json";
import {
  EASE_IN_OUT,
  NO_BLUR,
  PERSONALITIES,
  PillTabs,
  PressButton,
  Reveal,
  PersonalityContext,
  SpeedContext,
  Spinner,
  SwapIcon,
  TileSpeed,
  icon,
  morphSpring,
  usePersonality,
  type Bezier,
  type Personality,
} from "./Foundations";

const NAMES: Record<Personality, string> = { calm: "Calm", balanced: "Balanced", playful: "Playful", quick: "Quick" };

// What each mood is for, and which two things carry it: its easing and its spring.
const MOODS: Record<Personality, string> = {
  calm: "For premium brands: private banking, editorial, luxury. The premium feel comes from time and softness. Animations run a little longer, on an ease that slows down gently, and the spring never bounces.",
  balanced: "For most consumer apps. Confident and friendly: medium durations, a clean ease-out, and a spring with a slight settle you only notice if you look for it.",
  playful: "For social apps, games, kids' products and brand moments. The energy comes from speed and bounce: short durations, an ease that starts sharply, and a spring that overshoots and swings back.",
  quick: "For pro tools, dashboards and developer tools, where people repeat one action hundreds of times a day. The shortest durations, a sharp ease-out and a spring with no bounce: nothing to wait for.",
};

// The side nav of the article (the same component as the Showcase's): groups are the big sections,
// items the blocks inside them. Each block carries data-tile="<group>/<item>", which the nav's
// scroll spy and its clicks look for.
const ACTIONS = ["Move", "Resize", "Appear", "Group", "Press", "Loader"];
const HOOD = ["Tokens", "Morph duration ceiling", "Size sets prominence", "Morph vs transition", "The director"];
export const CORE_NAV = [
  { id: "intro", label: "Introduction", tiles: ["The problem"] },
  { id: "moods", label: "The four moods", tiles: PERSONALITIES.map((m) => NAMES[m]) },
  { id: "actions", label: "Examples", tiles: ACTIONS },
  { id: "hood", label: "Under the hood", tiles: HOOD },
];
const Mark = ({ at, children }: { at: string; children: ReactNode }) => <div data-tile={at}>{children}</div>;

// Laid out as a quiet document: one narrow column, two text colors, demos in light grey cards.
export function Core() {
  return (
    <>
      <div className="core">
        <article className="core__doc">
          <Reveal as="section">
          <Mark at="intro/The problem">
          <header className="core__header">
            <h1>Motion that fits the brand</h1>
          </header>

          <p className="core__lead">
            There are plenty of motion skills for AI by now. Most of them share one problem: they animate every
            product the same way.
          </p>
          <p>
            But motion is part of a brand, the same as color, type and voice. It is one of the things that make a
            product recognisable and set it apart from the rest. A private bank should not move like a kids' game, and
            a code editor should not move like either of them.
          </p>
          <p>
            At Zipzap we noticed that most design and motion skills leave this part out. So our skill does two things.
            It teaches AI to animate interfaces well, and it teaches AI to fit the timing, easing and springs to the
            mood of the brand and the app.
          </p>
          <InstallField />
          </Mark>
          </Reveal>

          <Reveal as="section">
            <h2>The four moods</h2>
            <p>
              Each mood comes with a curve. It shows how a typical move in that mood gets from start to end over
              time: how fast it leaves, how it slows down, and whether it swings past the end before it settles.
            </p>
            {PERSONALITIES.map((m) => (
              DOT_ON_CURVE ? <MoodBlockCurve key={m} mood={m} /> : <MoodBlock key={m} mood={m} />
            ))}
          </Reveal>

          <Reveal as="section">
          <h2>Same action, four moods</h2>
          <p>
            Below are a few primitive examples. In each one the same element does the same thing in all four moods.
            It feels different only because of the timing, the easing and the spring.
          </p>
          </Reveal>

          <Compare title="Move" text="The square travels to the other side. Calm glides, Balanced settles, Playful shoots across stretched and squashes as it lands, Quick snaps." lane={(run) => <MoveLane run={run} />} />
          <Compare title="Resize" layout="rows-center" text="The square grows into a bar and back. Only Playful lets the size overshoot." lane={(run) => <ResizeLane run={run} />} />
          <Compare title="Appear" layout="cols" text="The square enters from a little below. Calm fades up softly; Playful pops in wide and flat and wobbles tall before it settles." lane={(run) => <AppearLane run={run} />} />
          <Compare title="Group" layout="rows-center" text="Five squares arrive one after another. How far apart they land is part of the mood: Calm takes its time, Quick barely waits." lane={(run) => <GroupLane run={run} />} />
          <Compare title="Press" layout="cols" text="How deep a pressed thing goes and how it comes back. Playful sinks furthest and springs back past rest." interactive lane={() => <PressLane />} />
          <Compare title="Loader" layout="cols" text="Even waiting has a mood. Calm turns slowly, Quick fast and steady, Playful whips round and rests a beat between turns." interactive lane={() => <div className="core__lane-center core__loader"><Spinner /></div>} />

          <Hood />
        </article>
      </div>
    </>
  );
}

// One mood: what it is for, then its curve: how a typical move in this mood gets from its start to
// its end over time. It is the mood's medium spring, sampled from the generator the animations run
// on; all four share one time axis, so a slower mood is a longer curve and a swing is a bump over
// the line. No labels and no numbers. To the right of the curve a dot rides that same spring up
// and down between the two lines, over and over, so the mood is seen moving, not only drawn.
const SPAN = 800; // ms on the time axis
const GW = 576;
const GH = 300;
const PAD = 4;
const DOT = GW - 20; // the dot's column
const END = GW - 76; // where the curve's time axis ends
const Y0 = GH - 60; // start: as far from the bottom edge as the end line is from the top
const Y1 = 60; // end: room above it for the overshoot
const gx = (t: number) => PAD + t * (END - PAD); // t: 0 to 1 along the axis
const gy = (v: number) => Y0 - v * (Y0 - Y1);

function MoodBlock({ mood }: { mood: Personality }) {
  const sp = tokens.personality[mood].spring.medium;
  const { speed } = usePersonality();
  const still = useReducedMotion();
  const d = useMemo(() => {
    // tight rest thresholds: at the defaults the generator snaps to the end value while the curve is
    // still a hair off it, which draws a small notch in the tail of a bouncy spring
    const g = springCurve({ keyframes: [0, 1], visualDuration: sp.duration / 1000, bounce: sp.bounce, restDelta: 0.00001, restSpeed: 0.00001 });
    let path = "";
    for (let ms = 0; ms <= SPAN; ms += 6) path += `${ms ? "L" : "M"}${gx(ms / SPAN).toFixed(1)} ${gy(g.next(ms).value as number).toFixed(1)}`;
    return path;
  }, [sp.duration, sp.bounce]);
  // the loop: started by hand on mount (a declarative mount animation would be skipped on open),
  // one value retargeted each time, a rest at each end
  const v = useMotionValue(0);
  const cy = useTransform(v, gy);
  useEffect(() => {
    if (still) return;
    let to = 1;
    let run: { stop: () => void } | undefined;
    let timer = window.setTimeout(function step() {
      run = animate(v, to, { type: "spring", visualDuration: sp.duration / 1000 / speed, bounce: sp.bounce });
      to = to ? 0 : 1;
      timer = window.setTimeout(step, (sp.duration + 900) / speed);
    }, 500);
    return () => { window.clearTimeout(timer); run?.stop(); };
  }, [speed, still, sp.duration, sp.bounce, v]);
  return (
    <Mark at={`moods/${NAMES[mood]}`}>
      <h3>{NAMES[mood]}</h3>
      <p>{MOODS[mood]}</p>
      <figure className="core__frame core__curve">
        <svg className="core__graph" viewBox={`0 0 ${GW} ${GH}`} role="img" aria-label={`${NAMES[mood]}: the curve of a typical move`}>
          <line x1={PAD} x2={GW - PAD} y1={Y0} y2={Y0} className="core__graph-axis" />
          <line x1={PAD} x2={GW - PAD} y1={Y1} y2={Y1} className="core__graph-target" />
          <path d={d} className="core__graph-line" />
          <motion.circle cx={DOT} cy={cy} r={10} className="core__graph-dot" />
        </svg>
      </figure>
    </Mark>
  );
}

// The comparison version (open the page with ?dot=curve): the same card, but a black dot with an
// outline travels along the curve itself in real time instead of riding one axis beside it.
const END_C = GW - PAD - 12;
const gxC = (t: number) => PAD + t * (END_C - PAD);
const DOT_ON_CURVE = new URLSearchParams(location.search).get("dot") === "curve";

function MoodBlockCurve({ mood }: { mood: Personality }) {
  const sp = tokens.personality[mood].spring.medium;
  const { speed } = usePersonality();
  const still = useReducedMotion();
  const { d, at } = useMemo(() => {
    // tight rest thresholds: at the defaults the generator snaps to the end value while the curve is
    // still a hair off it, which draws a small notch in the tail of a bouncy spring
    const g = springCurve({ keyframes: [0, 1], visualDuration: sp.duration / 1000, bounce: sp.bounce, restDelta: 0.00001, restSpeed: 0.00001 });
    let path = "";
    const values: number[] = [];
    for (let ms = 0; ms <= SPAN; ms += 6) {
      const value = g.next(ms).value as number;
      values.push(value);
      path += `${ms ? "L" : "M"}${gxC(ms / SPAN).toFixed(1)} ${gy(value).toFixed(1)}`;
    }
    // the curve's value at any ms, between two samples
    const at = (ms: number) => {
      const i = Math.min(values.length - 1, Math.max(0, ms / 6));
      const a = Math.floor(i);
      const b = Math.min(values.length - 1, a + 1);
      return values[a] + (values[b] - values[a]) * (i - a);
    };
    return { d: path, at };
  }, [sp.duration, sp.bounce]);
  // the loop: started by hand on mount (a declarative mount animation would be skipped on open).
  // One clock (ms along the time axis) runs in real time, so the dot is on the line at every frame;
  // it rests at the end, fades, goes back to the start unseen and fades in again.
  const clock = useMotionValue(still ? SPAN : 0);
  const seen = useMotionValue(1);
  const cx = useTransform(clock, (ms) => gxC(ms / SPAN));
  const cy = useTransform(clock, (ms) => gy(at(ms)));
  useEffect(() => {
    if (still) { clock.set(SPAN); seen.set(1); return; }
    let alive = true;
    let run: { stop: () => void } | undefined;
    let timer = 0;
    const wait = (ms: number) => new Promise<void>((r) => { timer = window.setTimeout(r, ms / speed); });
    (async () => {
      clock.set(0);
      await wait(500);
      while (alive) {
        run = animate(clock, SPAN, { duration: SPAN / 1000 / speed, ease: "linear" });
        await wait(SPAN + 900);
        if (!alive) break;
        run = animate(seen, 0, { duration: 0.15 / speed });
        await wait(200);
        if (!alive) break;
        clock.set(0);
        run = animate(seen, 1, { duration: 0.2 / speed });
        await wait(600);
      }
    })();
    return () => { alive = false; window.clearTimeout(timer); run?.stop(); seen.set(1); };
  }, [speed, still, at, clock, seen]);
  return (
    <Mark at={`moods/${NAMES[mood]}`}>
      <h3>{NAMES[mood]}</h3>
      <p>{MOODS[mood]}</p>
      <figure className="core__frame core__curve">
        <svg className="core__graph" viewBox={`0 0 ${GW} ${GH}`} role="img" aria-label={`${NAMES[mood]}: the curve of a typical move`}>
          <line x1={PAD} x2={GW - PAD} y1={Y0} y2={Y0} className="core__graph-axis" />
          <line x1={PAD} x2={GW - PAD} y1={Y1} y2={Y1} className="core__graph-target" />
          <path d={d} className="core__graph-line" />
          <motion.circle cx={cx} cy={cy} r={8} className="core__graph-dot core__graph-dot--on" style={{ opacity: seen }} />
        </svg>
      </figure>
    </Mark>
  );
}

// One example: heading, text, and a card with a row per mood.
// Layouts: "rows" (label column on the left), "rows-center" (the stage spans the whole row and its
// content sits in the true center; the label does not push it), "cols" (four side by side, label on top).
function Compare({ title, text, lane, interactive, layout = "rows" }: { title: string; text: string; lane: (run: number) => ReactNode; interactive?: boolean; layout?: "rows" | "rows-center" | "cols" }) {
  const [run, setRun] = useState(0);
  const [speed, setSpeed] = useState(1); // this card's own speed
  return (
    <Reveal as="section">
      <Mark at={`actions/${title}`}>
      <h3>{title}</h3>
      <p>{text}</p>
      <SpeedContext.Provider value={speed}>
      <figure className="core__frame">
        <TileSpeed value={speed} onChange={setSpeed} className={interactive ? "core__speed core__speed--alone" : "core__speed"} />
        {!interactive && (
          <PlayButton onClick={() => setRun((r) => r + 1)} />
        )}
        <div className={`core__lanes core__lanes--${layout}`}>
          {PERSONALITIES.map((m) => (
            <PersonalityContext.Provider key={m} value={m}>
              <div className="core__lane">
                <span className="core__lane-name">{NAMES[m]}</span>
                <div className="core__lane-stage">{lane(run)}</div>
              </div>
            </PersonalityContext.Provider>
          ))}
        </div>
      </figure>
      </SpeedContext.Provider>
      </Mark>
    </Reveal>
  );
}

// Play: one filled triangle. It is the same shape at every third of a turn, so each press turns it
// a third further on the mood's spring (rotation bounce capped at 0.35) and it lands looking as it
// started. The button around it gives the usual press: scale and tint.
function PlayButton({ onClick }: { onClick: () => void }) {
  const p = usePersonality();
  const rotate = useMotionValue(0);
  const turn = useRef(0);
  return (
    <PressButton variant="primary" className="core__play" ariaLabel="Play" onClick={() => {
      turn.current += 120;
      animate(rotate, turn.current, p.spring("medium", Math.min(p.bounce("medium"), 0.35)));
      onClick();
    }}>
      <motion.svg viewBox="0 0 24 24" width="18" height="18" style={{ rotate }} aria-hidden>
        <path d="M19 12L8.5 18.06V5.94Z" fill="currentColor" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      </motion.svg>
    </PressButton>
  );
}

// ---------- Under the hood: the decisions that keep the motion consistent, with their real numbers.
// The install command, ready to copy: one white field with the command in a monospace face and a
// copy button on its right. The whole field copies on a click, not only the icon. The icon swaps
// to a check with the kit's icon swap and goes back after two seconds.
const INSTALL = "npx skills add kreamulya/product-design-skills";
function InstallField() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = () => {
    navigator.clipboard?.writeText(INSTALL).catch(() => {});
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button type="button" className="core__install" onClick={copy} aria-label={copied ? "Copied" : `Copy the install command: ${INSTALL}`}>
      <code className="core__install-cmd">{INSTALL}</code>
      <span className="core__install-icon">
        <SwapIcon state={copied ? "check" : "copy"}>{copied ? <Check {...icon} /> : <Copy {...icon} />}</SwapIcon>
      </span>
    </button>
  );
}

// Every figure in these tables is read from tokens.json, so the page cannot drift from the skill.
const SIZES = ["small", "medium", "large"] as const;
const CAP = tokens.duration.morphMax;
const travelOf = (m: Personality, size: number) => {
  const t = tokens.personality[m].travel;
  return Math.round(Math.min(t.max, Math.max(t.min, size * t.ratio)));
};

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <figure className="core__frame core__table">
      <table>
        <thead>
          <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function Hood() {
  const moods = PERSONALITIES.map((m) => NAMES[m]);
  const h = (title: string) => `hood/${title}`;
  const sized: [string, number, (typeof SIZES)[number]][] = [
    ["Tag, 32 px", 32, "small"],
    ["Card, 160 px", 160, "medium"],
    ["Sheet, 480 px", 480, "large"],
  ];
  return (
    <>
      <Reveal as="section">
        <h2>Under the hood</h2>
        <p>
          This is how work with a motion skill usually goes. You start from the skill, then iterate: this a bit
          faster, that a bit bouncier, one more screen, one more fix. Fifty prompts later every component has its
          own numbers, and the product moves like five different apps. The decisions below are what stops that.
        </p>
      </Reveal>

      <Reveal as="section">
        <Mark at={h("Tokens")}>
          <h3>Tokens</h3>
          <p>
            Every duration, curve, spring, distance and gap is a token, set once for each mood and each kind of
            motion. A component never invents a number, it asks for "the medium spring" or "the group gap". So the
            fiftieth iteration moves like the first, and changing the mood changes the whole product at once.
          </p>
          <Table
            head={["Spring", ...moods]}
            rows={SIZES.map((z) => [
              z === "small" ? "Small (press, toggle, icon)" : z === "medium" ? "Medium (popover, card)" : "Large (sheet, modal)",
              ...PERSONALITIES.map((m) => `${tokens.personality[m].spring[z].duration} ms, bounce ${tokens.personality[m].spring[z].bounce}`),
            ])}
          />
        </Mark>
      </Reveal>

      <Reveal as="section">
        <Mark at={h("Morph duration ceiling")}>
          <h3>Morph duration ceiling</h3>
          <p>
            A morph is when one screen turns into another: a bottom sheet grows into a full screen, or you tap an
            item and it opens into its own page. It is a way to make navigation between screens less boring.
          </p>
          <p>
            But a morph is still an animation. Elements resize, move and change while it plays, and the user has to
            sit through it. When people tap to go to another screen, they do not want to wait for it: navigation
            should never add cognitive load.
          </p>
          <p>
            So morphs are fast on purpose, in every mood. No morph runs longer than {CAP} ms. "Calm", which is
            slower and more elegant by nature, gets a little more, {tokens.personality.calm.ceiling} ms: below that it stops feeling calm. The ceiling limits only the duration. The curve
            and the bounce stay the mood's own, so a morph still feels different in each mood.
          </p>
          <Table
            head={["Duration", ...moods]}
            rows={[
              ["An ordinary large move", ...PERSONALITIES.map((m) => `${tokens.personality[m].spring.large.duration} ms`)],
              ["A screen morph", ...PERSONALITIES.map((m) => `${Math.min(tokens.personality[m].spring.large.duration, tokens.personality[m].ceiling)} ms`)],
            ]}
          />
        </Mark>
      </Reveal>

      <Reveal as="section">
        <Mark at={h("Size sets prominence")}>
          <h3>Size sets prominence</h3>
          <p>
            If a big element and a small one appear with the same travel distance and the same duration, one of
            them feels off. Say everything travels 64 px when it appears. On a large card that looks fine. On a
            small button or a tag it looks wrong: it flies in from far away. Time works the same way: a duration
            that suits a sheet feels sluggish on a tooltip.
          </p>
          <p>
            So the skill looks at the size of the element first, and scales the animation to it: how far it
            travels, how long it takes and how much it swings. A small element moves a little and fast. A big one
            moves further and takes longer.
          </p>
          <Table
            head={["Travel and duration on enter", ...moods]}
            rows={sized.map(([label, size, z]) => [label, ...PERSONALITIES.map((m) => `${travelOf(m, size)} px, ${tokens.personality[m].spring[z].duration} ms`)])}
          />
        </Mark>
      </Reveal>

      <Reveal as="section">
        <Mark at={h("Morph vs transition")}>
          <h3>Morph vs transition</h3>
          <p>
            There are two ways to get from one screen to the next. In a transition the old screen leaves and the
            new one arrives. Nothing is carried over. It fits when the two screens have nothing in common, like
            going from a list to the settings.
          </p>
          <p>
            In a morph the elements that are on both screens stay and move to their new place, and only what is
            new appears. Tap an item in a list, and its picture and title grow into the item's own page. The user
            sees where the page came from, so they do not lose their place.
          </p>
          <p>Below is the same change, from a list to one of its items, done both ways. Press Play.</p>
          <MorphVs />
        </Mark>
      </Reveal>

      <Reveal as="section">
        <Mark at={h("The director")}>
          <h3>The director</h3>
          <p>
            Before any animation is written, the skill decides which of the two a change needs. People often give
            one static screen, so it first works out the screens that are missing. Then it asks three questions
            about each pair of screens. They morph only if all three answers are yes. One no, and it is a
            transition.
          </p>
          <DirectorDemo />
        </Mark>
      </Reveal>
    </>
  );
}

// ---------- morph vs transition: one change (a list, then the item that was tapped) done both
// ways in two wireframe phones, on one Play. Every piece is placed by number. In the transition the
// list fades out fast and the item's page reveals top to bottom. In the morph the tapped row's
// picture and title are the same two elements before and after: they move and grow on one spring
// (an element morph, under the morph ceiling); the other rows fade away and the new lines fade in.
const PH = { w: 168, h: 364 };
const ROWS = [64, 120, 176]; // top of each list row
const SHARED = {
  pic: { list: { left: 16, top: 120, width: 40, height: 40, borderRadius: 10 }, page: { left: 16, top: 56, width: 136, height: 110, borderRadius: 14 } },
  title: { list: { left: 66, top: 128, width: 70, height: 9, borderRadius: 4.5 }, page: { left: 16, top: 182, width: 96, height: 12, borderRadius: 6 } },
};
const LINES = [212, 230, 248]; // the page's new text lines

function MorphVs() {
  const [run, setRun] = useState(0);
  const open = run % 2 === 1;
  return (
    <figure className="core__frame core__vs">
      <PlayButton onClick={() => setRun((r) => r + 1)} />
      <div className="core__vs-pair">
        <div><VsPhone morph={false} open={open} /><span>Transition</span></div>
        <div><VsPhone morph open={open} /><span>Morph</span></div>
      </div>
    </figure>
  );
}

function VsPhone({ morph, open }: { morph: boolean; open: boolean }) {
  const p = usePersonality();
  const move = morphSpring(p, 0, "medium");
  const gone = { opacity: 0, transition: p.tween(110) };
  const back = { opacity: 1, transition: { ...p.tween(200), delay: p.delay(morph ? 120 : 90) } };
  // a page unit in the transition: rises a shared distance and fades in, one stagger gap after the last
  const unit = (i: number) => ({
    initial: false as const,
    animate: open
      ? { opacity: 1, y: 0, transition: { y: { ...p.spring("medium", 0), delay: p.delay(90 + i * p.stagger) }, opacity: { ...p.tween(220), delay: p.delay(90 + i * p.stagger) } } }
      : { opacity: 0, y: p.travel.group, transition: p.tween(110) },
  });
  return (
    <div className="core__ph">
      <i className="core__ph-bar" />
      {/* the list: in a morph the tapped row's picture and title are not part of it, they are kept */}
      {ROWS.map((top, i) => (
        <motion.div key={top} className="core__ph-row" style={{ top }} initial={false} animate={open ? gone : back}>
          {!(morph && i === 1) && (<><b /><i /></>)}
          <u />
        </motion.div>
      ))}
      {morph ? (
        <>
          <motion.b className="core__ph-keep" initial={false} animate={open ? SHARED.pic.page : SHARED.pic.list} transition={move} />
          <motion.i className="core__ph-keep" initial={false} animate={open ? SHARED.title.page : SHARED.title.list} transition={move} />
          {LINES.map((top, i) => (
            <motion.i key={top} className="core__ph-line" style={{ top, width: i === 2 ? 84 : 136 }} initial={false}
              animate={open ? { opacity: 1, transition: { ...p.tween(200), delay: p.delay(160 + i * 40) } } : gone} />
          ))}
        </>
      ) : (
        <>
          <motion.b className="core__ph-keep" style={SHARED.pic.page} {...unit(0)} />
          <motion.i className="core__ph-keep" style={SHARED.title.page} {...unit(1)} />
          <motion.div className="core__ph-lines" {...unit(2)}>
            {LINES.map((top, i) => <i key={top} className="core__ph-line" style={{ top, width: i === 2 ? 84 : 136 }} />)}
          </motion.div>
        </>
      )}
    </div>
  );
}

// ---------- the director: a decision map. Two plain wireframe screens on top; a line comes down
// from each, the two join, and the one line runs through the three questions of the morph test.
// Each question is a white pill as wide as its text. A yes (a green dot on the line) goes on down
// to the next question, a no (a red dot) leaves to the right, to Transition; three yeses reach
// Morph. Everything is quiet: thin light lines that stop short of what they lead to, nothing but
// the question in a pill. The route the example takes keeps its colour and its result turns black;
// what it never reaches is dimmed. Positions are fixed numbers (MAP); only the place of a no dot is
// measured, half way between its question and its result.
type Case = "one" | "two";
const CASES: Record<Case, { from: string; to: string; answers: boolean[] }> = {
  one: { from: "A list of items", to: "The item you tapped", answers: [true, true, true] },
  two: { from: "A list, tap the gear", to: "Settings", answers: [false] },
};
const QUESTIONS = ["Do both screens share the same elements?", "Can they move there without crossing anything?", "Is the user still doing the same task?"];
// as wide as the card's inside (720 px column, 28 px padding each side), so nothing leaves the card
const MAP = { w: 664, h: 850, spine: 332, rail: 604, left: 229, right: 435, start: 380, q: [470, 586, 702], end: 818 };
const YES = "#2fa36b";
const NO = "#e5484d";
const PALE = "#e2e2e2";

function Gear({ hot }: { hot?: boolean }) {
  return (
    <svg className={`core__wire-gear${hot ? " is-hot" : ""}`} viewBox="-10 -10 20 20" aria-hidden>
      {[0, 45, 90, 135].map((r) => <rect key={r} x="-2" y="-9" width="4" height="18" rx="1.2" transform={`rotate(${r})`} />)}
      <path fillRule="evenodd" d="M0-6.4a6.4 6.4 0 1 0 0 12.8a6.4 6.4 0 1 0 0-12.8ZM0-2.6a2.6 2.6 0 1 1 0 5.2a2.6 2.6 0 1 1 0-5.2Z" />
      <circle r="2.6" className="core__wire-gear-hole" />
    </svg>
  );
}

function Wire({ kind, hot }: { kind: "list" | "detail" | "settings"; hot?: "row" | "gear" }) {
  return (
    <div className={`core__wire core__wire--${kind}`}>
      <div className="core__wire-head"><i className="core__wire-bar" />{kind === "list" && <Gear hot={hot === "gear"} />}</div>
      {kind === "list" && [0, 1, 2].map((i) => (
        <div key={i} className={`core__wire-row${hot === "row" && i === 1 ? " is-hot" : ""}`}><b /><span><i /><i /></span></div>
      ))}
      {kind === "detail" && (<><b className="core__wire-hero is-hot" /><i className="core__wire-title is-hot" /><i /><i /><i style={{ width: "60%" }} /></>)}
      {kind === "settings" && (<><b className="core__wire-avatar" /><em /><em /><em /><u /></>)}
    </div>
  );
}

function DecisionMap({ c }: { c: Case }) {
  const p = usePersonality();
  const { answers, from, to } = CASES[c];
  const morph = answers.length === 3 && answers.every(Boolean);
  const M = MAP;
  // where each no dot sits: half way between the right edge of its question and the left edge of its result
  const root = useRef<HTMLDivElement>(null);
  const [nox, setNox] = useState<number[]>(M.q.map(() => (M.spine + M.rail) / 2 + 40));
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const qs = [...el.querySelectorAll<HTMLElement>(".core__q")];
    const ends = [...el.querySelectorAll<HTMLElement>(".core__end--no")];
    setNox(qs.map((q, i) => (M.spine + q.offsetWidth / 2 + M.rail - (ends[i]?.offsetWidth ?? 100) / 2) / 2));
  }, [M]);
  // each step of the route takes its colour a beat after the one before it
  const at = (i: number) => ({ ...p.tween(160), delay: p.delay(160 + i * 140) });
  const reached = { backgroundColor: "#202020", color: "#ffffff" };
  const idle = { backgroundColor: "#f0f0f0", color: "#b0b0b0" }; // a result the route does not reach
  return (
    <div className="core__map" ref={root}>
      <svg className="core__map-lines" viewBox={`0 0 ${M.w} ${M.h}`} width={M.w} height={M.h} aria-hidden>
        <path d={`M${M.left} ${M.start}V${M.start + 10}a14 14 0 0 0 14 14H${M.spine - 14}a14 14 0 0 1 14 14`} />
        <path d={`M${M.right} ${M.start}V${M.start + 10}a14 14 0 0 1 -14 14H${M.spine + 14}a14 14 0 0 0 -14 14`} />
        <path d={`M${M.spine} ${M.start + 38}V${M.end}`} />
        {M.q.map((y) => <path key={y} d={`M${M.spine} ${y}H${M.rail}`} />)}
      </svg>
      <div className="core__screens">
        <div><Wire kind="list" hot={c === "one" ? "row" : "gear"} /><span>{from}</span></div>
        <span className="core__arrow" aria-hidden>→</span>
        <div><Wire kind={c === "one" ? "detail" : "settings"} /><span>{to}</span></div>
      </div>
      {QUESTIONS.map((q, i) => {
        const asked = i < answers.length;
        const yes = asked && answers[i];
        const no = asked && !answers[i];
        return (
          <div key={q} className={asked ? "" : "is-off"}>
            <div className="core__q" style={{ left: M.spine, top: M.q[i] }}>{q}</div>
            <motion.i className="core__mark" style={{ left: M.spine, top: M.q[i] + 58 }} role="img" aria-label="Yes"
              initial={{ backgroundColor: PALE }} animate={{ backgroundColor: yes ? YES : PALE }} transition={at(i + 1)} />
            <motion.i className="core__mark" style={{ left: nox[i], top: M.q[i] }} role="img" aria-label="No"
              initial={{ backgroundColor: PALE }} animate={{ backgroundColor: no ? NO : PALE }} transition={at(i + 1)} />
            <motion.div className="core__end core__end--no" style={{ left: M.rail, top: M.q[i] }}
              initial={idle} animate={no ? reached : idle} transition={at(i + 2)}>Transition</motion.div>
          </div>
        );
      })}
      <motion.div className="core__end" style={{ left: M.spine, top: M.end }}
        initial={idle} animate={morph ? reached : idle} transition={at(answers.length + 1)}>Morph</motion.div>
    </div>
  );
}

function DirectorDemo() {
  const p = usePersonality();
  const [c, setC] = useState<Case>("one");
  return (
    <figure className="core__frame core__director">
      <PillTabs options={["one", "two"] as const} value={c} onChange={setC} labels={{ one: "Example 1", two: "Example 2" }} id="director" />
      {/* the two maps overlap in one cell and cross-fade, so the card never changes size; the new
          one then draws its route. On first load nothing plays: the map is simply there. */}
      <div className="core__cases">
        <AnimatePresence initial={false}>
          <motion.div
            key={c}
            className="core__case"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { ...p.tween(200), delay: p.delay(90) } }}
            exit={{ opacity: 0, transition: p.tween(110) }}
          >
            <DecisionMap c={c} />
          </motion.div>
        </AnimatePresence>
      </div>
    </figure>
  );
}

const SQ = 72; // the square's side, as in core.css

// ---------- move: the square travels to the other end and back on each Play.
// The position follows the mood's travel curve or spring. Playful also stretches along the way and
// squashes on impact; Balanced stretches slightly; Calm and Quick keep their shape.
function MoveLane({ run }: { run: number }) {
  const p = usePersonality();
  const track = useRef<HTMLDivElement>(null);
  const [dist, setDist] = useState(0);
  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => setDist(el.clientWidth - SQ);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const right = run % 2 === 1;
  const seen = useRef(run);
  useLayoutEffect(() => {
    if (seen.current === run) return;
    seen.current = run;
    const shape =
      p.name === "playful"
        ? { sx: [1.35, 0.8, 1.07, 1], sy: [0.82, 1.16, 0.96, 1], d: 0.42, times: [0, 0.3, 0.55, 0.76, 1] }
        : p.name === "balanced"
          ? { sx: [1.08, 1], sy: [0.96, 1], d: 0.36, times: [0, 0.4, 1] }
          : null;
    if (!shape) return;
    const t = { duration: shape.d / p.speed, ease: EASE_IN_OUT, times: shape.times };
    animate(sx, [sx.get(), ...shape.sx], t);
    animate(sy, [sy.get(), ...shape.sy], t);
  }, [run]);
  const move =
    p.name === "calm"
      ? p.tween(420, p.easeOut as Bezier)
      : p.name === "quick"
        ? p.spring("medium", 0)
        : p.name === "playful"
          ? { type: "spring" as const, visualDuration: 0.3 / p.speed, bounce: 0.3 }
          : p.spring("medium");
  // The position is one value, retargeted from where it is. The speed it carries over is capped at
  // what a full crossing reaches: after two clicks a few milliseconds apart the measured speed is
  // far too high (a tiny move over a tiny time), and a spring fed with it throws the square out of
  // its track for a frame.
  const x = useMotionValue(0);
  const first = useRef(true);
  useLayoutEffect(() => {
    const to = right ? dist : 0;
    if (first.current || dist === 0) {
      first.current = dist === 0;
      x.jump(to); // first measure: simply there
      return;
    }
    const top = (dist / 0.3) * p.speed; // px per second
    const velocity = Math.max(-top, Math.min(top, x.getVelocity()));
    const a = animate(x, to, "type" in move && move.type === "spring" ? { ...move, velocity } : move);
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [right, dist]);
  return (
    <div className="core__track" ref={track}>
      <motion.div className="core__square" style={{ x, scaleX: sx, scaleY: sy }} />
    </div>
  );
}

// ---------- resize: the square grows into a wide bar and back. Playful overshoots in size.
function ResizeLane({ run }: { run: number }) {
  const p = usePersonality();
  const wide = run % 2 === 1;
  return (
    <div className="core__track core__track--center">
      <motion.div
        className="core__square"
        layout
        style={{ width: wide ? 300 : SQ, borderRadius: 18 }}
        transition={p.name === "calm" ? p.tween(380, p.easeOut as Bezier) : p.spring("medium")}
      />
    </div>
  );
}

// ---------- appear: the square enters from a little below, with blur, scale and (Playful) squash.
function AppearLane({ run }: { run: number }) {
  return (
    <div className="core__lane-center">
      <AnimatePresence mode="wait">
        <AppearSquare key={run} />
      </AnimatePresence>
    </div>
  );
}

// It rises further than a 72 px square would in a product (there, a share of its own size): the demo
// uses two and a half times the mood's longest travel, so the difference between moods is easy to see.
function AppearSquare() {
  const p = usePersonality();
  const rise = useMotionValue(p.travel.max * 2.5);
  useEffect(() => {
    const a = animate(rise, 0, p.name === "calm" ? p.tween(p.reveal.duration, p.reveal.ease as Bezier) : p.spring("medium"));
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <motion.div
      className="core__square"
      style={{ y: rise }}
      initial={{ opacity: 0, scale: p.enterScale, filter: `blur(${p.blur}px)`, ...p.squash.initial }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)", ...p.squash.animate }}
      exit={{ opacity: 0, transition: { duration: 0.08 / p.speed } }}
      transition={{
        scale: p.name === "calm" ? p.tween(p.reveal.duration, p.reveal.ease as Bezier) : p.spring("small"),
        ...p.squash.transition,
        opacity: p.tween(220),
        filter: p.tween(p.name === "calm" ? 520 : 300),
      }}
    />
  );
}

// ---------- group: five squares arrive one after another, spaced by the mood's stagger.
function GroupLane({ run }: { run: number }) {
  const p = usePersonality();
  return (
    <div className="core__group" key={run}>
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.div
          key={i}
          className="core__square core__square--md"
          initial={{ opacity: 0, y: p.travel.group * 0.5 /* a group shares one distance */, scale: p.enterScale, filter: `blur(${p.blur / 2}px)`, ...p.squash.initial }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", ...p.squash.animate }}
          transition={{
            delay: p.delay(i * p.stagger),
            y: { ...p.spring("small"), delay: p.delay(i * p.stagger) },
            scale: { ...p.spring("small"), delay: p.delay(i * p.stagger) },
            ...Object.fromEntries(Object.entries(p.squash.transition).map(([k, v]) => [k, { ...v, delay: p.delay(i * p.stagger) }])),
            opacity: { ...p.tween(200), delay: p.delay(i * p.stagger) },
            filter: { ...p.tween(260), delay: p.delay(i * p.stagger) },
          }}
        />
      ))}
    </div>
  );
}

// ---------- press: scale in fast on press, spring back on release (Playful swings back past rest).
function PressLane() {
  const p = usePersonality();
  return (
    <div className="core__lane-center">
      <motion.button
        className="core__square core__square--press"
        aria-label={`Press (${p.name})`}
        initial={false}
        animate="rest"
        whileTap="pressed"
        variants={{
          rest: { scale: 1, transition: p.spring("small") },
          pressed: { scale: p.pressScale - 0.03, transition: { duration: 0.1 / p.speed, ease: p.easeOut } },
        }}
      />
    </div>
  );
}
