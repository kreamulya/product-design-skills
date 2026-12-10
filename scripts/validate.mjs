#!/usr/bin/env node
// The spec check. Validates every skill (or the ones named) against the library rules.
// Usage: node scripts/validate.mjs [skill-name ...] [--draft] [--online]
//   --draft   missing or placeholder credit is a warning, not an error (for work in progress)
//   --online  also checks that every credit link answers
// Optional, never committed: .client-names.local, one client name per line; any hit is an error.

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { convert } from "./spec-to-code.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = join(ROOT, "skills");
const args = process.argv.slice(2);
const DRAFT = args.includes("--draft");
const ONLINE = args.includes("--online");
const only = args.filter((a) => !a.startsWith("--"));

const MAX_LINES = 200;
const ADAPTATIONS = ["new component, same motion", "same component, new motion", "new context", "combined"];
const MOMENT_SECTIONS = ["Use when / not when", "The lesson", "Spec", "Code", "Reduced motion", "Done when", "Common mistakes", "Example prompts"];
const BASE_FILES = ["spec.json", "pure.css", "react.tsx"];
const LESSON_MIN_WORDS = 40;
const REDUCED = {
  "pure.css": /prefers-reduced-motion/,
  "react.tsx": /useReducedMotion|reducedMotion=/,
  "react-native.tsx": /ReduceMotion\.System/,
};

const clientNames = existsSync(join(ROOT, ".client-names.local"))
  ? readFileSync(join(ROOT, ".client-names.local"), "utf8").split("\n").map((s) => s.trim()).filter(Boolean)
  : [];

function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const data = { metadata: {} };
  let inMeta = false;
  for (const line of m[1].split("\n")) {
    if (!line.trim()) continue;
    const kv = line.match(/^(\s*)([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    const [, indent, key, raw] = kv;
    const value = raw.replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
    if (!indent) {
      inMeta = key === "metadata";
      if (!inMeta) data[key] = value;
    } else if (inMeta) {
      data.metadata[key] = value;
    }
  }
  return { data, bodyStart: m[0].split("\n").length - 1 };
}

async function linkAnswers(url) {
  try {
    const res = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(10000) });
    return res.status < 400;
  } catch {
    return false;
  }
}

async function checkSkill(name) {
  const errors = [];
  const warnings = [];
  const dir = join(SKILLS, name);
  const skillPath = join(dir, "SKILL.md");
  if (!existsSync(skillPath)) return { errors: ["no SKILL.md"], warnings };
  const text = readFileSync(skillPath, "utf8");
  const lines = text.split("\n");
  const fm = parseFrontmatter(text);
  if (!fm) return { errors: ["no frontmatter (--- block at the top)"], warnings };
  const { data } = fm;
  const meta = data.metadata;
  const role = meta.role ?? "moment";

  // Frontmatter
  if (data.name !== name) errors.push(`name "${data.name}" must match the folder "${name}"`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.name ?? "") || (data.name ?? "").length > 64) errors.push("name: lowercase letters, numbers and hyphens, up to 64 characters");
  if (/claude|anthropic/i.test(data.name ?? "")) errors.push('name must not contain "claude" or "anthropic"');
  if (!data.description) errors.push("description is missing");
  else {
    if (data.description.length > 1024) errors.push(`description is ${data.description.length} characters, over 1024`);
    if (/^(I|I'm|You|We|My|Our)\b/.test(data.description)) errors.push("description must be third person");
    if (!/\buse (when|first|for)\b/i.test(data.description)) warnings.push('description should say when to use it ("Use when ...")');
  }
  if (data.license !== "MIT") errors.push("license must be MIT");
  for (const key of ["author", "version", "section", "platforms"]) if (!meta[key]) errors.push(`metadata.${key} is missing`);

  // Credit and adaptation
  const credit = meta["inspired-by"] ?? "";
  const creditProblem = !credit
    ? "metadata.inspired-by is missing"
    : /<|TODO|TBD/i.test(credit) || !/https?:\/\//.test(credit)
      ? `metadata.inspired-by needs a maker name and a real link (now: "${credit}")`
      : null;
  if (role === "moment") {
    if (creditProblem) (DRAFT ? warnings : errors).push(creditProblem);
    if (!ADAPTATIONS.includes(meta.adaptation)) errors.push(`metadata.adaptation must be one of: ${ADAPTATIONS.join(" / ")}`);
    if (!/^Inspired by: /m.test(text)) errors.push('footer "Inspired by: ..." line is missing');
  } else if (role === "foundation" && (credit || /^Inspired by: /m.test(text))) {
    errors.push("foundations name no sources: remove inspired-by and the Inspired by line");
  }
  if (!/^Made by Zipzap/m.test(text)) errors.push('footer "Made by Zipzap" line is missing');
  if (ONLINE && role === "moment" && !creditProblem) {
    for (const url of credit.match(/https?:\/\/[^\s,;]+/g) ?? []) {
      if (!(await linkAnswers(url))) errors.push(`credit link does not answer: ${url}`);
    }
  }

  // Body
  if (lines.length > MAX_LINES) errors.push(`SKILL.md is ${lines.length} lines, over ${MAX_LINES}`);
  if (!/^# .+/m.test(text)) errors.push("no # Title");
  if (role === "moment" && !/^The feel: /m.test(text)) errors.push('no "The feel: ..." line');
  if (/scripts\//.test(text)) errors.push("SKILL.md must not point to scripts/: installs copy only the skill folder");
  if (role === "moment" && /stiffness|damping\s*\d|mass:/i.test(text)) errors.push("springs must be written as duration + bounce, not stiffness/damping");
  if (role === "foundation" && /krehel|kowalski|comeau|rauno|salaja|benji|material design|wwdc/i.test(text)) errors.push("foundations must not name the sources we studied");
  for (const name of clientNames) {
    if (new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text)) errors.push(`client name "${name}" found in SKILL.md`);
  }

  if (role === "foundation") {
    const required = ["Use when / not when", "The lesson", "Rules", ...(name === "motion-foundations" ? [] : ["Personality"]), "Before and after", "Done when", "Common mistakes", "Example prompts"];
    const headings = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
    let last = -1;
    for (const section of required) {
      const at = headings.findIndex((h) => h.startsWith(section));
      if (at === -1) errors.push(`section "## ${section}" is missing`);
      else if (at < last) errors.push(`section "## ${section}" is out of order`);
      else last = at;
    }
    const lesson = text.match(/^## The lesson\n([\s\S]*?)(?=^## )/m)?.[1] ?? "";
    const words = lesson.split(/\s+/).filter(Boolean).length;
    if (words < LESSON_MIN_WORDS) errors.push(`"The lesson" is ${words} words; it needs at least ${LESSON_MIN_WORDS}`);
    if (!/^The idea: /m.test(text)) errors.push('no "The idea: ..." line');
  }

  if (role === "moment") {
    const headings = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
    let last = -1;
    for (const section of MOMENT_SECTIONS) {
      const at = headings.findIndex((h) => h.startsWith(section));
      if (at === -1) errors.push(`section "## ${section}" is missing`);
      else if (at < last) errors.push(`section "## ${section}" is out of order`);
      else last = at;
    }

    const platforms = (meta.platforms ?? "").split(",").map((p) => p.trim());
    for (const p of ["css", "react"]) if (!platforms.includes(p)) errors.push(`metadata.platforms must include "${p}"`);
    const codeFiles = platforms.includes("react-native") ? [...BASE_FILES, "react-native.tsx"] : BASE_FILES;
    if (!platforms.includes("react-native") && existsSync(join(dir, "references/react-native.tsx"))) {
      warnings.push("references/react-native.tsx exists but platforms does not list react-native");
    }

    const lesson = text.match(/^## The lesson\n([\s\S]*?)(?=^## )/m)?.[1] ?? "";
    const words = lesson.split(/\s+/).filter(Boolean).length;
    if (words < LESSON_MIN_WORDS) errors.push(`"The lesson" is ${words} words; it needs at least ${LESSON_MIN_WORDS} saying why the motion works`);

    for (const file of codeFiles) {
      const p = join(dir, "references", file);
      if (!existsSync(p)) { errors.push(`references/${file} is missing`); continue; }
      if (!text.includes(`references/${file}`)) warnings.push(`SKILL.md does not link references/${file}`);
      const code = readFileSync(p, "utf8");
      if (REDUCED[file] && !REDUCED[file].test(code)) errors.push(`references/${file} has no reduced-motion handling`);
      for (const name of clientNames) if (code.toLowerCase().includes(name.toLowerCase())) errors.push(`client name "${name}" found in references/${file}`);
    }

    if (existsSync(join(dir, "references/spec.json"))) {
      try {
        const out = await captureExit(() => convert(dir));
        for (const w of out.warnings) warnings.push(`spec: ${w}`);
      } catch (e) {
        errors.push(`spec: ${e.message}`);
      }
    }
  }
  return { errors, warnings };
}

// convert() calls process.exit on a bad spec; turn that into a thrown error here.
async function captureExit(fn) {
  const exit = process.exit;
  const err = console.error;
  let message = "";
  console.error = (m) => { message = String(m).replace(/^spec-to-code: /, ""); };
  process.exit = () => { throw new Error(message || "spec.json is invalid"); };
  try { return fn(); } finally { process.exit = exit; console.error = err; }
}

const names = only.length ? only : readdirSync(SKILLS).filter((d) => statSync(join(SKILLS, d)).isDirectory()).sort();
let failed = 0;
for (const name of names) {
  const { errors, warnings } = await checkSkill(name);
  const mark = errors.length ? "FAIL" : "ok  ";
  console.log(`${mark} ${name}`);
  for (const e of errors) console.log(`     error: ${e}`);
  for (const w of warnings) console.log(`     warn:  ${w}`);
  if (errors.length) failed++;
}

const section = JSON.parse(readFileSync(join(ROOT, "sections/motion.json"), "utf8"));
const missing = [...section.foundations, ...section.templates].filter((s) => !existsSync(join(SKILLS, s)));
if (!only.length && missing.length) console.log(`\n${missing.length} of ${section.foundations.length + section.templates.length} motion skills not written yet: ${missing.join(", ")}`);

console.log(failed ? `\n${failed} skill(s) failed.` : "\nAll checked skills pass.");
process.exit(failed ? 1 : 0);
