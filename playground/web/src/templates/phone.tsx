// The phone every template lives in: a real phone screen, 402 x 874 points, laid out at full size and
// then scaled down as a whole (PHONE_SCALE), like a mockup: text and spacing keep their real
// proportions to the screen. A status bar is drawn on top (no home indicator: Dima, 10 Dec). The screen fills the whole frame; content keeps clear of the bars with
// the --ph-top and --ph-bottom insets. Screens are light, minimal, with fully rounded buttons.

import type { ReactNode } from "react";
import { motion, type MotionValue } from "motion/react";
import "./kit.css";
import "./phone.css";

// statusColor: a motion value when the status bar has to turn light over something dark that comes and goes
/** How much the phone is shrunk on the page. Code that turns pointer movement into in-phone
 *  distance divides by it (a finger moving 75 px on screen moves 100 points inside). */
export const PHONE_SCALE = 0.75;

export function Phone({ children, className = "", dark = false, statusColor }: { children: ReactNode; className?: string; dark?: boolean; statusColor?: MotionValue<string> }) {
  return (
    <div className="ph-fit" style={{ ["--ph-scale" as string]: PHONE_SCALE }}>
    {/* The scale is a Motion value on a layout root, not a CSS transform: layout animations inside
        the phone then measure in the phone's own points. With a plain CSS scale they measured in
        screen pixels, so every morph jumped on its first and last frame (position by a quarter of
        the distance, corner radii from 36 to 27). */}
    <motion.div layoutRoot className={`ph${dark ? " ph--dark" : ""}`} style={{ scale: PHONE_SCALE, originX: 0, originY: 0 }}>
      <div className={`ph__screen ${className}`}>{children}</div>
      <StatusBar color={statusColor} />
    </motion.div>
    </div>
  );
}

// The status bar of a current iPhone with the Dynamic Island (402 pt wide): the time centered in the
// left ear, the island in the middle, signal / wifi / battery centered in the right ear.
function StatusBar({ color }: { color?: MotionValue<string> }) {
  return (
    <motion.div className="ph__status" aria-hidden="true" style={color ? { color } : undefined}>
      <span className="ph__ear"><span className="ph__time">9:41</span></span>
      <span className="ph__island" />
      <span className="ph__ear">
        <span className="ph__icons">
          <svg width="19" height="12" viewBox="0 0 19 12" fill="currentColor"><rect x="0" y="7.5" width="3.2" height="4.5" rx="1" /><rect x="5.1" y="5.2" width="3.2" height="6.8" rx="1" /><rect x="10.2" y="2.6" width="3.2" height="9.4" rx="1" /><rect x="15.3" y="0" width="3.2" height="12" rx="1" /></svg>
          <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor"><path d="M8.5 2.4c2.4 0 4.6.9 6.3 2.5.1.1.3.1.4 0l1.2-1.2c.1-.1.1-.3 0-.4A11 11 0 0 0 8.5.2 11 11 0 0 0 .6 3.3c-.1.1-.1.3 0 .4l1.2 1.2c.1.1.3.1.4 0a8.9 8.9 0 0 1 6.3-2.5Zm0 3.8c1.3 0 2.6.5 3.6 1.4.1.1.3.1.4 0l1.2-1.2c.1-.1.1-.3 0-.4a7.4 7.4 0 0 0-10.4 0c-.1.1-.1.3 0 .4l1.2 1.2c.1.1.3.1.4 0 1-.9 2.3-1.4 3.6-1.4Zm2.3 2.9c.1-.1.1-.3 0-.4a3.4 3.4 0 0 0-4.6 0c-.1.1-.1.3 0 .4l2.1 2.1c.1.1.3.1.4 0l2.1-2.1Z" /></svg>
          <svg width="28" height="13" viewBox="0 0 28 13" fill="none"><rect x="0.5" y="0.5" width="24" height="12" rx="4" stroke="currentColor" opacity=".35" /><rect x="2" y="2" width="21" height="9" rx="2.6" fill="currentColor" /><path d="M26 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" fill="currentColor" opacity=".4" /></svg>
        </span>
      </span>
    </motion.div>
  );
}
