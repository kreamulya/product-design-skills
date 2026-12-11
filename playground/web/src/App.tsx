// Playground: top tabs. Core (why motion has a personality, and the four moods side by side)
// and Showcase: one scrolling page of live UI, Foundations (how single elements move) then Templates
// (product moments on a phone, built from those foundations), with a side nav over both. Mood lives
// in the top bar; speed is set per tile, inside the tile, on hover. Test reduced motion with the OS setting (macOS: System Settings >
// Accessibility > Display > Reduce motion).

import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, animate, cubicBezier, motion, useMotionValue, usePresence, useTransform, type MotionValue, type Transition } from "motion/react";
import { ChevronDown } from "lucide-react";
import { Core, CORE_NAV } from "./Core";
import { FOUNDATION_TILES, Gallery, RevealProvider, Reveal, MoodMenu, PersonalityContext, PillTabs, usePersonality, type Personality } from "./Foundations";
import { TEMPLATE_TILES } from "./Templates";

// The repository link in the top bar, the page's main call to action: a black button with the GitHub mark and the star count, nothing else. The count is read once per load from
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
    <a className="fd__btn fd__btn--primary pg__ctl pg__gh" href={`https://github.com/${REPO}`} target="_blank" rel="noreferrer" aria-label={stars === null ? "Star on GitHub" : `Star on GitHub, ${stars} stars`}>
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
            <GitHubStars />
          </div>
        </header>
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

// The logo: "zipzap skills", every glyph a curve taken from the final logo in the design file (184 x 32
// units: the bolt, the word "zipzap", the word "skills"; no font is used). The page opens on the
// full logo. A moment later the word "zipzap" leaves the way a replaced heading does in the kit
// (RollingWord): its letters go one after another, each rising a little with a fade and a blur, the
// last letter first, so the gap opens next to "skills". "skills" follows them to the bolt on the
// follow spring, a beat behind, so it never runs over a letter that is still visible. Nothing is
// masked or clipped. Once per load. After that the logo is a link to the Zipzap site: pointing at it
// (or focusing it) brings the word back, the same motion reversed, and it leaves again when the
// pointer does.
const LOGO_BOLT = "M20.9222 12.7082L29.5376 6.35371L12.3068 32V19.1777L3.69141 25.6463V12.7098L20.9222 0V12.7082Z";
// The word as six letters, each in its own slice of the logo's coordinates, so each can move.
const LOGO_LETTERS = [
  { x: 33, w: 14.47, d: "M34.864 24V21.12L40.976 13.376H34.992V9.6H46.672V12.448L40.592 20.224H46.832V24H34.864Z" },
  { x: 47.47, w: 6.55, d: "M52.7435 24H48.5835V9.6H52.7435V24ZM50.6635 7.52C49.8955 7.52 49.2768 7.28533 48.8075 6.816C48.3382 6.34667 48.1035 5.728 48.1035 4.96C48.1035 4.21333 48.3382 3.60533 48.8075 3.136C49.2982 2.64533 49.9168 2.4 50.6635 2.4C51.3888 2.4 51.9968 2.64533 52.4875 3.136C52.9782 3.62667 53.2235 4.23467 53.2235 4.96C53.2235 5.70667 52.9782 6.32533 52.4875 6.816C52.0182 7.28533 51.4102 7.52 50.6635 7.52Z" },
  { x: 54.02, w: 16.24, d: "M58.954 31.2H54.826V9.6H58.954V10.56C60.106 9.664 61.4287 9.216 62.922 9.216C64.842 9.216 66.4633 9.94133 67.786 11.392C69.1087 12.8427 69.77 14.6453 69.77 16.8C69.77 18.9547 69.1087 20.7573 67.786 22.208C66.4847 23.6373 64.8633 24.352 62.922 24.352C61.4287 24.352 60.106 23.904 58.954 23.008V31.2ZM62.218 13.312C61.3433 13.312 60.586 13.6533 59.946 14.336C59.3273 15.0187 59.018 15.8507 59.018 16.832C59.018 17.792 59.3273 18.6027 59.946 19.264C60.586 19.9253 61.3433 20.256 62.218 20.256C63.114 20.256 63.8713 19.9253 64.49 19.264C65.1087 18.6027 65.418 17.792 65.418 16.832C65.418 15.8507 65.1087 15.0187 64.49 14.336C63.8713 13.6533 63.114 13.312 62.218 13.312Z" },
  { x: 70.26, w: 12.95, d: "M70.7477 24V21.12L76.8598 13.376H70.8758V9.6H82.5558V12.448L76.4757 20.224H82.7158V24H70.7477Z" },
  { x: 83.21, w: 16.47, d: "M90.5228 9.216C92.0161 9.216 93.3388 9.664 94.4908 10.56V9.6H98.6188V24H94.4908V23.008C93.3388 23.904 92.0161 24.352 90.5228 24.352C88.5814 24.352 86.9601 23.6373 85.6588 22.208C84.3574 20.7787 83.7068 18.976 83.7068 16.8C83.7068 14.624 84.3574 12.8213 85.6588 11.392C86.9814 9.94133 88.6028 9.216 90.5228 9.216ZM88.0268 16.768C88.0268 17.7493 88.3361 18.5813 88.9548 19.264C89.5734 19.9253 90.3307 20.256 91.2268 20.256C92.1228 20.256 92.8801 19.9253 93.4988 19.264C94.1174 18.5813 94.4268 17.7493 94.4268 16.768C94.4268 15.808 94.1174 14.9973 93.4988 14.336C92.8801 13.6533 92.1228 13.312 91.2268 13.312C90.3307 13.312 89.5734 13.6533 88.9548 14.336C88.3361 14.9973 88.0268 15.808 88.0268 16.768Z" },
  { x: 99.68, w: 20.12, d: "M104.869 31.2H100.741V9.6H104.869V10.56C106.021 9.664 107.344 9.216 108.837 9.216C110.757 9.216 112.378 9.94133 113.701 11.392C115.024 12.8427 115.685 14.6453 115.685 16.8C115.685 18.9547 115.024 20.7573 113.701 22.208C112.4 23.6373 110.778 24.352 108.837 24.352C107.344 24.352 106.021 23.904 104.869 23.008V31.2ZM108.133 13.312C107.258 13.312 106.501 13.6533 105.861 14.336C105.242 15.0187 104.933 15.8507 104.933 16.832C104.933 17.792 105.242 18.6027 105.861 19.264C106.501 19.9253 107.258 20.256 108.133 20.256C109.029 20.256 109.786 19.9253 110.405 19.264C111.024 18.6027 111.333 17.792 111.333 16.832C111.333 15.8507 111.024 15.0187 110.405 14.336C109.786 13.6533 109.029 13.312 108.133 13.312Z" },
];
const LOGO_SKILLS = "M135.835 13.152L132.027 13.792C131.771 12.9813 131.056 12.576 129.882 12.576C128.773 12.576 128.219 12.8853 128.219 13.504C128.219 13.888 128.603 14.208 129.37 14.464L131.931 15.296C133.403 15.7653 134.459 16.352 135.099 17.056C135.739 17.7387 136.059 18.624 136.059 19.712C136.059 21.2053 135.525 22.3573 134.459 23.168C133.392 23.9573 131.941 24.352 130.107 24.352C128.314 24.352 126.885 23.9787 125.819 23.232C124.752 22.4853 124.123 21.4293 123.931 20.064L127.739 19.52C127.952 20.48 128.773 20.96 130.202 20.96C130.757 20.96 131.205 20.864 131.547 20.672C131.909 20.48 132.09 20.224 132.09 19.904C132.09 19.4347 131.611 19.0613 130.651 18.784L128.027 18.016C126.683 17.632 125.712 17.12 125.115 16.48C124.517 15.8187 124.219 14.944 124.219 13.856C124.219 12.32 124.741 11.168 125.786 10.4C126.832 9.61067 128.251 9.216 130.043 9.216C131.707 9.216 133.04 9.568 134.043 10.272C135.067 10.9547 135.664 11.9147 135.835 13.152ZM137.594 24V0.799999H141.754V15.232L145.818 9.6H150.746L145.722 16.544L151.226 24H146.266L141.754 17.856V24H137.594ZM156.496 24H152.336V9.6H156.496V24ZM154.416 7.52C153.648 7.52 153.029 7.28533 152.56 6.816C152.091 6.34667 151.856 5.728 151.856 4.96C151.856 4.21333 152.091 3.60533 152.56 3.136C153.051 2.64533 153.669 2.4 154.416 2.4C155.141 2.4 155.749 2.64533 156.24 3.136C156.731 3.62667 156.976 4.23467 156.976 4.96C156.976 5.70667 156.731 6.32533 156.24 6.816C155.771 7.28533 155.163 7.52 154.416 7.52ZM162.739 24H158.579V0.799999H162.739V24ZM168.981 24H164.821V0.799999H168.981V24ZM182.359 13.152L178.551 13.792C178.296 12.9813 177.581 12.576 176.408 12.576C175.298 12.576 174.743 12.8853 174.743 13.504C174.743 13.888 175.128 14.208 175.896 14.464L178.456 15.296C179.928 15.7653 180.984 16.352 181.624 17.056C182.264 17.7387 182.584 18.624 182.584 19.712C182.584 21.2053 182.05 22.3573 180.984 23.168C179.917 23.9573 178.466 24.352 176.632 24.352C174.84 24.352 173.41 23.9787 172.344 23.232C171.277 22.4853 170.648 21.4293 170.456 20.064L174.264 19.52C174.477 20.48 175.298 20.96 176.728 20.96C177.282 20.96 177.73 20.864 178.072 20.672C178.434 20.48 178.616 20.224 178.616 19.904C178.616 19.4347 178.135 19.0613 177.176 18.784L174.551 18.016C173.208 17.632 172.237 17.12 171.64 16.48C171.042 15.8187 170.743 14.944 170.743 13.856C170.743 12.32 171.266 11.168 172.312 10.4C173.357 9.61067 174.775 9.216 176.568 9.216C178.232 9.216 179.565 9.568 180.568 10.272C181.592 10.9547 182.189 11.9147 182.359 13.152Z";
const LOGO_K = 22 / 32; // logo units to px at the header's size
const WORD_W = (119.8 - 33) * LOGO_K; // the room the word takes, up to the middle of the space before "skills"
/** One letter of the word. Its whole exit is read from the shared clock (ms since the word began to
 *  leave), so a re-render of the header mid-way can never restart it or leave it half done. */
function LogoLetter({ l, clock, at, travel, blur, ease }: { l: (typeof LOGO_LETTERS)[number]; clock: MotionValue<number>; at: number; travel: number; blur: number; ease: (v: number) => number }) {
  const k = useTransform(clock, (ms) => ease(Math.min(1, Math.max(0, (ms - at) / LETTER_MS))));
  const y = useTransform(k, (v) => -travel * v);
  const opacity = useTransform(k, (v) => 1 - v);
  const filter = useTransform(k, (v) => `blur(${(blur * v).toFixed(2)}px)`);
  return (
    <motion.svg viewBox={`${l.x} 0 ${l.w} 32`} style={{ width: l.w * LOGO_K, y, opacity, filter }}>
      <path d={l.d} />
    </motion.svg>
  );
}
const LETTER_MS = 180; // the kit's text exit
const HOME = "https://zipzap.design";
function Logo() {
  const p = usePersonality();
  const travel = Math.round(22 * p.textTravel * 0.045); // in proportion to the type size, like any text
  const step = p.stagger * 0.5; // ms between letters
  const last = LOGO_LETTERS.length - 1;
  const total = step * last + LETTER_MS;
  const clock = useMotionValue(0);
  const [ease] = useState(() => cubicBezier(...(p.easeOut as [number, number, number, number])));
  const width = useMotionValue(WORD_W);
  // One place decides whether the word shows: it does while the pointer or the focus is on the logo,
  // and for the first moment after load. Every change starts from wherever the clock and the width
  // are, so a pointer that comes and goes mid-way just turns the same motion round.
  const over = useRef(false);
  const settled = useRef(false); // the first exit has been due
  const runs = useRef<{ stop: () => void }[]>([]);
  const show = (on: boolean) => {
    runs.current.forEach((r) => r.stop());
    const to = on ? 0 : total;
    const letters = { duration: p.ms(Math.abs(to - clock.get())) / 1000, ease: "linear" as const };
    runs.current = on
      // coming back: the room opens first, the letters arrive into it a beat behind, first letter first
      ? [animate(width, WORD_W, p.follow("medium")), animate(clock, to, { ...letters, delay: p.delay(step * 2) })]
      // leaving: the letters go, last letter first; "skills" follows a beat behind
      : [animate(clock, to, letters), animate(width, 0, { ...p.follow("medium"), delay: p.delay(step * 2) })];
  };
  useEffect(() => {
    const timer = window.setTimeout(() => { settled.current = true; if (!over.current) show(false); }, 1600);
    return () => { window.clearTimeout(timer); runs.current.forEach((r) => r.stop()); };
    // once per load: later changes of mood or speed must not replay it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const hover = (on: boolean) => { over.current = on; if (settled.current) show(on); };
  return (
    <a className="pg__logo" href={HOME} target="_blank" rel="noreferrer" aria-label="Zipzap skills: open the Zipzap site"
      onPointerEnter={() => hover(true)} onPointerLeave={() => hover(false)} onFocus={() => hover(true)} onBlur={() => hover(false)}>
      <svg className="pg__logo-mark" viewBox="0 0 33 32" aria-hidden><path d={LOGO_BOLT} /></svg>
      <motion.span className="pg__logo-word" aria-hidden style={{ width }}>
        <span className="pg__logo-letters">
          {LOGO_LETTERS.map((l, i) => <LogoLetter key={i} l={l} clock={clock} at={step * (last - i)} travel={travel} blur={p.blur * 0.3} ease={ease} />)}
        </span>
      </motion.span>
      <svg className="pg__logo-name" viewBox="119.8 0 64.2 32" aria-hidden><path d={LOGO_SKILLS} /></svg>
    </a>
  );
}
