// Playground: an exercise in morphing. A floating sheet ("New Wallet", two options) turns into the
// full screen that the first option opens ("Add an Existing Wallet"), instead of one closing and the
// other opening.
//
// The audit (every element of both states, and what happens to it):
// - The sheet's surface: kept. It grows from a floating card with side margins into the whole screen,
//   at the same speed the sheet itself comes up (a surface this big never morphs slower than it opens).
// - The two option cards: kept as containers. They slide down into the two rows of the new screen;
//   only their content morphs: the icon swaps in place (refresh to import, plus to cloud) and the text
//   is replaced in the same cell.
// - Everything above the cards is replaced, not moved: "New Wallet" and its close leave fast; the hero
//   band with its stacked cards, the heading, the description, the close and help buttons of the new
//   screen arrive on their own once there is room. Moving them instead would send words over each other
//   and the close diagonally across the whole screen: keep-and-move only pays when the path is short
//   and clean.
// - The dim behind the sheet: kept; the screen covers it as it grows.

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { animate, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { AnimatePresence, LayoutGroup, motion, type Transition } from "motion/react";
import { ArrowDown, Calendar, Check, CircleHelp, Cloud, Diamond, Folder, Footprints, GitBranch, Heart, Layers, LayoutGrid, List, ListChecks, Mail, MessageSquare, NotebookText, Plus, RefreshCw, Share, Watch, X } from "lucide-react";
import { Gallery, GlidePill, NO_BLUR, PillFill, PressButton, SwapIcon, RollingWord, SwapWord, icon, morphSpring, springSeconds, usePersonality, type TileDef } from "./Foundations";
import { Phone } from "./templates/phone";
import tokens from "../../../skills/motion-foundations/references/tokens.json";
import "./exercise.css";

type Stage = "closed" | "sheet" | "full";

// What each exercise started from: the task as it was given, the reference frames and a credit to
// the app they come from (icon, name, link). Shown by the Brief button on each tile.
type BriefDef = { task: string; refs: string[]; from: { name: string; url: string; icon: string } };
const BRIEFS: Record<string, BriefDef> = {
  wallet: { task: "Morph one screen into the other.", refs: ["ref-8.jpg", "ref-9.jpg"], from: { name: "Family", url: "https://family.co/", icon: "family.png" } },
  onboarding: { task: "Morph one step of the sheet into the next.", refs: ["ref-10.jpg", "ref-11.jpg"], from: { name: "Miles", url: "https://milesrunning.app/", icon: "miles.png" } },
  views: { task: "Morph between the three views.", refs: ["ref-12.jpg", "ref-13.jpg", "ref-14.jpg"], from: { name: "Pinterest", url: "https://www.pinterest.com/pin/569494315408041097/", icon: "pinterest.png" } },
  connectors: { task: "One static screen. Decide whether it needs a morph or just a transition, and animate it.", refs: ["ref-18.jpg"], from: { name: "Grok", url: "https://grok.com/", icon: "grok.png" } },
};

/** The Brief button of a tile: a popover from the button's corner with the task, the reference
 *  frames. Its trigger stays highlighted while the popover is open. Follows the popover rules: opens from the trigger
 *  (top right) with a small scale and a gentle clip, closes faster with one fade; Escape returns
 *  focus to the trigger, a click outside closes it, and it stops catching clicks as it leaves. */
function Brief({ id }: { id: keyof typeof BRIEFS }) {
  const p = usePersonality();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const b = BRIEFS[id];
  // A reference opens larger in place: it grows from its thumbnail to the middle of the window over a
  // dim, and goes back into the thumbnail on close. `zoom` is the open picture; `away` keeps the
  // thumbnail hidden until the picture has landed back on it.
  const [zoom, setZoom] = useState<Zoomed | null>(null);
  const [away, setAway] = useState<string | null>(null);
  const zoomed = useRef(false);
  zoomed.current = zoom !== null;
  const expand = (src: string, el: HTMLImageElement) => {
    const from = el.getBoundingClientRect();
    const ratio = el.naturalWidth / el.naturalHeight || from.width / from.height;
    // as large as the window allows, but never blown up far past the file's own pixels (it goes soft)
    const h = Math.min(window.innerHeight * 0.88, (window.innerWidth * 0.88) / ratio, el.naturalHeight * 1.25);
    const w = h * ratio;
    setAway(src);
    setZoom({ src, from, to: { left: (window.innerWidth - w) / 2, top: (window.innerHeight - h) / 2, width: w, height: h } });
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (zoomed.current) return setZoom(null); // the picture first, the popover on the next Escape
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (zoomed.current || (e.target as Element).closest?.(".brief__veil, .brief__zoom")) return;
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);
  return (
    <span ref={root} className="brief">
      <PressButton variant="ghost" className={`brief__btn${open ? " is-open" : ""}`} ariaExpanded={open} onClick={() => setOpen((o) => !o)}>Brief</PressButton>
      <AnimatePresence>
        {open && (
          <motion.div
            className="brief__panel"
            role="dialog"
            aria-label="Brief"
            style={{ transformOrigin: "100% 0%" }}
            initial={{ opacity: 0, scale: 0.96, clipPath: "inset(0% 0% 14% 14% round 18px)" }}
            animate={{ opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0% round 18px)", transition: { scale: p.spring("small"), opacity: p.tween(140), clipPath: p.tween(200) } }}
            exit={{ opacity: 0, scale: 0.98, pointerEvents: "none", transition: { ...p.tween(120), pointerEvents: { duration: 0 } } }}
          >
            <div className="brief__group">
              <h4>Task</h4>
              <p>{b.task}</p>
            </div>
            <div className="brief__group">
              <h4>References given</h4>
              <div className={`brief__refs${b.refs.length === 1 ? " is-single" : ""}`}>
                {b.refs.map((r, i) => (
                  <button key={r} type="button" aria-label={`Enlarge reference ${i + 1}`} style={{ visibility: away === r ? "hidden" : "visible" }}
                    onClick={(e) => expand(r, e.currentTarget.querySelector("img")!)}>
                    <img src={`/refs/${r}`} alt={`Reference frame ${i + 1}`} />
                  </button>
                ))}
              </div>
              {/* credit: where the reference frames come from */}
              <a className="brief__from" href={b.from.url} target="_blank" rel="noreferrer">
                <img src={`/credits/${b.from.icon}`} alt="" />
                <span>From <b>{b.from.name}</b></span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* The picture belongs to the popover. If the popover closes while the picture is still on its
          way back, the thumbnail it is flying to is going away, so the picture goes with its parent:
          the whole layer fades on the popover's exit timing and stops catching clicks at once. */}
      {createPortal(
        <motion.div className={`brief__layer${open ? "" : " is-gone"}`} initial={false}
          animate={{ opacity: open ? 1 : 0 }} transition={open ? { duration: 0 } : p.tween(120)}>
          <AnimatePresence onExitComplete={() => setAway(null)}>
            {zoom && <ZoomedRef key={zoom.src} z={zoom} onClose={() => setZoom(null)} />}
          </AnimatePresence>
        </motion.div>,
        document.body,
      )}
    </span>
  );
}

type Box = { left: number; top: number; width: number; height: number };
type Zoomed = { src: string; from: Box; to: Box };

/** The enlarged reference. It is laid out at its final box and starts transformed onto the
 *  thumbnail (position, scale, and a corner radius that looks the same at that scale), so the first
 *  and last frames match the thumbnail exactly; closing plays the same way back. An element morph:
 *  the medium spring, flat, never longer than the morph ceiling. */
function ZoomedRef({ z, onClose }: { z: Zoomed; onClose: () => void }) {
  const p = usePersonality();
  const s = z.from.width / z.to.width;
  const small = { x: z.from.left - z.to.left, y: z.from.top - z.to.top, scale: s, borderRadius: 10 / s };
  const move = morphSpring(p, 0, "medium");
  return (
    <>
      <motion.div className="brief__veil" onClick={onClose}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: "none" }} transition={p.tween(260)} />
      <motion.img className="brief__zoom" src={`/refs/${z.src}`} alt="Reference frame, enlarged" onClick={onClose}
        style={{ ...z.to, transformOrigin: "0 0" }}
        initial={small} animate={{ x: 0, y: 0, scale: 1, borderRadius: 16 }} exit={small} transition={move} />
    </>
  );
}

const EXERCISES: TileDef[] = [
  { title: "Sheet to screen", render: () => <WalletFlow />, action: <Brief id="wallet" /> },
  { title: "Onboarding sheet", render: () => <OnboardingFlow />, action: <Brief id="onboarding" /> },
  { title: "View switcher", render: () => <ViewSwitcher />, action: <Brief id="views" /> },
  { title: "Connectors sheet", render: () => <ConnectorsSheet />, action: <Brief id="connectors" /> },
];

// ---------- exercise 3: one collection, three views
//
// A list, cards and a pack of the same three items; the tab picks the view.
// The audit (every element of the three states, and what happens to it):
// - The pictures: kept. Each is one element in all three views; it moves, resizes, tilts and
//   changes its corner radius on one spring, from wherever it is (so a new tab mid-move just turns
//   it). They are surfaces, so they may pass over each other like real cards: a later one is always
//   on top of an earlier one, in every view and on the way, so the order never flips.
// - Titles, prices and numbers: replaced, not moved. Their paths would cross the pictures (the
//   second row's text would slide over the first card), so they leave fast and appear in their new
//   place once the pictures are landing, one item after the other.
// - The pack's summary (count and total): new, arrives the same way.
// - The selection pill: one pill that glides between the tabs (tabs are not buttons: no press tint).
// - The heading, the tabs and the hairline never move: the stage is aligned to the top, so a view
//   of another height shifts nothing.
type View = "list" | "cards" | "pack";
const VIEWS: { id: View; label: string; Icon: typeof List }[] = [
  { id: "list", label: "List", Icon: List },
  { id: "cards", label: "Cards", Icon: LayoutGrid },
  { id: "pack", label: "Pack", Icon: Layers },
];
const ITEMS = [
  { name: "Raw Texture Series", price: "$855", no: "#209", src: "/art/item-1.jpg" },
  { name: "Hard Tools Series", price: "$209", no: "#808", src: "/art/item-2.jpg" },
  { name: "Soft Forms Series", price: "$340", no: "#117", src: "/art/item-3.jpg" },
];
const CARD_ROW = 169 + 70; // a card with its two lines of text and the gap to the next row
const cardAt = (i: number) => ({ left: (i % 2) * (169 + 16), top: Math.floor(i / 2) * CARD_ROW });
// The stage is 354 wide (the phone's 402 minus 24 on each side). A picture is laid out once at its
// card size and scaled around its center; its radius is divided by the scale so it reads true.
const CARD = 169;
const ROW = 88;
const THUMB = 72;
const PACK = 150;
function pose(view: View, i: number) {
  const at = (left: number, top: number, size: number, rotate: number, radius: number) => {
    const scale = size / CARD;
    const shift = (CARD - size) / 2;
    return { x: left - shift, y: top - shift, scale, rotate, borderRadius: radius / scale };
  };
  if (view === "list") return at(0, i * ROW, THUMB, 0, 14);
  if (view === "cards") return at(cardAt(i).left, cardAt(i).top, CARD, 0, 22);
  return at((354 - PACK) / 2 + [-24, 0, 24][i], 14 + [0, 10, 4][i], PACK, [-10, 3, 9][i], 32);
}

function ViewSwitcher() {
  const p = usePersonality();
  const [view, setView] = useState<View>("list");
  const move = morphSpring(p); // a view change is navigation: capped, so Calm and Balanced do not linger
  const after = (share: number) => springSeconds(move) * share;
  const index = VIEWS.findIndex((v) => v.id === view);
  const pillMove = p.spring("medium", Math.min(p.bounce("medium"), 0.15));
  const textIn = (i: number) => {
    // The text's room is still being crossed by pictures on their way (a card from the second row
    // passes over the first row's captions), so it waits until they have cleared it.
    const delay = after(0.8) + p.delay(p.stagger) * i;
    return {
      initial: { opacity: 0, y: p.textTravel, filter: p.textBlur },
      animate: { opacity: 1, y: 0, filter: NO_BLUR, transition: { y: { ...p.textSpring("small"), delay }, opacity: { ...p.tween(220), delay }, filter: { ...p.tween(220), delay } } },
    };
  };
  return (
    <Phone className="ex3">
      <div className="ex3__page">
        <h2 className="ex3__heading">Collection</h2>
        <div className="ex3__tabs" role="tablist" aria-label="View">
          <GlidePill index={index} transition={pillMove} className="ex3__pill">
            <PillFill className="ex3__pill-fill" index={index} delay={springSeconds(pillMove) * 0.6} />
          </GlidePill>
          {VIEWS.map(({ id, label, Icon }) => (
            <button key={id} role="tab" aria-selected={id === view} className={`ex3__tab${id === view ? " is-active" : ""}`} onClick={() => setView(id)}>
              <span className="ex3__tab-label"><Icon {...icon} />{label}</span>
            </button>
          ))}
        </div>
        <div className="ex3__stage">
          {ITEMS.map((it, i) => (
            <motion.div key={it.no} className={`ex3__art ex3__art--${i}`} style={{ zIndex: i + 1 }} initial={false} animate={pose(view, i)} transition={move} aria-hidden="true">
              <img src={it.src} alt="" draggable={false} />
            </motion.div>
          ))}
          <AnimatePresence initial={false}>
            <motion.div key={view} className={`ex3__texts ex3__texts--${view}`} exit={{ opacity: 0, transition: p.tween(90) }}>
              {view === "pack" ? (
                <motion.div className="ex3__sum" {...textIn(0)}>
                  <span>3 items</span>
                  <span className="ex3__price">$1,404</span>
                </motion.div>
              ) : (
                ITEMS.map((it, i) => (
                  <motion.div key={it.no} className="ex3__item" style={view === "list" ? { top: i * ROW } : { left: cardAt(i).left, top: cardAt(i).top + CARD + 12 }} {...textIn(i)}>
                    <span className="ex3__name">{it.name}</span>
                    <span className="ex3__price">{it.price}</span>
                    <span className="ex3__no"><Diamond {...icon} />{it.no}</span>
                  </motion.div>
                ))
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </Phone>
  );
}

export function Exercise() {
  return (
    <div className="fd ex">
      <Gallery id="playground" title="Playground" tiles={EXERCISES} className="fd--templates" />
    </div>
  );
}

// ---------- exercise 2: an onboarding sheet that changes step
//
// A floating sheet goes from "Welcome" to "Health Sync": same sheet, taller, with new content.
// The audit (every element of both states, and what happens to it):
// - The sheet's surface: kept. It is anchored to the bottom, so it only grows upward, at the sheet's
//   own speed; its corner radius never changes.
// - The app icon: kept. It rides up with the top edge and tilts a little to make room for a partner.
// - The health card: new, and it has a cause: it slides out from behind the app icon (the two are
//   being connected), tilted the other way. Going back, it tucks behind the icon again.
// - Title and description: replaced in place (no shared words), each in one grid cell: the old line
//   leaves fast, the new one settles in. They ride up with the top edge; nothing flies anywhere.
// - The two bullet rows: new. They have no surface of their own and the room they need is opened by
//   the sheet growing, so they wait for it and arrive as a group, one stagger apart, on one shared
//   distance. Going back, they leave first and at once, then the sheet closes the room.
// - The button: kept, and it does not move at all (the sheet grows away from it). Only its label
//   changes, as a word swap inside the button, with no blur.
// - The dim: kept.
function OnboardingFlow() {
  const p = usePersonality();
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState<0 | 1>(0);
  const SHEET_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];
  const move: Transition = p.name === "playful" ? p.spring("large") : { duration: p.ms(460) / 1000, ease: SHEET_EASE };
  const total = p.name === "playful" ? springSeconds(move) : p.ms(460) / 1000;
  const after = (share: number) => total * share;
  const out: Transition = p.tween(90);
  const L = { layout: move };
  const line = (share: number) => ({
    initial: { opacity: 0, y: p.textTravel, filter: p.textBlur },
    animate: { opacity: 1, y: 0, filter: NO_BLUR, transition: { y: { ...p.textSpring("small"), delay: after(share) }, opacity: { ...p.tween(220), delay: after(share) }, filter: { ...p.tween(220), delay: after(share) } } },
    exit: { opacity: 0, y: -p.textTravel, filter: p.textBlur, transition: p.tween(150) },
  });
  const c = STEPS[step];
  const pair = p.spring("medium"); // the icons are small and have room: they may swing
  return (
    <Phone className="ex__screen">
      <div className="ex__base">
        <motion.button className="ex__open" onClick={() => { setStep(0); setOpen(true); }} initial={false} animate={{ opacity: open ? 0 : 1 }} transition={p.tween(200)}>Show welcome</motion.button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            key="dim"
            className="ex__dim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: p.ms(460) / 1000, ease: SHEET_EASE } }}
            exit={{ opacity: 0, transition: { duration: p.ms(420) / 1000, ease: SHEET_EASE } }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.div
            key="surface"
            layout
            className="ex__surface ex2"
            role="dialog"
            aria-label={c.title}
            style={{ borderRadius: 44 }}
            initial={{ y: "115%" }}
            animate={{ y: 0 }}
            exit={{ y: "115%", transition: { duration: p.ms(420) / 1000, ease: SHEET_EASE } }}
            transition={{ layout: move, y: move }}
          >
            <motion.div layout="position" className="ex2__icons" transition={L}>
              {/* new, with a cause: it comes out from behind the app icon */}
              <AnimatePresence initial={false}>
                {step === 1 && (
                  <motion.span
                    key="health"
                    className="ex2__tile ex2__tile--health"
                    initial={{ opacity: 0, x: 0, rotate: 0, scale: 0.8 }}
                    animate={{ opacity: 1, x: 44, rotate: 9, scale: 1, transition: { default: { ...pair, delay: after(0.25) }, opacity: { ...p.tween(160), delay: after(0.25) } } }}
                    // the way back is the way in, reversed: it slides behind the app icon and only then fades
                    exit={{ opacity: 0, x: 0, rotate: 0, scale: 0.8, transition: { default: p.follow("medium"), opacity: { ...p.tween(120), delay: springSeconds(p.follow("medium")) * 0.55 } } }}
                  >
                    <Heart {...icon} fill="currentColor" />
                  </motion.span>
                )}
              </AnimatePresence>
              {/* kept: it only tilts, from wherever it is */}
              <motion.span className="ex2__tile ex2__tile--app" initial={false} animate={{ rotate: step === 1 ? -9 : 0 }} transition={step === 1 ? { ...pair, delay: after(0.25) } : p.follow("medium")}>
                <Footprints {...icon} />
              </motion.span>
            </motion.div>

            <motion.div layout="position" className="ex2__text" transition={L}>
              {/* a whole heading replaced: the kit's letter roll */}
              <h2 className="ex2__title"><RollingWord word={c.title} /></h2>
              <p className="ex2__desc ex__swap">
                <AnimatePresence initial={false}>
                  <motion.span key={c.title} className="ex__swap-item" {...line(0.27)}>{c.desc}</motion.span>
                </AnimatePresence>
              </p>
            </motion.div>

            {/* new: a group that fills the room the sheet opens; out of the flow as it leaves */}
            <AnimatePresence initial={false} mode="popLayout">
              {step === 1 && (
                <motion.ul key="points" layout="position" className="ex2__points" transition={L} exit={{ opacity: 0, transition: out }}>
                  {POINTS.map(({ Icon, text }, i) => (
                    <motion.li
                      key={text}
                      className="ex2__point"
                      initial={{ opacity: 0, y: p.travel.group, filter: p.textBlur }}
                      animate={{ opacity: 1, y: 0, filter: NO_BLUR, transition: { y: { ...p.follow("medium"), delay: after(0.45) + p.delay(p.stagger) * i }, opacity: { ...p.tween(220), delay: after(0.45) + p.delay(p.stagger) * i }, filter: { ...p.tween(240), delay: after(0.45) + p.delay(p.stagger) * i } } }}
                    >
                      <Icon {...icon} />
                      <span>{text}</span>
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>

            {/* kept, and still: only the label changes */}
            <motion.div layout="position" className="ex2__cta-wrap" transition={L}>
              <PressButton variant="primary" className="ex2__cta" onClick={() => setStep(step === 0 ? 1 : 0)}>
                <SwapWord word={c.cta} blur={false} />
              </PressButton>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Phone>
  );
}

const STEPS = [
  { title: "Welcome to Laps", desc: "Laps helps you track your running progress in the simplest possible way.", cta: "Get started" },
  { title: "Health Sync", desc: "Connect your health data to keep all your runs in one place.", cta: "Continue" },
] as const;
const POINTS = [
  { Icon: Share, text: "Runs you add in Laps are saved to your health data." },
  { Icon: Watch, text: "Runs from your watch and other apps appear in Laps." },
];

function WalletFlow() {
  const p = usePersonality();
  const [stage, setStage] = useState<Stage>("sheet");
  const full = stage === "full";
  // The morph is quicker than the sheet's own entrance, and it never swings, in Playful too: the
  // surface ends edge to edge, so there is no room to overshoot. A swing would pull its top edge
  // back below the screen's edge and show a strip of what is behind. The swing lives in the hero.
  const SHEET_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];
  const total = Math.min(p.ms(340), tokens.duration.morphMax / p.speed) / 1000;
  const move: Transition = { duration: total, ease: SHEET_EASE };
  const rise: Transition = p.name === "playful" ? p.spring("large") : { duration: p.ms(460) / 1000, ease: SHEET_EASE };
  const after = (share: number) => total * share; // new parts wait for their room
  const fadeIn = (share: number): Transition => ({ ...p.tween(220), delay: after(share) });
  const out: Transition = p.tween(90);
  const textIn = (share: number) => ({
    initial: { opacity: 0, y: p.textTravel, filter: p.textBlur },
    animate: { opacity: 1, y: 0, filter: NO_BLUR, transition: { y: { ...p.textSpring("small"), delay: after(share) }, opacity: fadeIn(share), filter: fadeIn(share) } },
    exit: { opacity: 0, transition: out },
  });
  const popIn = (share: number) => ({
    initial: { opacity: 0, scale: p.enterScale },
    animate: { opacity: 1, scale: 1, transition: { opacity: fadeIn(share), scale: { ...p.spring("small"), delay: after(share) } } },
    exit: { opacity: 0, transition: out },
  });
  const L = { layout: move };

  return (
    <Phone className="ex__screen">
      <div className="ex__base">
        {/* nothing shows under the sheet: the opener fades with the dim */}
        <motion.button className="ex__open" onClick={() => setStage("sheet")} initial={false} animate={{ opacity: stage === "closed" ? 1 : 0 }} transition={p.tween(200)}>New wallet</motion.button>
      </div>
      <AnimatePresence>
        {stage !== "closed" && (
          <motion.div
            key="dim"
            className="ex__dim"
            initial={{ opacity: 0 }}
            // the dim comes and goes in step with the sheet, on the same timing; a dim that clears
            // long before the sheet has left reads as a jerk
            animate={{ opacity: 1, transition: { duration: p.ms(460) / 1000, ease: SHEET_EASE } }}
            exit={{ opacity: 0, transition: { duration: p.ms(420) / 1000, ease: SHEET_EASE } }}
            onClick={() => setStage("closed")}
          />
        )}
      </AnimatePresence>
      <LayoutGroup id="wallet-flow">
        <AnimatePresence>
          {stage !== "closed" && (
            <motion.div
              key="surface"
              layout
              className={`ex__surface${full ? " is-full" : ""}`}
              role="dialog"
              aria-label={full ? "Add an existing wallet" : "New wallet"}
              // The corner radius is animated, on the same timing as the size: set as a plain style it
              // jumped from 0 to 36 on the first frame of shrinking back.
              // The sheet comes up from the bottom edge and goes back down it, by its own height plus the
              // gap under it (a fixed 520 px sent the visible part off screen in five frames).
              // Full screen it takes the phone's own corner radius, not square corners.
              initial={{ y: "115%", borderRadius: 44 }}
              animate={{ y: 0, borderRadius: full ? 56 : 44 }}
              exit={{ y: "115%", transition: { duration: p.ms(420) / 1000, ease: SHEET_EASE } }}
              transition={{ layout: move, y: rise, borderRadius: move }}
            >
              {/* new: the hero band and its stacked cards */}
              <AnimatePresence>
                {full && (
                  <motion.div key="hero" layout className="ex__hero" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: fadeIn(0.2) }} exit={{ opacity: 0, transition: out }} transition={L}>
                    {/* The main card first, then the two behind it: each back card starts tucked behind
                        the front one and slides up into view. Built back to front, the back ones show
                        alone for a moment as thin strips that read as nothing. */}
                    {[0, 1, 2].map((i) => {
                      const front = i === 2;
                      const at = after(0.45) + (front ? 0 : springSeconds(p.spring("medium")) * 0.45 + p.delay(p.stagger) * (1 - i));
                      return (
                      <motion.span
                        key={i}
                        className={`ex__card ex__card--${i}`}
                        initial={front ? { opacity: 0, y: p.travel.group * 1.5, ...p.squash.initial } : { opacity: 0, y: i === 0 ? 46 : 26 }}
                        animate={front
                          ? { opacity: 1, y: 0, ...p.squash.animate, transition: { y: { ...p.spring("medium"), delay: at }, opacity: { ...p.tween(200), delay: at }, ...p.squash.transition } }
                          : { opacity: 1, y: 0, transition: { y: { ...p.spring("medium"), delay: at }, opacity: { duration: 0.01, delay: at } } }}
                      >
                        {i === 2 && (
                          <>
                            <span className="ex__card-dot" />
                            <span className="ex__card-pill" />
                          </>
                        )}
                      </motion.span>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* the bar is replaced as a whole: each state brings its own title and buttons */}
              <motion.div layout className="ex__bar" transition={L}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {full ? (
                    <motion.div key="full-bar" layout="position" className="ex__bar-row" transition={L}>
                      <motion.button className="ex__round ex__ghost" aria-label="Back" onClick={() => setStage("sheet")} {...popIn(0.4)}>
                        <X {...icon} />
                      </motion.button>
                      <motion.button className="ex__round ex__ghost" aria-label="Help" {...popIn(0.45)}>
                        <CircleHelp {...icon} />
                      </motion.button>
                    </motion.div>
                  ) : (
                    <motion.div key="sheet-bar" layout="position" className="ex__bar-row" transition={L}>
                      <motion.h2 className="ex__sheet-title" {...textIn(0.35)}>New Wallet</motion.h2>
                      <motion.button className="ex__round" aria-label="Close" onClick={() => setStage("closed")} {...popIn(0.4)}>
                        <X {...icon} />
                      </motion.button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* out of the flow from the start, so leaving changes nothing about its box: it fades where it is */}
              <AnimatePresence initial={false}>
                {full && (
                  <motion.div key="intro" layout="position" className="ex__intro" transition={L}>
                    <motion.h2 className="ex__heading" {...textIn(0.4)}>Add an Existing Wallet</motion.h2>
                    <motion.p className="ex__desc" {...textIn(0.47)}>Continue using a wallet you already own by importing or restoring.</motion.p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* kept: the two containers; only what is inside them morphs */}
              <motion.div layout className="ex__rows" transition={L}>
                <Row
                  full={full}
                  L={L}
                  textIn={textIn}
                  onClick={() => !full && setStage("full")}
                  a={{ key: "existing", icon: <RefreshCw {...icon} />, title: "Add Existing", sub: "Add an existing wallet by importing or restoring." }}
                  b={{ key: "import", icon: <ArrowDown {...icon} />, title: "Import", sub: "Add a wallet you have with its recovery phrase." }}
                />
                <Row
                  full={full}
                  L={L}
                  textIn={textIn}
                  a={{ key: "create", icon: <Plus {...icon} />, title: "Create New", sub: "Create a fresh address with no previous history." }}
                  b={{ key: "restore", icon: <Cloud {...icon} />, title: "Restore", sub: "Recover a wallet stored in your cloud backup." }}
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </LayoutGroup>
    </Phone>
  );
}

type RowContent = { key: string; icon: ReactNode; title: string; sub: string };

/** A kept container: it moves and resizes with the surface; its icon swaps in place and its text is
 *  replaced in the same cell (both states overlap in one grid cell, never side by side). */
function Row({ full, L, textIn, onClick, a, b }: {
  full: boolean;
  L: { layout: Transition };
  textIn: (share: number) => ComponentProps<typeof motion.span>;
  onClick?: () => void;
  a: RowContent;
  b: RowContent;
}) {
  const c = full ? b : a;
  return (
    <motion.button layout className="ex__row" transition={L} style={{ borderRadius: 22 }} onClick={onClick} aria-label={c.title}>
      <motion.span layout className="ex__row-icon" transition={L} style={{ borderRadius: 999 }}>
        <SwapIcon state={c.key}>{c.icon}</SwapIcon>
      </motion.span>
      <motion.span layout="position" className="ex__row-text ex__swap" transition={L}>
        <AnimatePresence initial={false}>
          <motion.span key={c.key} className="ex__swap-item" {...textIn(0.35)}>
            <span className="ex__row-title">{c.title}</span>
            <span className="ex__row-sub">{c.sub}</span>
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </motion.button>
  );
}

// ---------- exercise 4: one static screen, no second state
//
// The brief was a single frame: a sheet that offers to connect tools, with a row of app icons on
// top, a short list with Connect chips and one button. With no second state to morph into, the
// first job is direction: what kind of motion this screen needs at all.
// Direction: the sheet is a transition (it arrives from its edge, nothing morphs). The screen has
// one hero, the icon row, so the life goes there; everything else stays quiet and only answers taps.
// The audit (every element, and what happens to it):
// - The sheet: arrives from the bottom edge at sheet speed, leaves the same way; the dim follows it.
// - Heading, description, list, button: ride in with the sheet. No entrance of their own: the sheet
//   already moves, and a second motion inside it would animate the arrival twice.
// - The icon row: the hero. It arrives once the sheet lands, from the middle outward. Then it
//   loops: every few seconds it steps along. One value (the position in the row) drives every
//   icon's place, size, blur and opacity, so they move as one; an icon leaving one end is fully
//   faded before it comes back at the other. Reduced motion: it does not step on its own.
// - Connect chip: a state change with a wait. The label swaps in place (Connect, Connecting,
//   Connected) and the chip fills. A tap while it is connecting cancels; a tap when connected
//   disconnects. The icon row glides to the tapped app (the cause is the tap, so the answer starts
//   at once, before the wait is over), and a check lands on the row's tile when it is connected.
// - The bottom button: its label and fill change once something is connected (Continue); it then
//   closes the sheet.
// - Close and the grabber: close leaves with the sheet; the grabber is static (no drag here).
const TOOLS = [
  { id: "mail", name: "Mail", Icon: Mail },
  { id: "files", name: "Files", Icon: Folder },
  { id: "notes", name: "Notes", Icon: NotebookText },
  { id: "calendar", name: "Calendar", Icon: Calendar },
  { id: "code", name: "Code", Icon: GitBranch },
  { id: "chat", name: "Chat", Icon: MessageSquare },
  { id: "tasks", name: "Tasks", Icon: ListChecks },
];
const LISTED = 3; // the first three are offered in the list
const N = TOOLS.length;
/** Signed distance from the middle of the row, wrapped so the far ends meet out of sight. */
const wrap = (d: number) => ((((d + N / 2) % N) + N) % N) - N / 2;
const lerp = (d: number, stops: number[]) => {
  const a = Math.min(Math.abs(d), stops.length - 1);
  const i = Math.min(Math.floor(a), stops.length - 2);
  return stops[i] + (stops[i + 1] - stops[i]) * (a - i);
};

function HeroIcon({ i, center, enterDelay }: { i: number; center: MotionValue<number>; enterDelay: number }) {
  const p = usePersonality();
  const d = useTransform(center, (c) => wrap(i - c));
  const x = useTransform(d, (v) => v * 88);
  const y = useTransform(d, (v) => v * v * 7); // an arc: the further out, the lower
  const scale = useTransform(d, (v) => lerp(v, [1, 0.84, 0.7, 0.6]));
  const opacity = useTransform(d, (v) => lerp(v, [1, 1, 0.5, 0]));
  const filter = useTransform(d, (v) => `blur(${lerp(v, [0, 1.5, 4, 6]).toFixed(2)}px)`);
  const { Icon } = TOOLS[i];
  return (
    <motion.span className="ex4__hero-slot" style={{ x, y, scale, opacity, filter }}>
      <motion.span
        className="ex4__hero-tile"
        initial={{ opacity: 0, scale: p.enterScale - 0.12 }}
        animate={{ opacity: 1, scale: 1, transition: { scale: { ...p.spring("medium"), delay: enterDelay }, opacity: { ...p.tween(200), delay: enterDelay } } }}
      >
        <Icon {...icon} />
      </motion.span>
    </motion.span>
  );
}

type Link = "idle" | "busy" | "on";

function ConnectorsSheet() {
  const p = usePersonality();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(true);
  const [links, setLinks] = useState<Record<string, Link>>({});
  const [pos, setPos] = useState(2); // which icon is in the middle; unbounded, so it always takes the short way
  const center = useMotionValue(2);
  const timers = useRef<Record<string, number>>({});
  const SHEET_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];
  const move: Transition = p.name === "playful" ? p.spring("large") : { duration: p.ms(460) / 1000, ease: SHEET_EASE };
  const total = p.name === "playful" ? springSeconds(move) : p.ms(460) / 1000;
  const any = Object.values(links).some((l) => l === "on");

  // the row glides to its new middle from wherever it is; one value moves every icon
  useEffect(() => {
    const a = animate(center, pos, p.spring("large"));
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos]);
  // the loop: step along every few seconds; any change of the middle restarts the wait
  useEffect(() => {
    if (!open || reduced) return;
    const t = window.setTimeout(() => setPos((v) => v + 1), 2600 / p.speed);
    return () => window.clearTimeout(t);
  }, [open, pos, reduced, p.speed]);
  useEffect(() => () => Object.values(timers.current).forEach((t) => window.clearTimeout(t)), []);

  const show = () => { center.jump(pos); setOpen(true); };
  const tap = (id: string, i: number) => {
    window.clearTimeout(timers.current[id]);
    const now = links[id] ?? "idle";
    if (now !== "idle") { setLinks((l) => ({ ...l, [id]: "idle" })); return; }
    setLinks((l) => ({ ...l, [id]: "busy" }));
    setPos((v) => v + Math.round(wrap(i - v)));
    timers.current[id] = window.setTimeout(() => setLinks((l) => (l[id] === "busy" ? { ...l, [id]: "on" } : l)), 1100 / p.speed);
  };

  return (
    <Phone className="ex__screen">
      <div className="ex__base">
        <motion.button className="ex__open" onClick={show} initial={false} animate={{ opacity: open ? 0 : 1 }} transition={p.tween(200)}>Add tools</motion.button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            key="dim"
            className="ex__dim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: p.ms(460) / 1000, ease: SHEET_EASE } }}
            exit={{ opacity: 0, transition: { duration: p.ms(420) / 1000, ease: SHEET_EASE } }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.div
            key="sheet"
            className="ex4"
            role="dialog"
            aria-label="Bring your tools"
            initial={{ y: "110%" }}
            animate={{ y: 0, transition: move }}
            exit={{ y: "110%", pointerEvents: "none", transition: { duration: p.ms(420) / 1000, ease: SHEET_EASE, pointerEvents: { duration: 0 } } }}
          >
            <span className="ex4__grab" aria-hidden="true" />
            <button className="ex__round ex4__close" aria-label="Close" onClick={() => setOpen(false)}><X {...icon} /></button>
            <div className="ex4__hero" aria-hidden="true">
              {TOOLS.map((t, i) => (
                <HeroIcon key={t.id} i={i} center={center} enterDelay={total * 0.6 + p.delay(p.stagger) * Math.abs(wrap(i - pos))} />
              ))}
            </div>
            <h2 className="ex4__title">Bring your tools to chat</h2>
            <p className="ex4__desc">Search, draft and pull context from your apps without leaving the conversation.</p>
            <ul className="ex4__list">
              {TOOLS.slice(0, LISTED).map(({ id, name, Icon }, i) => {
                const link = links[id] ?? "idle";
                return (
                  <li key={id} className="ex4__row">
                    <span className="ex4__row-icon">
                      <Icon {...icon} />
                      {/* new, with a cause: the check lands on the tile it belongs to */}
                      <AnimatePresence>
                        {link === "on" && (
                          <motion.span
                            className="ex4__badge"
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1, transition: { scale: p.spring("small"), opacity: p.tween(120) } }}
                            exit={{ opacity: 0, scale: 0.8, transition: p.tween(120) }}
                          >
                            <Check {...icon} />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                    <span className="ex4__row-name">{name}</span>
                    <PressButton variant={link === "on" ? "primary" : "secondary"} className="ex4__chip" onClick={() => tap(id, i)} ariaLabel={`${link === "on" ? "Disconnect" : link === "busy" ? "Cancel connecting" : "Connect"} ${name}`}>
                      <SwapWord word={link === "on" ? "Connected" : link === "busy" ? "Connecting" : "Connect"} blur={false} />
                    </PressButton>
                  </li>
                );
              })}
            </ul>
            <PressButton variant={any ? "primary" : "secondary"} className="ex4__cta" onClick={() => any && setOpen(false)}>
              <SwapWord word={any ? "Continue" : "Add connectors"} blur={false} />
            </PressButton>
          </motion.div>
        )}
      </AnimatePresence>
    </Phone>
  );
}
