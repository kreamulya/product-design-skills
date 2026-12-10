#!/usr/bin/env node
// Turns a skill's references/spec.json into per-platform values (CSS, Motion, Reanimated 4).
// Usage: node scripts/spec-to-code.mjs skills/<skill-name> [--json]
//
// Springs are written as duration + bounce (the SwiftUI / Motion model).
//   CSS:        sampled into a linear() curve; the CSS duration is the settle time.
//   Motion:     { type: "spring", visualDuration, bounce } passed straight through.
//   Reanimated: withSpring({ duration, dampingRatio: 1 - bounce }). Reanimated 4 treats
//               `duration` as the perceived duration and runs the spring for about 1.5x that,
//               so completion callbacks fire late. Steps are therefore scheduled with
//               withDelay() from the timeline below, never chained on callbacks.

import { readFileSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TOKENS_PATH = join(ROOT, "skills/motion-foundations/references/tokens.json");
const MOMENT_BUDGET_MS = 700;
const STEP_BUDGET_MS = 450;
const REANIMATED_RUNTIME_FACTOR = 1.5;
const ALLOWED_PROPS = new Set(["x", "y", "scale", "scaleX", "scaleY", "rotate", "opacity", "pathLength"]);

function fail(msg) {
  console.error(`spec-to-code: ${msg}`);
  process.exit(1);
}

// Spring position (0 to 1) at time t (seconds), unit mass, SwiftUI parameterisation.
function springAt(t, durationMs, bounce) {
  const w0 = (2 * Math.PI) / (durationMs / 1000);
  const zeta = 1 - bounce;
  if (zeta >= 1) return 1 - (1 + w0 * t) * Math.exp(-w0 * t);
  const wd = w0 * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
}

function springSettleMs(durationMs, bounce, tolerance = 0.002) {
  let lastOutside = 0;
  for (let ms = 0; ms <= durationMs * 6; ms += 1) {
    if (Math.abs(1 - springAt(ms / 1000, durationMs, bounce)) > tolerance) lastOutside = ms;
  }
  return lastOutside + 1;
}

function springToCssLinear(durationMs, bounce, points = 40) {
  const settle = springSettleMs(durationMs, bounce);
  const stops = [];
  for (let i = 0; i <= points; i++) {
    const t = (settle / 1000) * (i / points);
    const v = i === points ? 1 : springAt(t, durationMs, bounce);
    stops.push(+v.toFixed(4));
  }
  return { duration: settle, easing: `linear(${stops.join(", ")})` };
}

const bezier = (p) => `cubic-bezier(${p.join(", ")})`;

function resolveStep(step, tokens, name, personality) {
  if (step.spring) {
    const springs = tokens.personality?.[personality]?.spring;
    if (!springs) fail(`unknown personality "${personality}" (calm, balanced or playful)`);
    const s = typeof step.spring === "string" ? springs[step.spring] : step.spring;
    if (!s) fail(`${name}: unknown spring "${step.spring}" (small, medium or large)`);
    return { kind: "spring", duration: s.duration, bounce: s.bounce, token: typeof step.spring === "string" ? step.spring : null };
  }
  const duration = typeof step.duration === "string" ? tokens.duration[step.duration] : step.duration;
  if (typeof duration !== "number") fail(`${name}: missing or unknown duration "${step.duration}"`);
  const ease = typeof step.ease === "string" ? tokens.ease[step.ease] : step.ease ?? tokens.ease.out;
  if (!Array.isArray(ease) || ease.length !== 4) fail(`${name}: unknown ease "${step.ease}"`);
  return { kind: "tween", duration, ease, durationToken: typeof step.duration === "string" ? step.duration : null, easeToken: typeof step.ease === "string" ? step.ease : null };
}

export function convert(skillDir) {
  const specPath = join(skillDir, "references/spec.json");
  if (!existsSync(specPath)) fail(`no spec at ${specPath}`);
  const tokens = JSON.parse(readFileSync(TOKENS_PATH, "utf8"));
  const spec = JSON.parse(readFileSync(specPath, "utf8"));
  if (!Array.isArray(spec.steps) || spec.steps.length === 0) fail("spec.steps must be a non-empty array");

  const personality = spec.personality ?? "balanced";
  const warnings = [];
  const ends = {}; // per phase: { phase: { target: endMs } }
  const steps = spec.steps.map((step, i) => {
    const name = step.target ?? `step ${i + 1}`;
    const phase = step.phase ?? "enter";
    ends[phase] ??= {};
    for (const prop of Object.keys(step.props ?? {})) {
      if (!ALLOWED_PROPS.has(prop)) warnings.push(`${name}: "${prop}" is not transform or opacity`);
    }
    const m = resolveStep(step, tokens, name, personality);
    let start = 0;
    if (step.after) {
      if (!(step.after in ends[phase])) fail(`${name}: "after" points to "${step.after}", which is not an earlier step in phase "${phase}"`);
      start = ends[phase][step.after];
    }
    start += step.delay ?? 0;
    const stagger = step.stagger ?? 0;
    const count = step.count ?? 1;
    const end = start + m.duration + stagger * (count - 1);
    if (step.loop && !["mirror", "restart"].includes(step.loop)) fail(`${name}: loop must be "mirror" or "restart"`);
    if (!step.loop) {
      ends[phase][name] = end;
      if (m.duration > STEP_BUDGET_MS) warnings.push(`${name}: ${m.duration} ms is over the ${STEP_BUDGET_MS} ms step budget`);
      if (count > 6) warnings.push(`${name}: staggering ${count} items; cap the stagger at about 6`);
    }

    const out = { target: name, phase, props: step.props, start, end: step.loop ? null : end };
    if (step.loop) out.loop = step.loop;
    if (count > 1) Object.assign(out, { stagger, count });
    if (m.kind === "spring") {
      if (step.loop) fail(`${name}: a looping step must use a duration and ease, not a spring`);
      const css = springToCssLinear(m.duration, m.bounce);
      out.motion = { type: "spring", visualDuration: m.duration / 1000, bounce: m.bounce, delay: start / 1000 };
      out.reanimated = {
        call: "withDelay(start, withSpring(to, config))",
        start,
        config: { duration: m.duration, dampingRatio: +(1 - m.bounce).toFixed(3) },
        runsForMs: Math.round(m.duration * REANIMATED_RUNTIME_FACTOR),
      };
      out.css = { duration: css.duration, delay: start, easing: css.easing };
    } else {
      out.motion = { duration: m.duration / 1000, ease: m.ease, delay: start / 1000 };
      out.reanimated = {
        call: step.loop
          ? `withRepeat(withTiming(to, config), -1, ${step.loop === "mirror"})`
          : "withDelay(start, withTiming(to, config))",
        start,
        config: { duration: m.duration, easing: `Easing.bezier(${m.ease.join(", ")})` },
      };
      out.css = { duration: m.duration, delay: start, easing: bezier(m.ease) };
      if (step.loop) {
        out.motion.repeat = "Infinity";
        out.motion.repeatType = step.loop === "mirror" ? "mirror" : "loop";
        out.css.iteration = step.loop === "mirror" ? "infinite alternate" : "infinite";
      }
    }
    if (count > 1) {
      out.motion.staggerChildren = stagger / 1000;
      out.css.staggerVar = `animation-delay: calc(${start}ms + var(--i) * ${stagger}ms)`;
    }
    return out;
  });

  const phases = {};
  for (const s of steps) if (s.end !== null) phases[s.phase] = Math.max(phases[s.phase] ?? 0, s.end);
  for (const [phase, ms] of Object.entries(phases)) {
    if (ms > MOMENT_BUDGET_MS) warnings.push(`phase "${phase}" runs ${ms} ms, over the ${MOMENT_BUDGET_MS} ms budget`);
  }
  const total = Math.max(0, ...Object.values(phases));
  const reducedMotion = spec.reducedMotion ? tokens.reducedMotion?.[spec.reducedMotion] ?? null : null;
  if (!spec.reducedMotion) warnings.push("no reducedMotion set");
  else if (!reducedMotion) warnings.push(`unknown reducedMotion "${spec.reducedMotion}"`);

  return { personality, totalMs: total, phases, steps, reducedMotion, warnings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const dir = process.argv[2];
  if (!dir) fail("usage: node scripts/spec-to-code.mjs skills/<skill-name> [--json]");
  const result = convert(resolve(dir));
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`Personality: ${result.personality}. Phases: ${Object.entries(result.phases).map(([p, ms]) => `${p} ${ms} ms`).join(", ")}\n`);
    console.log("| Step | Phase | Target | Start | End | CSS | Motion | Reanimated |");
    console.log("|---|---|---|---|---|---|---|---|");
    result.steps.forEach((s, i) => {
      const css = s.css.easing.startsWith("linear") ? `${s.css.duration} ms linear(spring)` : `${s.css.duration} ms ${s.css.easing}`;
      const motion = s.motion.type === "spring" ? `spring ${s.motion.visualDuration}s bounce ${s.motion.bounce}` : `${s.motion.duration}s [${s.motion.ease}]`;
      const rn = s.reanimated.config.dampingRatio !== undefined
        ? `withSpring duration ${s.reanimated.config.duration}, dampingRatio ${s.reanimated.config.dampingRatio}`
        : `withTiming ${s.reanimated.config.duration}, ${s.reanimated.config.easing}`;
      const end = s.loop ? `loop (${s.loop})` : s.end + (s.count > 1 ? ` (${s.count} x ${s.stagger} ms stagger)` : "");
      console.log(`| ${i + 1} | ${s.phase} | ${s.target} | ${s.start} | ${end} | ${css} | ${motion} | ${rn} |`);
    });
    if (result.warnings.length) console.log(`\nWarnings:\n- ${result.warnings.join("\n- ")}`);
  }
}
