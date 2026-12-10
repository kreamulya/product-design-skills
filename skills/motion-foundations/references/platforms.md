# How each platform reads the numbers

Every value in the foundations is platform-free: a duration, a curve, or a spring written as duration + bounce.

| Value | Pure CSS | React (Motion, `motion/react`) | React Native (Reanimated 4) | SwiftUI |
|---|---|---|---|---|
| duration + curve | `transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1)` | `{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }` | `withTiming(v, { duration: 200, easing: Easing.bezier(0.22, 1, 0.36, 1) })` | `.timingCurve(0.22, 1, 0.36, 1, duration: 0.2)` |
| spring (duration, bounce) | `linear()` curve sampled from the spring, or `cubic-bezier(0.2, 0, 0, 1)` as a stand-in | `{ type: "spring", visualDuration: 0.3, bounce: 0.15 }` | `withSpring(v, { duration: 300, dampingRatio: 0.85 })` (dampingRatio = 1 - bounce) | `.spring(duration: 0.3, bounce: 0.15)` |
| start delay | `transition-delay` / `animation-delay` | `delay` (seconds) | `withDelay(ms, ...)` | `.delay(0.1)` |
| reduced motion | `@media (prefers-reduced-motion: reduce)` | `MotionConfig reducedMotion="user"`, `useReducedMotion()` | `ReduceMotion.System`, `useReducedMotion()` | `@Environment(\.accessibilityReduceMotion)` |

## Notes

- **CSS transitions vs keyframes.** Use transitions for any state the user controls (hover, open, selected): they reverse from where they are. Keyframes restart from their first frame; keep them for one-shot sequences.
- **Springs in CSS.** `linear()` can draw a spring, but it needs 40 or more points and runs until the spring settles, about 1.5 to 1.7 times the perceived duration. Use it for one-shot moments; for interruptible state use a JS spring.
- **Reanimated 4.** `withSpring` runs for about 1.5 times its `duration`, so its completion callback fires late. Schedule follow-up steps with `withDelay` from the timeline; never chain them on callbacks.
- **Physical parameters.** If a library only takes stiffness and damping (mass 1): stiffness = (2 pi / duration)^2, damping = 4 pi (1 - bounce) / duration, duration in seconds. Common defaults are bouncier than they look: stiffness 500, damping 30 is about bounce 0.33.
- **Motion and reduced motion.** A CSS media query does not reach Motion components. Wrap the app in `<MotionConfig reducedMotion="user">`; check `useReducedMotion()` for blur and anything else Motion does not remove.
