import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

/** The paragraph under the hero buttons. One definition, so the page and any test read the same text. */
export const HERO_PARAGRAPH =
  "JUSKOE is the AI voice layer for your desktop - bringing intelligent writing, dictation, contextual AI assistance, meeting intelligence, and persistent memory into one seamless experience.";

/** Vertical padding of every major home section, so the gaps between them stay equal.
 * The top is the larger half on purpose: the sticky sections (correction scroll, apps) have no bottom padding of their own, so the gap after
 * them is all top padding of the next section. Measured with `layout-check.cjs --checks=spacing`: at least 160px at 1440 and 112px at 375. */
export const SECTION_PAD = "pt-28 pb-24 md:pt-36 md:pb-36";

/** The small tilted "01 FEATURES" tag above every section heading. */
export const SectionTag = ({ n, children, dark = false }: { n: string; children: string; dark?: boolean }) => (
  <span className="tag" aria-hidden="false">
    <b>{n}</b>
    <span style={dark ? { background: "#55555c" } : undefined}>{children}</span>
  </span>
);

/** A smooth colour hand-off between two sections, so a background never ends in a hard line. */
export const Blend = ({ from, to, via = [], h = 180 }: { from: string; to: string; via?: string[]; h?: number }) => (
  <div aria-hidden="true" className="dust" style={{ height: h, background: `linear-gradient(180deg, ${[from, ...via, to].join(", ")})` }} />
);

/**
 * An index that steps through 0..count-1 on its own and starts over, so demos play in a loop with no buttons.
 * It pauses while the tab is hidden. With reduced motion it stays on `still` (everything visible, nothing moving).
 */
export function useLoop(count: number, ms: number, still = 0): [number, (i: number) => void] {
  const reduce = useReducedMotion();
  const [i, setI] = useState(still);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reduce || count <= 1) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      setI((v) => (v + 1) % count);
    }, ms);
    return () => window.clearInterval(id);
  }, [reduce, count, ms, tick]);
  // choosing one by hand restarts the timer, so it does not jump straight away
  return [i, (n: number) => { setI(n); setTick((t) => t + 1); }];
}

/** The apps Juskoe writes into. Juskoe pastes at the cursor, so any app that takes text works. */
export const APP_LOGOS: { name: string; src: string }[] = [
  { name: "Gmail", src: "/icons/gmail.svg" },
  { name: "Slack", src: "/icons/slack.svg" },
  { name: "WhatsApp", src: "/icons/whatsapp.svg" },
  { name: "Notion", src: "/icons/notion.svg" },
  { name: "VS Code", src: "/icons/vscode.png" },
  { name: "Cursor", src: "/icons/cursor.svg" },
  { name: "Chrome", src: "/icons/chrome.svg" },
  { name: "Discord", src: "/icons/discord.svg" },
  { name: "GitHub", src: "/icons/github.svg" },
  { name: "Word", src: "/icons/word.webp" },
  { name: "Telegram", src: "/icons/telegram.svg" },
  { name: "Figma", src: "/icons/figma.svg" },
  { name: "Linear", src: "/icons/linear.svg" },
  { name: "Zoom", src: "/icons/zoom.svg" },
  { name: "Teams", src: "/icons/teams.webp" },
  { name: "Lovable", src: "/icons/lovable.png" },
  { name: "Windsurf", src: "/icons/windsurf.svg" },
];

/** A real-looking keycap. `down` presses it; `loop` makes it press on its own, a little after `delay` seconds. */
export const Keycap = ({ children, down = false, loop = false, delay = 0, className = "" }: { children: string; down?: boolean; loop?: boolean; delay?: number; className?: string }) => (
  <span className={`keycap ${down ? "down" : ""} ${loop ? "loop" : ""} ${className}`} style={loop ? { animationDelay: `${delay}s` } : undefined}>{children}</span>
);