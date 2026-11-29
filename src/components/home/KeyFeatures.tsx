import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { Check, Mic, Sparkles, StickyNote, Users, MessageCircleQuestion, BookText } from "lucide-react";
import { SectionTag } from "./shared";
import { AiDemo, AI_STEPS_MS, GRAMMAR_STEPS_MS, GrammarDemo, timelineTotal } from "./ModeDemos";

type FeatureId = "voice" | "ai" | "notes" | "meetings" | "ask" | "words";

interface Feature {
  id: FeatureId;
  title: string;
  kicker: string;
  heading: string;
  text: string;
  points: string[];
  Icon: typeof Mic;
}

const FEATURES: Feature[] = [
  {
    id: "voice", title: "Grammar mode", kicker: "WIN + ALT", Icon: Mic,
    heading: "Say it messy. It lands clean.",
    text: "Hold Win + Alt and speak. Your words appear where the cursor is, in any app, with spelling, grammar and punctuation fixed.",
    points: ["Works in any app that takes text, like Slack", "Double tap to lock it on and keep your hands free", "Fillers like um and so are removed"],
  },
  {
    id: "ai", title: "AI mode, one shortcut", kicker: "NO MODE SWITCHING", Icon: Sparkles,
    heading: "It works out what you meant.",
    text: "Dictate, fix grammar, rewrite selected text, ask a question or ask it to write something. Juskoe picks the right one from what you said.",
    points: ["Plain speech stays your words, cleaned up", "Requests run in AI mode, with your own context", "Select text and say what to change"],
  },
  {
    id: "notes", title: "Voice notes", kicker: "ALT + N", Icon: StickyNote,
    heading: "A thought becomes a note.",
    text: "Press Alt + N, say it, and a clean note is saved to your library.",
    points: ["Saved in your library the moment you finish", "Search and edit it later", "Type a note too, if you prefer"],
  },
  {
    id: "meetings", title: "Meetings", kicker: "ALT + M", Icon: Users,
    heading: "Live transcript and a summary.",
    text: "In the room or on Zoom, Meet or Teams. Juskoe shows the transcript as it happens and ends with a summary, decisions and action items.",
    points: ["In person and online meetings", "Summary, decisions and action items", "Export the summary and transcript"],
  },
  {
    id: "ask", title: "Ask Juskoe", kicker: "YOUR OWN RECORDS", Icon: MessageCircleQuestion,
    heading: "Ask about what you saved.",
    text: "\"What was my last meeting about?\" Juskoe reads your meetings, notes and past requests and answers with the sources it used.",
    points: ["Answers show the note or meeting they came from", "Ask for a follow up mail or a summary", "Your chats stay on your computer"],
  },
  {
    id: "words", title: "Your words", kicker: "DICTIONARY AND SNIPPETS", Icon: BookText,
    heading: "It learns your vocabulary.",
    text: "Add names and brands once. Save snippets like your email or a sign off, then say the cue and the full text appears.",
    points: ["Names and brands spelled your way", "Say a cue, get the full text", "Speak in 100+ languages"],
  },
];

const STEP_MS = 7500;
/** Grammar and AI play a timeline of their own and hand over when it ends, so they run one after another. */
const DEMO_MS: Partial<Record<FeatureId, number>> = { voice: timelineTotal(GRAMMAR_STEPS_MS), ai: timelineTotal(AI_STEPS_MS) };

const item = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } },
};
const card = "rounded-[24px] bg-white text-[#17151d] shadow-[0_18px_36px_-20px_rgba(50,30,170,0.55)]";
const chip = "inline-flex items-center rounded-full bg-[#efeaff] px-3 py-1 text-[12px] font-bold text-[#4b34e6]";

/** The product scene for each feature. Every scene fills the same fixed panel. */
const Scene = ({ id, paused, onDone }: { id: FeatureId; paused: boolean; onDone: () => void }) => {
  switch (id) {
    case "voice":
      return <GrammarDemo onDone={onDone} paused={paused} />;
    case "ai":
      return <AiDemo onDone={onDone} paused={paused} />;
    case "notes":
      return (
        <>
          <motion.div variants={item} className={`${card} p-4`}>
            <div className="flex items-center justify-between"><p className="text-[15px] font-bold">Dentist</p><span className="rounded-md bg-[#11101a] px-2 py-0.5 text-[12px] font-semibold text-white">Alt + N</span></div>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#3d3950]">Call the dentist about the 14 November appointment.</p>
            <p className="mt-3 text-[12px] font-semibold text-emerald-600">Saved to your library</p>
          </motion.div>
          <motion.p variants={item} className="px-1 pt-1 text-[12px] font-bold uppercase tracking-wider text-[#4b4760]">Library</motion.p>
          {[["Groceries", "Milk, eggs, bread.", "3m ago"], ["Friday demo", "Ideas for the Friday demo.", "1d ago"]].map(([t, b, w]) => (
            <motion.div key={t} variants={item} className={`${card} flex items-center gap-3 px-4 py-3`}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#efeaff] text-[#4b34e6]"><StickyNote className="h-[18px] w-[18px]" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><b className="block text-[14px]">{t}</b><span className="block truncate text-[13px] text-[#6b6780]">{b}</span></span>
              <span className="text-[12px] text-[#8a859c]">{w}</span>
            </motion.div>
          ))}
        </>
      );
    case "meetings":
      return (
        <>
          <motion.div variants={item} className={`${card} p-4`}>
            <div className="flex items-center justify-between text-[12px] font-semibold text-[#6b6780]"><span>Pricing review</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" aria-hidden="true" />Live</span></div>
            <p className="mt-2.5 text-[14px] leading-snug"><b>Priya</b> <span className="text-[#3d3950]">We should ship on Friday.</span></p>
            <p className="mt-1.5 text-[14px] leading-snug"><b className="text-[#4b34e6]">You</b> <span className="text-[#3d3950]">Agreed. Keep the price at 499.</span></p>
          </motion.div>
          <motion.p variants={item} className="px-1 pt-1 text-[12px] font-bold uppercase tracking-wider text-[#4b4760]">When it ends</motion.p>
          <motion.div variants={item} className={`${card} px-4 py-3 text-[14px]`}><span className="text-[12px] font-bold uppercase tracking-wider text-[#4b34e6]">Summary</span><p className="mt-0.5 text-[#3d3950]">The team reviewed pricing and kept it at 499.</p></motion.div>
          <motion.div variants={item} className={`${card} flex items-center justify-between gap-3 px-4 py-3 text-[14px]`}><span><b>Decision</b> <span className="text-[#3d3950]">Keep the price at 499</span></span></motion.div>
          <motion.div variants={item} className={`${card} flex items-center justify-between gap-3 px-4 py-3 text-[14px]`}><span><b>Action item</b> <span className="text-[#3d3950]">Send the revised deck</span></span><span className={chip}>Friday</span></motion.div>
        </>
      );
    case "ask":
      return (
        <>
          <motion.div variants={item} className="ml-auto max-w-[88%] rounded-[22px] rounded-br-md bg-[#11101a] px-4 py-3 text-[14.5px] text-white">What did we decide on pricing?</motion.div>
          <motion.div variants={item} className={`${card} rounded-bl-md p-4`}>
            <p className="text-[15px] leading-snug">You agreed to keep the price at 499.</p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#e4e0f5] px-3 py-1 text-[12.5px] text-[#4b4760]"><Users className="h-3.5 w-3.5" aria-hidden="true" />Pricing review <span className="text-[#8a859c]">Nov 27</span></p>
          </motion.div>
          <motion.div variants={item} className="flex flex-wrap gap-2">
            <span className="rounded-full bg-white/70 px-3.5 py-1.5 text-[13px] font-semibold text-[#2f2c44]">Draft a follow up mail</span>
            <span className="rounded-full bg-white/70 px-3.5 py-1.5 text-[13px] font-semibold text-[#2f2c44]">Open action items</span>
          </motion.div>
        </>
      );
    default:
      return (
        <>
          <motion.div variants={item} className={`${card} p-4`}>
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#4b34e6]">Personal dictionary</p>
            {[["Aishwanth M S", "Name"], ["Juskoe", "Brand"], ["Serendipity", "Word"]].map(([w, k]) => (
              <p key={w} className="mt-2 flex items-center justify-between text-[14.5px]"><b>{w}</b><span className={chip}>{k}</span></p>
            ))}
          </motion.div>
          <motion.div variants={item} className={`${card} p-4`}>
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#4b34e6]">Snippet</p>
            <p className="mt-2 text-[14px] text-[#6b6780]">You say</p>
            <p className="text-[15px] font-semibold">&ldquo;my email&rdquo;</p>
            <p className="mt-2 text-[14px] text-[#6b6780]">Juskoe pastes</p>
            <p className="text-[15px] font-semibold">support@juskoe.com</p>
          </motion.div>
        </>
      );
  }
};

const SHORT: Record<FeatureId, string> = { voice: "Grammar", ai: "AI mode", notes: "Notes", meetings: "Meetings", ask: "Ask", words: "Your words" };

/** The modes of Juskoe. A row of mode buttons picks one; the card under it always keeps the same size. */
export const KeyFeatures = () => {
  const reduce = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const f = FEATURES[idx];

  const advance = useCallback(() => setIdx((v) => (v + 1) % FEATURES.length), []);
  const demoMs = DEMO_MS[f.id];

  useEffect(() => {
    if (reduce || paused || demoMs) return; // a demo calls `advance` itself when its timeline ends
    const id = window.setTimeout(advance, STEP_MS);
    return () => window.clearTimeout(id);
  }, [idx, paused, reduce, demoMs, advance]);

  return (
    <section id="key-features" className="on-dark relative px-5 pb-36 pt-0 text-white md:pb-44" style={{ background: "linear-gradient(180deg, #6a3df0 0px, #3b22b0 150px, #1a1240 320px, #121214 480px)" }}>
      <div className="relative mx-auto max-w-[1180px] pt-6 text-center">
        <SectionTag n="02" dark>Modes</SectionTag>
        <h2 className="cond mt-4 text-[clamp(2.4rem,6vw,4.8rem)] text-white">Every mode. One shortcut.</h2>
        <p className="mx-auto mt-5 max-w-[38rem] text-[16px] leading-relaxed text-white/75">Write, fix, ask, take notes or record a meeting. Juskoe works out which one you need, and you can pick one yourself.</p>

        {/* the mode buttons */}
        <div role="tablist" aria-label="Juskoe modes" className="mx-auto mt-10 flex max-w-[860px] flex-wrap justify-center gap-2.5">
          {FEATURES.map((it, k) => {
            const on = k === idx;
            return (
              <button
                key={it.id}
                type="button"
                role="tab"
                id={`mode-tab-${it.id}`}
                aria-selected={on}
                aria-controls="mode-panel"
                onClick={() => setIdx(k)}
                className={`relative inline-flex cursor-pointer items-center gap-2 overflow-hidden rounded-full px-4 py-2.5 text-[14.5px] font-semibold transition-all duration-300 ${on ? "bg-white text-[#17151d] shadow-[0_14px_30px_-12px_rgba(120,100,255,0.7)]" : "bg-white/10 text-white/80 hover:bg-white/15"}`}
              >
                <it.Icon className={`h-[17px] w-[17px] ${on ? "text-[#3a22d8]" : ""}`} aria-hidden="true" />
                {SHORT[it.id]}
                {on && !reduce && (
                  <span key={`${idx}-${demoMs ? "" : paused}`} className="absolute inset-x-4 bottom-0 h-[3px] overflow-hidden rounded-full bg-[#3a22d8]/15" aria-hidden="true">
                    <span className="block h-full origin-left rounded-full bg-[#3a22d8]" style={{ animation: `words-progress ${demoMs ?? STEP_MS}ms linear both`, animationPlayState: paused ? "paused" : "running" }} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* the card: text on the left, the product on the right, always the same size */}
        <div
          id="mode-panel"
          role="tabpanel"
          aria-labelledby={`mode-tab-${f.id}`}
          className="mt-8 grid gap-3 rounded-[40px] bg-[#1b1b21] p-3 text-left ring-1 ring-white/10 sm:p-4 lg:h-[540px] lg:grid-cols-[1fr_1.08fr]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div className="flex min-h-[340px] flex-col justify-between p-4 sm:p-7 lg:min-h-0">
            <AnimatePresence mode="wait">
              <motion.div key={f.id} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.3 }}>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#3a22d8]/25 px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#b7adff]"><f.Icon className="h-3.5 w-3.5" aria-hidden="true" />{f.kicker}</span>
                <h3 className="mt-5 text-[clamp(1.7rem,3vw,2.5rem)] font-bold leading-[1.08] tracking-[-0.025em] text-white">{f.heading}</h3>
                <p className="mt-4 max-w-[30rem] text-[15px] leading-relaxed text-white/65">{f.text}</p>
                <ul className="mt-6 space-y-2.5">
                  {f.points.map((p) => (
                    <li key={p} className="flex items-start gap-3 text-[14.5px] leading-snug text-white/85">
                      <span className="mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3a22d8]"><Check className="h-3 w-3 text-white" aria-hidden="true" /></span>
                      {p}
                    </li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
            <p className="mt-6 text-[13px] text-white/45">{String(idx + 1).padStart(2, "0")} / {String(FEATURES.length).padStart(2, "0")}</p>
          </div>

          <div className="relative h-[520px] overflow-hidden rounded-[30px] p-4 sm:p-7 lg:h-full" style={{ background: "linear-gradient(160deg, #cfcbff 0%, #b8b2ff 55%, #a59dff 100%)" }}>
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/35 blur-3xl" aria-hidden="true" />
            <AnimatePresence mode="wait">
              <motion.div
                key={f.id}
                initial="hidden"
                animate="show"
                exit={reduce ? undefined : { opacity: 0, y: -10, transition: { duration: 0.18 } }}
                variants={{ hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : 0.12 } } }}
                className="relative mx-auto flex h-full w-full max-w-[470px] flex-col justify-center gap-3"
                role="img"
                aria-label={`${f.title}: example`}
              >
                <Scene id={f.id} paused={paused} onDone={advance} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
