# Zipzap motion skills

Skills that teach an AI coding agent (Claude, Codex) how product UI should move. They teach the
reasoning, not animation templates: the agent should be able to apply them to a component it has
never seen.

## What is inside

| Skill | What it decides |
|---|---|
| `motion-director` | What kind of motion a screen needs (morph, transition, state change, loop, none), before any numbers. Runs first. |
| `motion-foundations` | Whether something moves at all, the product's motion personality (Calm, Balanced, Playful, Quick), and the rules that hold in every product. |
| `motion-easing` | Which curve. |
| `motion-timing` | How long, and which delays. |
| `motion-springs` | When to use a spring, and its duration and bounce. |
| `motion-interruption` | What happens when the user changes their mind mid-motion. |

All numbers live in `skills/motion-foundations/references/tokens.json`. The other skills point to
that file, so keep the six folders side by side.

Next to the tokens is `kit.tsx` (React, Motion): the base parts as code, so every screen an agent
builds moves the same way. It holds the surface motion for sheets and screens, the entrance of a new
element, the text swap, the icon swap, the press and the loader. The agent copies `kit.tsx` and
`tokens.json` into your project and builds from them instead of writing its own.

## Install

Claude Code, as a plugin (updates come with the repo):

```
/plugin marketplace add kreamulya/product-design-skills
/plugin install product-design-skills@zipzap-product-design-skills
```

Any agent that reads `SKILL.md` folders (Claude Code, Codex, Cursor and others), with the skills CLI:

```bash
npx skills add kreamulya/product-design-skills
```

It asks which agent to install for and whether for this project or for every project. To skip the
questions, name the agent (here Claude Code, into `.claude/skills/` of the current project):

```bash
npx skills add kreamulya/product-design-skills -a claude-code -y
```

Install all six: they point to each other.

By hand: copy the six folders from `skills/` into your agent's skills folder, next to each other.

- Claude Code, for every project: `~/.claude/skills/`
- Claude Code, for one project: `<project>/.claude/skills/`
- Other agents: wherever they read `SKILL.md` folders from.

Then ask for motion as usual ("animate this screen", "this menu feels sluggish"). The agent starts
with `motion-director` and `motion-foundations` and opens the others as needed.

## See it

Live playground with every rule as a working example: https://zipzap-motion-playground.vercel.app

## Status

The six skills above are ready. Skills for single product moments (a sent payment, a bottom sheet, a
toast with undo and others) are planned and not in this repository yet.
