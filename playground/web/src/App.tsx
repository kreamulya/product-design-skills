// Playground: top tabs. Core (why motion has a personality, and the four moods side by side)
// and Showcase: one scrolling page of live UI, Foundations (how single elements move) then Templates
// (product moments on a phone, built from those foundations), with a side nav over both. Mood and
// speed live in the top bar. Test reduced motion with the OS setting (macOS: System Settings >
// Accessibility > Display > Reduce motion).

import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, animate, cubicBezier, motion, useMotionValue, usePresence, useTransform, type MotionValue, type Transition } from "motion/react";
import { ChevronDown } from "lucide-react";
import { Core, CORE_NAV } from "./Core";
import { FOUNDATION_TILES, Gallery, RevealProvider, Reveal, MoodMenu, PersonalityContext, PillTabs, SpeedContext, SpeedToggle, usePersonality, type Personality } from "./Foundations";
import { TEMPLATE_TILES } from "./Templates";

// The repository link in the top bar: the GitHub mark and the star count, nothing else. The count is read once per load from
// GitHub's public API; until it arrives, and if it never does, the link shows without a number
// and keeps its width reserved, so nothing in the bar shifts when the number fades in.
const REPO = "kreamulya/product-design-skills";
const compact = (n: number) => (n < 1000 ? String(n) : `${(n / 1000).toFixed(n < 10000 ? 1 : 0).replace(/\.0$/, "")}k`);
function GitHubStars() {
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    const ctl = new AbortController();
    fetch(`https://api.github.com/repos/${REPO}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { stargazers_count?: number } | null) => { if (typeof d?.stargazers_count === "number") setStars(d.stargazers_count); })
      .catch(() => {});
    return () => ctl.abort();
  }, []);
  return (
    <a className="fd__btn fd__btn--ghost pg__ctl pg__gh" href={`https://github.com/${REPO}`} target="_blank" rel="noreferrer" aria-label={stars === null ? "Star on GitHub" : `Star on GitHub, ${stars} stars`}>
      <svg className="pg__gh-mark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
      <span className={`pg__ctl-val pg__gh-count${stars === null ? "" : " is-in"}`}>{stars === null ? "0" : compact(stars)}</span>
    </a>
  );
}
import { Exercise } from "./Exercise";

type Tab = "core" | "showcase" | "playground";
type Section = string;
type NavGroup = { id: Section; label: string; tiles: string[] };
const TABS = ["core", "showcase", "playground"] as const;
const TAB_LABELS: Record<Tab, string> = { core: "Core", showcase: "Showcase", playground: "Playground" };
const SECTIONS: NavGroup[] = [
  { id: "foundations", label: "Foundations", tiles: FOUNDATION_TILES.map((t) => t.title) },
  { id: "templates", label: "Templates", tiles: TEMPLATE_TILES.map((t) => t.title) },
];
const keyOf = (s: Section, title: string) => `${s}/${title}`;
const readTab = (): Tab => {
  const h = location.hash.slice(1);
  if (h === "playground") return "playground";
  return ["showcase", "foundations", "templates"].includes(h) ? "showcase" : "core";
};

export function App() {
  const [view, setView] = useState<Tab>(readTab);
  useEffect(() => {
    if (location.hash.slice(1) !== "templates") location.hash = view;
  }, [view]);

  const [mood, setMood] = useState<Personality>("balanced");
  const [speed, setSpeed] = useState(1);
  const p = usePersonality(); // the docs and the navigation always move in the Balanced mood

  // Switching tabs: the pill moves at once (state on the click); the old page only fades out, fast
  // (110 ms), then the new one mounts and reveals through the reveal queue. Spam-safe: only the
  // latest click switches.
  const [target, setTarget] = useState<Tab>(view);
  const shell = useRef<HTMLDivElement>(null);
  const shellOpacity = useMotionValue(1);
  const want = useRef<Tab>(view);
  const go = (v: Tab) => {
    setTarget(v);
    want.current = v;
    // a motion value, not an element animation: the element animation never showed its fade
    // (the old page stayed fully visible, then vanished in one frame)
    if (v === view) {
      animate(shellOpacity, 1, p.tween(110));
      return;
    }
    animate(shellOpacity, 0, { ...p.tween(110), onComplete: () => { if (want.current === v) setView(v); } });
  };
  useEffect(() => { shellOpacity.jump(1); }, [view]);

  // Side nav: one highlight marks the tile in view and glides as you scroll or click.
  const [spot, setSpot] = useState<string | null>(null);
  const lock = useRef(0);
  const scroller = () => shell.current?.querySelector<HTMLElement>(".fd, .core") ?? null;
  const offsetOf = (c: HTMLElement, el: HTMLElement) => el.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop - 24;
  const jump = (section: Section, title: string) => {
    const k = keyOf(section, title);
    setSpot(k);
    const c = scroller();
    const el = c?.querySelector<HTMLElement>(`[data-tile="${k}"]`);
    if (!c || !el) return;
    lock.current = performance.now() + 1500; // the spy waits until the smooth scroll ends, not to mark tiles it passes
    c.scrollTo({ top: offsetOf(c, el), behavior: "smooth" });
  };

  useLayoutEffect(() => {
    if (shell.current) shell.current.style.opacity = "1";
    const c = scroller();
    if (!c) return;
    // an old #templates link lands on the Templates section
    if (location.hash.slice(1) === "templates") {
      const h = c.querySelector<HTMLElement>('[data-section="templates"]');
      if (h) c.scrollTop = offsetOf(c, h);
      location.hash = "showcase";
    }
    // which tile is in view: the first row still on screen; inside a row keep the one already marked
    const spy = () => {
      if (performance.now() < lock.current) return;
      const tiles = [...c.querySelectorAll<HTMLElement>("[data-tile]")];
      if (!tiles.length) return;
      // the first row whose tile still shows a good part of itself below the top edge
      const top = c.getBoundingClientRect().top + 160;
      const atEnd = c.scrollTop + c.clientHeight >= c.scrollHeight - 2;
      const first = tiles.find((x) => x.getBoundingClientRect().bottom > top) ?? tiles[tiles.length - 1];
      const rowTop = (atEnd ? tiles[tiles.length - 1] : first).getBoundingClientRect().top;
      const row = tiles.filter((x) => Math.abs(x.getBoundingClientRect().top - rowTop) < 4);
      setSpot((cur) => (row.some((x) => x.dataset.tile === cur) ? cur : row[0].dataset.tile ?? null));
    };
    spy();
    const onScroll = () => requestAnimationFrame(spy);
    const onEnd = () => {
      lock.current = 0;
      spy();
    };
    c.addEventListener("scroll", onScroll, { passive: true });
    c.addEventListener("scrollend", onEnd);
    return () => {
      c.removeEventListener("scroll", onScroll);
      c.removeEventListener("scrollend", onEnd);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const tab = target;
  return (
    <MotionConfig reducedMotion="user">
      <div className="pg">
        <header className="pg__top">
          <Logo />
          <PillTabs options={TABS} value={tab} onChange={go} labels={TAB_LABELS} id="nav" />
          <div className="pg__controls">
            {/* Core shows all four moods, so it has no mood switch. The switch comes and goes with the
                page: it fades up out of a slight blur and scale, and leaves with a quick fade. */}
            <AnimatePresence initial={false}>
              {view !== "core" && (
                <motion.div
                  key="mood"
                  initial={{ opacity: 0, scale: p.enterScale, filter: `blur(${p.blur / 2}px)` }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: { scale: p.spring("small", 0), opacity: p.tween(200), filter: p.tween(260) }, transitionEnd: { filter: "none" } }}
                  exit={{ opacity: 0, scale: 1 - (1 - p.enterScale) / 2, transition: p.tween(110) }}
                  style={{ originX: 1 }}
                >
                  <MoodMenu value={mood} onChange={setMood} />
                </motion.div>
              )}
            </AnimatePresence>
            <SpeedToggle value={speed} onChange={setSpeed} />
            <GitHubStars />
          </div>
        </header>
        <SpeedContext.Provider value={speed}>
        <main className="pg__main">
          <motion.div key={view} ref={shell} className="pg__shell" style={{ opacity: shellOpacity }}>
            {/* the same side nav on both: the tiles of the Showcase, the sections of the Core article */}
            {view !== "playground" && (
              <RevealProvider>
                <Reveal as="nav" className={`pg__side${view === "core" ? " pg__side--core" : ""}`}>
                  <SideNav groups={view === "core" ? CORE_NAV : SECTIONS} spot={spot} onTile={jump} />
                </Reveal>
              </RevealProvider>
            )}
            {/* Core text moves in Balanced; the showcase demos take the chosen mood */}
            <PersonalityContext.Provider value={view === "core" ? "balanced" : mood}>
            <RevealProvider>
              <div className="pg__page">
                {view === "core" ? (
                  <Core />
                ) : view === "playground" ? (
                  <MotionConfig reducedMotion="user">
                    <Exercise />
                  </MotionConfig>
                ) : (
                  <MotionConfig reducedMotion="user">
                    <div className="fd">
                      <Gallery id="foundations" title="Foundations" tiles={FOUNDATION_TILES} />
                      <Gallery id="templates" title="Templates" tiles={TEMPLATE_TILES} className="fd--templates" />
                    </div>
                  </MotionConfig>
                )}
              </div>
            </RevealProvider>
            </PersonalityContext.Provider>
          </motion.div>
        </main>
        </SpeedContext.Provider>
      </div>
    </MotionConfig>
  );
}

// The side nav: per group a label that folds and unfolds it (the chevron turns the short way), and
// its tiles indented to the right of a thin guide line. One highlight glides to the tile in view (it
// appears in place the first time) and always sits under the labels. Folding: the groups below slide
// on a layout animation (transforms only) and the list is masked from the bottom on the same spring,
// so what shows is exactly the room that is open: nothing ever overlaps the group still moving.
function SideNav({ groups, spot, onTile }: {
  groups: NavGroup[];
  spot: string | null;
  onTile: (s: Section, title: string) => void;
}) {
  const p = usePersonality("balanced");
  const [shut, setShut] = useState<Record<Section, boolean>>({}); // every group starts open
  const open = (id: Section) => !shut[id];
  const move = p.spring("medium", 0);
  return (
    <motion.div className="side__scroll" layoutScroll>
      <LayoutGroup id="side">
        {groups.map((s) => (
          <motion.div key={s.id} layout="position" transition={move} className="side__group">
            <button
              className="side__label"
              aria-expanded={open(s.id)}
              onClick={() => setShut((o) => ({ ...o, [s.id]: !o[s.id] }))}
            >
              {s.label}
              <motion.span className="side__chev" animate={{ rotate: open(s.id) ? 0 : -90 }} transition={p.spring("small", 0)}>
                <ChevronDown size={14} strokeWidth={2} />
              </motion.span>
            </button>
            <AnimatePresence initial={false} mode="popLayout">
              {open(s.id) && (
                <FoldList key="list" spring={move}>
                  {s.tiles.map((t) => {
                    const on = keyOf(s.id, t) === spot;
                    return (
                      <button key={t} className={`side__item${on ? " is-active" : ""}`} onClick={() => onTile(s.id, t)}>
                        {on && <motion.span layoutId="side-pill" className="side__pill" transition={p.spring("medium", Math.min(p.bounce("medium"), 0.15))} />}
                        <span className="side__text">{t}</span>
                      </button>
                    );
                  })}
                </FoldList>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </LayoutGroup>
    </motion.div>
  );
}

// A folding list, hidden by a mask whose bottom edge is a soft gradient. One value (0 closed, 1 open)
// moves the edge on the same spring as the groups below, so the list shows exactly the room that is
// open and items slide into the fade instead of blinking out. No opacity on the whole list: it would
// empty the box before the box has closed. Interruptible: folding again mid-way turns the same value.
const EDGE = 28; // px of soft edge
const FoldList = forwardRef<HTMLDivElement, { spring: Transition; children: ReactNode }>(function FoldList({ spring, children }, ref) {
  const [present, safeToRemove] = usePresence();
  const v = useMotionValue(0);
  const mask = useTransform(v, (x) => `linear-gradient(to bottom, #000 calc(${x * 100}% + ${x * EDGE - EDGE}px), transparent calc(${x * 100}% + ${x * EDGE}px))`);
  useEffect(() => {
    const a = animate(v, present ? 1 : 0, spring);
    if (!present) a.then(() => safeToRemove?.());
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [present]);
  return (
    <motion.div ref={ref} className="side__list" style={{ maskImage: mask, WebkitMaskImage: mask }}>
      {children}
    </motion.div>
  );
});

// The header's logo. The page opens on the full Zipzap logo (the bolt and the word, at the logo's
// own spacing) with the skill's name after it on the same baseline. A moment later the word leaves
// the way a replaced heading does in the kit (RollingWord): its letters go one after another, each
// rising a little with a fade and a blur, the last letter first, so the gap opens next to the name.
// The name follows them to the bolt on the follow spring, a beat behind, so it never runs over a
// letter that is still visible. Nothing is masked or clipped. Once per load.
// The word as six letters (drawn in the logo's own coordinates, 36.6 units tall), so each can move.
const LOGO_LETTERS = [
  { x: 28.642, w: 20.358, d: "M32.69 27.12V23.41L40.64 13.33H32.87V8.4H48.06V12.11L40.14 22.19H48.24V27.12Z" },
  { x: 49.0, w: 8.5, d: "M55.87 27.12H50.47V8.4H55.87ZM50.76 6.13Q49.82 5.2 49.82 3.76Q49.82 2.32 50.76 1.38Q51.77 0.45 53.17 0.45Q54.61 0.45 55.55 1.38Q56.52 2.28 56.52 3.76Q56.52 5.23 55.55 6.13Q54.61 7.07 53.17 7.07Q51.77 7.07 50.76 6.13Z" },
  { x: 57.5, w: 21.3, d: "M63.93 35.22H58.53V8.4H63.93V9.66Q66.17 7.93 69.08 7.93Q72.86 7.93 75.42 10.74Q77.97 13.59 77.97 17.76Q77.97 21.9 75.42 24.78Q72.86 27.59 69.08 27.59Q66.24 27.59 63.93 25.86ZM68.18 13.26Q66.42 13.26 65.21 14.56Q64.01 15.85 64.01 17.8Q64.01 19.67 65.21 20.97Q66.42 22.26 68.18 22.26Q69.91 22.26 71.1 20.97Q72.32 19.71 72.32 17.8Q72.32 15.85 71.12 14.56Q69.91 13.26 68.18 13.26Z" },
  { x: 78.8, w: 17.15, d: "M79.56 27.12V23.41L87.51 13.33H79.74V8.4H94.93V12.11L87.01 22.19H95.11V27.12Z" },
  { x: 95.95, w: 21.55, d: "M96.77 17.76Q96.77 13.51 99.29 10.74Q101.81 7.93 105.62 7.93Q108.5 7.93 110.81 9.66V8.4H116.17V27.12H110.81V25.83Q108.57 27.59 105.62 27.59Q101.81 27.59 99.29 24.78Q96.77 21.94 96.77 17.76ZM106.56 13.26Q104.79 13.26 103.59 14.56Q102.38 15.85 102.38 17.73Q102.38 19.67 103.59 20.97Q104.79 22.26 106.56 22.26Q108.29 22.26 109.51 20.97Q110.73 19.67 110.73 17.73Q110.73 15.82 109.51 14.56Q108.29 13.26 106.56 13.26Z" },
  { x: 117.5, w: 21.672, d: "M124.23 35.22H118.83V8.4H124.23V9.66Q126.47 7.93 129.38 7.93Q133.16 7.93 135.72 10.74Q138.27 13.59 138.27 17.76Q138.27 21.9 135.72 24.78Q133.16 27.59 129.38 27.59Q126.54 27.59 124.23 25.86ZM128.48 13.26Q126.72 13.26 125.51 14.56Q124.31 15.85 124.31 17.8Q124.31 19.67 125.51 20.97Q126.72 22.26 128.48 22.26Q130.21 22.26 131.4 20.97Q132.62 19.71 132.62 17.8Q132.62 15.85 131.42 14.56Q130.21 13.26 128.48 13.26Z" },
];
const LOGO_K = 22.44 / 36.6; // logo units to px at the header's size
const WORD_W = 67.8;
/** One letter of the word. Its whole exit is read from the shared clock (ms since the word began to
 *  leave), so a re-render of the header mid-way can never restart it or leave it half done. */
function LogoLetter({ l, clock, at, travel, blur, ease }: { l: (typeof LOGO_LETTERS)[number]; clock: MotionValue<number>; at: number; travel: number; blur: number; ease: (v: number) => number }) {
  const k = useTransform(clock, (ms) => ease(Math.min(1, Math.max(0, (ms - at) / LETTER_MS))));
  const y = useTransform(k, (v) => -travel * v);
  const opacity = useTransform(k, (v) => 1 - v);
  const filter = useTransform(k, (v) => `blur(${(blur * v).toFixed(2)}px)`);
  return (
    <motion.svg viewBox={`${l.x} 0 ${l.w} 36.6`} style={{ width: l.w * LOGO_K, y, opacity, filter }}>
      <path d={l.d} />
    </motion.svg>
  );
}
const LETTER_MS = 180; // the kit's text exit
function Logo() {
  const p = usePersonality();
  const travel = Math.round(22 * p.textTravel * 0.045); // in proportion to the type size, like any text
  const step = p.stagger * 0.5; // ms between letters
  const last = LOGO_LETTERS.length - 1;
  const clock = useMotionValue(0);
  const [ease] = useState(() => cubicBezier(...(p.easeOut as [number, number, number, number])));
  const width = useMotionValue(WORD_W);
  useEffect(() => {
    const runs: { stop: () => void }[] = [];
    const total = step * last + LETTER_MS;
    const timer = window.setTimeout(() => {
      runs.push(animate(clock, total, { duration: p.ms(total) / 1000, ease: "linear" }));
      runs.push(animate(width, 0, { ...p.follow("medium"), delay: p.delay(step * 2) }));
    }, 1600);
    return () => { window.clearTimeout(timer); runs.forEach((r) => r.stop()); };
    // once per load: later changes of mood or speed must not replay it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <span className="pg__logo" role="img" aria-label="Zipzap motion skill">
      <svg className="pg__logo-mark" viewBox="0 0 28.642 35.884" aria-hidden><path d="M0 14.298V28.853L19.15 14.298V0Z" /><path d="M9.492 21.329V35.884L28.642 7.031Z" /></svg>
      <motion.span className="pg__logo-word" aria-hidden style={{ width }}>
        <span className="pg__logo-letters">
          {LOGO_LETTERS.map((l, i) => <LogoLetter key={i} l={l} clock={clock} at={step * (last - i)} travel={travel} blur={p.blur * 0.3} ease={ease} />)}
        </span>
      </motion.span>
      <span className="pg__logo-name" aria-hidden>/motion-skill</span>
    </span>
  );
}
