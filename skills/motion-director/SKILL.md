---
name: motion-director
description: The direction pass that runs before any animation is written - reads what was given (one static screen, two states, a flow, or only a description), works out the states that are missing, and decides what kind of motion each change needs (a morph, a transition, an in-place state change, a loop, or nothing), where the one expressive moment is, and what stays quiet. Use first when a user shares a screenshot, a mockup or a single screen and asks to "animate this", "add motion", "make it feel alive", or when it is unclear whether two screens should morph into each other or simply change.
license: MIT
metadata:
  author: Zipzap (zipzap.design)
  version: "1.2"
  section: motion
  role: foundation
  layer: direction
  platforms: "any"
---

# Motion director

The idea: decide what the motion is before deciding how it moves. Direction is a short written brief; curves and durations come after it.

## Use when / not when

- Use: at the start of every motion task, and above all when the input is thin: one static screen, a mockup with no second state, or a request like "animate this". Run it as its own pass (a separate agent, if you work with several) and finish it before any code.
- Not: when the direction is already given (a spec, or a named moment such as "the toast should stack"). Then go to motion-foundations and the skill for that moment.

## The lesson

Most weak motion is not badly tuned, it is the wrong kind: a morph where two screens share nothing, a slide where an object should have stayed in the user's hand, an entrance on something that only needed to answer a tap. Tuning cannot repair that, because the mistake was made before the first number. A director looks at the screen as a moment in a story (where the user came from, what they can do here, what waits, where they go next) and only then asks what should move. People bring one frame far more often than two, so most of this job is reconstructing the states nobody drew, and saying out loud which ones were assumed.

## Rules

### 1. Name the input

Say what you were given: one static screen, two states of one screen, a flow of several screens, or words only. Everything after this depends on it, so write it down.

### 2. Reconstruct the missing states

From a single screen, work out the states it implies, and list them before choosing any motion:

- Before: what opened this (a tap on a button, a navigation, a push from the system) and from where on the screen.
- On it: every control, and what each one changes (a chip that connects, a field that validates, a row that expands).
- Waiting: anything that loads, saves, syncs or thinks.
- After: where the main action leads, and how the screen is dismissed.

Mark each state as given or assumed. If an assumption would change the kind of motion (does this button open a new screen, or grow this card?), ask once; otherwise state it and go on.

### 3. Choose the kind of motion for each change

First ask of each change, before morph or transition: is this a moment of navigation?

- It is navigation if the user tapped to get somewhere: the next step, the next screen, a sheet or modal opening or closing, another tab or view. They want to be there, not to watch a nice animation on the way.
- Navigation is one passage whether it ends up a morph or a transition: at rest within 400 ms of the tap (Calm 450), every surface on the one `surface` token, the hero inside that time, nothing staged for show (numbers: motion-foundations, rule 4).
- Only a change the user did not ask to travel through (a state answering in place, a success moment, a first load) may take longer or be expressive.
- Write "navigation: yes or no" for each change in the brief.

| The change | Kind |
|---|---|
| The same object continues: it passes the morph test (below) | Morph: keep what is shared and move it; only what is new appears |
| The same chart or meter shows other data (a gauge, a ring of pieces, bars, a line) | Morph its marks: every arc, bar and point moves from its old value to its new one on one value. A mark with no partner grows out of, or shrinks into, the end of its neighbour. Never one chart fading out and another fading in |
| A different place or unrelated content | Transition: the old fades out fast, the new reveals once |
| Something a trigger opens over the screen | It grows from its trigger; a sheet or toast from its edge |
| A control changes state (enabled, selected, valid, connected) | In place: the part that changed swaps, the rest stays still |
| The user is waiting | A loop, at the place they are waiting on |
| Seen hundreds of times a day | Nothing. Instant. |

The morph test has three parts, and all three must hold. If one fails, use a transition.

1. Something real is shared.
2. Its path does not cross other content or the whole screen.
3. The user has not left the task.

- Inside a morph, keep the containers and replace what is in them whenever moving the pieces themselves would send them over each other.
- The test never changes the design. A piece that can only move cleanly by changing what the frames show (a different order of layers, a different position) fails and is replaced; the design stays as given. Raise it as a question, do not decide it.

### 4. Find the one hero

A screen has at most one expressive moment: the thing it is about (a row of app icons, a success mark, an amount). Give that moment the motion with character (more detail, never more time when it sits inside navigation), and keep everything else quiet: it rides in with its surface and only answers taps. A screen with no clear hero gets no expressive moment. Two heroes compete, and the screen reads as noise.

A brand mark that changes (a logo shortening to its mark, a wordmark resolving on load) is a hero by nature. So is the only thing moving on an otherwise still screen: nothing competes with it.

When an action is done to an object (a card frozen, a file locked, a pack claimed), the hero is that object, not the badge it gains. The object answers as a whole: it gives a little under the action (a short dip in scale, back on the spring) while its new look builds over its whole surface gradually (never bursting out of one point, never a visible edge wiping across), and the new mark arrives with motion that fits its shape. A round or radial icon (a snowflake, a sun, a gear, a tick circle) turns into place as it scales up, about a sixth to a quarter of a turn, rotation bounce at most 0.35; a fade with a small rise wastes it. Undoing the action is the same moment played back, just as visible: the mark turns out, the look clears gradually, the object gives again. A state that changes back in one frame, or with a plain fade, is a bug.

- Prominence comes through detail, not slowness: animate its parts (a wordmark leaves letter by letter, each with the kit's own text exit) instead of fading or wiping the whole thing.
- Size still sets the duration. A small mark in a corner stays as short as any small element: each part inside the small range, the whole done in about 250 to 350 ms. Only a hero that fills the screen may take longer.
- Never a mask sliding over it, never a slow ease in and out (it drifts and reads as broken), never one flat fade (it reads as vanishing in one frame).
- Whatever moves because of it (the name sliding into its place) follows on the follow spring, a beat behind.
- It plays once, never on a repeated action.

### 5. Give every motion a cause and one clock

- Each motion starts where its cause is: at the tap, at the trigger, at the edge.
- What already belongs to a surface that arrives as a whole (the content of a sheet sliding in) has no entrance of its own; it arrives with the surface.
- Nothing waits for the surface to land: the hero enters in the same queue as everything new and is at rest inside the ceiling, when a sheet opens as much as when it morphs.
- What is new on a surface already on screen (a step change, a morph) gets its own entrance, however small (motion-foundations), never just an edge or a mask passing over it.
- Things that move because of one change move together, on one value.
- An answer to a tap starts at the tap, not when the wait behind it is over.

### 6. Write the direction, then build

Before any code, write the brief in a few lines: the input, the states (given and assumed), the kind of motion for each change, the hero, what is kept, replaced and new, and what stays instant and why. Then follow motion-foundations for the audit and the numbers. If the brief cannot be written in a few lines, the direction is not decided yet.

## Personality

Direction does not change with the personality: a morph stays a morph in a bank and in a game. What changes is how loud the hero is. Calm lets it glide; Balanced gives it a gentle settle; Playful lets it swing and squash; Quick often has no hero at all, only instant answers. The quiet parts stay quiet in every setting.

## Before and after

One static screen: a sheet that offers to connect tools, with a row of app icons, a short list with Connect chips and one button.

```text
Before (no direction): every element gets an entrance. The heading slides, the rows stagger,
the icons bounce, the button fades up. The sheet arrives twice, and nothing answers a tap.

After (direction first):
Input      one static screen; no second state was given.
States     opened from a button (assumed); Connect has a wait (assumed); close dismisses.
Kind       opening the sheet is navigation: a transition from its edge, at rest in 400 ms (Calm 450).
Hero       the row of app icons: enters in the sheet's own queue, then steps along on its own.
Quiet      heading, list and button ride in with the sheet and never move again.
State      Connect swaps its label in place and fills; the icon row glides to that app.
Instant    the list rows themselves: nothing about them changes.
```

## Done when

- The input is named, and every assumed state is written down.
- Every change is marked navigation or not, has a kind from the table, and each morph passed all three parts of the test.
- Every navigation change is at rest within 400 ms of the tap (Calm 450), hero included.
- In every morph the brief lists what is kept, replaced, new and gone, and each new piece has an entrance named.
- There is at most one hero, and the rest of the screen is quiet.
- Every motion has a cause it starts from.
- The brief exists in a few lines, and was written before the code.

## Common mistakes

- Animating the frame instead of the states: entrances on everything, because one screen was all that was given.
- Morphing because morphing is impressive, when the two screens share nothing or the pieces cross each other on the way.
- A transition where an object should have continued: a card closes and an unrelated screen slides in, though the card was the screen.
- Two or three expressive moments on one screen.
- Content animating inside a surface that is itself arriving.
- Inventing a second state silently, or stopping to ask about states that would not change the direction.
- Choosing curves and durations before the kind of motion is decided.

## Example prompts

- "Here is a screenshot of our settings sheet. Animate it."
- "Should these two screens morph into each other or just transition?"
- "I only have this one mockup. What should move on it?"

---
Made by Zipzap, the design team behind fintech and AI products. More skills: zipzap.design/skills
