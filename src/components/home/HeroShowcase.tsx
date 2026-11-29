import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AI_STEPS_MS, AiWindow, GRAMMAR_SETS, GRAMMAR_STEPS_MS, HERO_AI, OrbDock, SlackWindow, useCycle, useScript, useTimeline, type Step } from "./ModeDemos";

/**
 * Hero demo: ONE large app window, and the real Juskoe orb OUTSIDE it, below: what was said above the orb, the state under it.
 * One loop shows both main modes, one after the other, and each pass uses the next of six examples:
 *   1. Grammar in Slack: a messy, mistake-filled sentence is spoken and a polished one is pasted into the message box.
 *   2. AI in Gmail: a request is spoken and the email body is pasted (To and Subject are already filled in).
 * Every box has a fixed size, so nothing moves while it plays. With reduced motion it shows the finished AI draft.
 */
const HERO_STEPS_MS = [...GRAMMAR_STEPS_MS, ...AI_STEPS_MS];

const HeroShowcase = () => {
  const reduce = !!useReducedMotion();
  const i = useTimeline(HERO_STEPS_MS, { reduce });
  const cycle = useCycle(i);
  const kind = i < 4 ? "grammar" : "ai";
  const step = (i % 4) as Step;
  const set = GRAMMAR_SETS[cycle % GRAMMAR_SETS.length];
  const ai = HERO_AI[cycle % HERO_AI.length];
  const script = useScript(kind, step, set, ai, reduce, false);

  return (
    <div className="mx-auto mt-8 w-full max-w-[860px]" data-hero-kind={kind} data-hero-step={step}>
      <div data-hero-window className="overflow-hidden rounded-[26px] bg-white shadow-[0_60px_110px_-44px_rgba(30,20,140,0.75)]">
        <div data-app-body className="h-[460px] overflow-hidden bg-white sm:h-[420px]" role="img" aria-label={kind === "grammar" ? "Slack, with a message box" : ai.app === "antigravity" ? "Antigravity, with the agent side panel" : "Gmail compose window"}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={kind + (cycle % 6)} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              {kind === "grammar" ? <SlackWindow step={step} set={set} script={script} reduce={reduce} hero /> : <AiWindow ex={ai} step={step} script={script} reduce={reduce} hero />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <OrbDock step={step} kind={kind} reduce={reduce} set={set} ai={ai} script={script} size={88} />
    </div>
  );
};

export default HeroShowcase;
