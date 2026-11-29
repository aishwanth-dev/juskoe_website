import { motion, useReducedMotion, type Variants } from "framer-motion";
import { createElement, type ReactNode } from "react";

interface SplitTextProps {
  /** One entry per line. Each line is split into words (or characters). */
  lines: string[];
  as?: "h1" | "h2" | "h3" | "p" | "div";
  className?: string;
  /** Extra class for lines (e.g. block). */
  lineClassName?: string;
  by?: "word" | "char";
  delay?: number;
  stagger?: number;
  /** Words (lowercased, without punctuation) that get the animated gradient. */
  accent?: string[];
  /** Animate on mount instead of on scroll into view. */
  immediate?: boolean;
}

const container = (delay: number, stagger: number): Variants => ({
  hidden: {},
  show: { transition: { delayChildren: delay, staggerChildren: stagger } },
});

const piece: Variants = {
  hidden: { y: "115%", rotate: 4, opacity: 0 },
  show: {
    y: "0%",
    rotate: 0,
    opacity: 1,
    transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
  },
};

const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");

/**
 * Headline that slides up word by word (or character by character) from behind a
 * mask, with stagger. Real text stays in the DOM through aria-label, and with
 * reduced motion it renders as plain text.
 */
const SplitText = ({
  lines,
  as = "h2",
  className = "",
  lineClassName = "block",
  by = "word",
  delay = 0,
  stagger = 0.07,
  accent = [],
  immediate = false,
}: SplitTextProps) => {
  const reduce = useReducedMotion();
  const label = lines.join(" ");
  const accentSet = new Set(accent.map((a) => a.toLowerCase()));

  const renderWord = (word: string, key: string): ReactNode => {
    const isAccent = accentSet.has(clean(word));
    const inner = (chunk: string) => (isAccent ? <span className="text-aura">{chunk}</span> : chunk);
    if (reduce) {
      return (
        <span key={key} className="inline-block whitespace-pre">
          {inner(word)}
        </span>
      );
    }
    if (by === "char") {
      return (
        <span key={key} className="inline-block whitespace-nowrap">
          {Array.from(word).map((ch, i) => (
            <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.12em] -mb-[0.12em]">
              <motion.span variants={piece} className="inline-block will-change-transform">
                {isAccent ? <span className="text-aura">{ch}</span> : ch}
              </motion.span>
            </span>
          ))}
        </span>
      );
    }
    return (
      <span key={key} className="inline-block overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em]">
        <motion.span variants={piece} className="inline-block will-change-transform">
          {inner(word)}
        </motion.span>
      </span>
    );
  };

  const content = lines.map((line, li) => (
    <span key={li} className={lineClassName}>
      {line.split(" ").map((w, wi, arr) => (
        <span key={`${li}-${wi}`}>
          {renderWord(w, `${li}-${wi}`)}
          {wi < arr.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  ));

  if (reduce) {
    return createElement(as, { className, "aria-label": label }, content);
  }

  const MotionTag = motion[as] as typeof motion.div;
  return (
    <MotionTag
      className={className}
      aria-label={label}
      variants={container(delay, stagger)}
      initial="hidden"
      {...(immediate ? { animate: "show" } : { whileInView: "show", viewport: { once: true, margin: "-80px" } })}
    >
      <span aria-hidden="true">{content}</span>
    </MotionTag>
  );
};

export default SplitText;
