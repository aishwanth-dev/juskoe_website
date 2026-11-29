import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import logo from "@/assets/juskoe-logo.png";
import { SectionTag, SECTION_PAD } from "./shared";

/** Plays a list of steps one after another, forever. `still` is what shows with reduced motion. */
function useScript(stepsMs: number[], still: number): number {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(still);
  useEffect(() => {
    if (reduce) return;
    let alive = true;
    let t = 0;
    let i = 0;
    const run = () => {
      if (!alive) return;
      setStep(i);
      const wait = stepsMs[i];
      i = (i + 1) % stepsMs.length;
      t = window.setTimeout(run, wait);
    };
    run();
    return () => { alive = false; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);
  return step;
}

const TRANSCRIPT = [
  { who: "Priya", you: false, text: "Let us start with the roadmap for next quarter." },
  { who: "You", you: true, text: "Sure. I think we should ship the release on Friday." },
  { who: "Priya", you: false, text: "Agreed. I will send the revised deck by tonight." },
  { who: "You", you: true, text: "Great. And keep the price at 499 for now." },
];

/** One meeting, one panel: the live transcript fills in, then the summary, decisions and action items appear. Used on the home page and on /modes/meetings. */
export const MeetingDemo = ({ className = "" }: { className?: string }) => {
  const reduce = useReducedMotion();
  // steps 0..4 add a transcript line each, step 5 shows the notes, then a pause and start over
  const step = useScript([1300, 1500, 1500, 1500, 1500, 4600], 5);
  const lines = reduce ? TRANSCRIPT.length : Math.min(step, 4);
  const done = reduce || step >= 5;

  return (
    <div className={`dark-card grid overflow-hidden text-left text-white lg:grid-cols-2 ${className}`} style={{ background: "#17171c" }}>
      {/* live transcript */}
      <div className="p-7 sm:p-10">
        <div className="flex items-center gap-3">
          <span className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12px] font-bold ${done ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"}`}>
            <span className={`h-2 w-2 rounded-full ${done ? "bg-emerald-300" : "animate-pulse bg-rose-300"}`} aria-hidden="true" />
            {done ? "Saved" : "Recording"}
          </span>
          <span className="text-[13px] text-white/55">Pricing review</span>
        </div>
        <ul className="mt-7 space-y-5" aria-label="Live transcript example">
          {TRANSCRIPT.map((l, k) => (
            <li key={k} className={`transition-all duration-500 ${k < lines ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}>
              <p className={`text-[12px] font-bold ${l.you ? "text-[#a89bff]" : "text-[#7fd4c6]"}`}>{l.who}</p>
              <p className="mt-0.5 text-[15.5px] leading-snug text-white/90">{l.text}</p>
            </li>
          ))}
        </ul>
      </div>

      {/* the notes that come out of it */}
      <div className="bg-[#232329] p-7 transition-opacity duration-700 sm:p-10" style={{ opacity: done ? 1 : 0.35 }}>
        <div className="flex items-center gap-3">
          <img src={logo} alt="" width={30} height={30} className="h-[30px] w-[30px] rounded-[9px]" />
          <p className="text-[14px] font-bold">Meeting notes</p>
        </div>
        <p className="mt-5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#8f86ff]">Summary</p>
        <p className="mt-1.5 text-[15px] leading-relaxed text-white/85">The team reviewed the roadmap, agreed to ship on Friday and to keep the price at 499. A revised deck is due tonight.</p>
        <p className="mt-6 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#8f86ff]">Decisions</p>
        <ul className="mt-1.5 space-y-1.5 text-[15px] text-white/85"><li>Ship the release on Friday</li><li>Keep the price at 499</li></ul>
        <p className="mt-6 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#8f86ff]">Action items</p>
        <ul className="mt-2 space-y-2 text-[15px] text-white/85">
          <li className="flex items-start justify-between gap-4 rounded-[14px] bg-white/[0.06] px-4 py-3"><span>Send the revised deck</span><span className="shrink-0 text-white/55">Priya, tonight</span></li>
        </ul>
      </div>
    </div>
  );
};

/** The home page section 04. The demo is the shared MeetingDemo. */
export const Meetings = () => {
  return (
    <section id="meetings" className={`on-light px-5 ${SECTION_PAD}`} style={{ background: "#f2eeff" }}>
      <div className="mx-auto max-w-[1240px] text-center">
        <SectionTag n="04">Meetings</SectionTag>
        <h2 className="cond mt-4 text-[clamp(2.4rem,6vw,4.8rem)] text-[#111]">Meetings that write themselves.</h2>
        <p className="mx-auto mt-5 max-w-[40rem] text-[17px] leading-relaxed text-[#2f2c44]">
          Press <span className="kbd">Alt</span> <span className="kbd">M</span> in the room or on a call. Juskoe listens, shows the transcript as it happens, and ends with a summary, decisions and action items. On Zoom, Meet or Teams it records your microphone and the sound your computer plays. It never joins the call.
        </p>

        <MeetingDemo className="mt-14" />

        <div className="mt-6 grid gap-3 text-left sm:grid-cols-3">
          {[
            ["In person or online", "One start button for both. Online meetings work on Windows today."],
            ["Names from the call", "Juskoe reads who is on the call from the meeting window to spell names right."],
            ["Ask the meeting", "Ask a question during or after the meeting and get an answer from the transcript."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-[26px] bg-white p-6">
              <p className="text-[15.5px] font-bold text-[#17151d]">{t}</p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#4b4760]">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/** What you can ask about. The heading word and the demo change together, one topic after another. */
const TOPICS = [
  { word: "notes", icon: "Notes", q: "What did I note about the dentist?", a: "Call the dentist about the appointment on 14 November.", src: "Note, Monday" },
  { word: "meetings", icon: "Meetings", q: "What was my last meeting about?", a: "The pricing review. You agreed to keep the price at 499 and to send a revised deck on Friday.", src: "Meeting, Pricing review" },
  { word: "past chats", icon: "Past chats", q: "What did I ask you yesterday?", a: "You asked for a polite reply to Ravi about the invoice. It was pasted into your mail.", src: "Request, yesterday" },
  { word: "memories", icon: "Memories", q: "What is my sister's name?", a: "Anu. You asked Juskoe to remember it, so it keeps it for you.", src: "Memory" },
];

/** Ask Juskoe: one topic at a time, answering and typing, forever. */
export const AskJuskoe = () => {
  const reduce = useReducedMotion();
  const [topic, setTopic] = useState(0);
  const [phase, setPhase] = useState(reduce ? 2 : 0); // 0 asking, 1 thinking, 2 answered
  const [typed, setTyped] = useState(reduce ? TOPICS[0].a.length : 0);

  useEffect(() => {
    if (reduce) return;
    let alive = true;
    let t = 0;
    const wait = (ms: number) => new Promise<void>((r) => { t = window.setTimeout(r, ms); });
    (async () => {
      let c = 0;
      while (alive) {
        setTopic(c); setPhase(0); setTyped(0);
        await wait(1200); if (!alive) return;
        setPhase(1);
        await wait(1000); if (!alive) return;
        setPhase(2);
        const full = TOPICS[c].a;
        for (let i = 1; i <= full.length && alive; i++) { setTyped(i); await wait(17); }
        await wait(2600);
        c = (c + 1) % TOPICS.length;
      }
    })();
    return () => { alive = false; window.clearTimeout(t); };
  }, [reduce]);

  const cur = TOPICS[topic];
  return (
    <section id="ask" className={`on-light px-5 ${SECTION_PAD}`} style={{ background: "#f2eeff" }}>
      <div className="mx-auto grid max-w-[1180px] items-center gap-10 lg:grid-cols-[1fr_1.05fr]">
        <div className="text-center lg:text-left">
          <SectionTag n="05">Ask Juskoe</SectionTag>
          <h2 className="cond mt-4 text-[clamp(2.4rem,5.4vw,4.4rem)] text-[#111]">
            Ask your own
            <span className="relative block h-[1.08em] overflow-hidden text-[#4b34e6]" aria-live="polite">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={cur.word}
                  initial={reduce ? false : { y: "105%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={reduce ? undefined : { y: "-105%", opacity: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-x-0 block lg:inset-x-auto lg:left-0"
                >
                  {cur.word}.
                </motion.span>
              </AnimatePresence>
            </span>
          </h2>
          <p className="mx-auto mt-5 max-w-[34rem] text-[17px] leading-relaxed text-[#2f2c44] lg:mx-0">
            Juskoe reads your meetings, notes, past requests and memories, and answers from them with the sources it used. If it cannot find something, it says so instead of guessing.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2 lg:justify-start" aria-hidden="true">
            {TOPICS.map((t, k) => (
              <span key={t.word} className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-all duration-500 ${k === topic ? "bg-[#4b34e6] text-white shadow-[0_10px_24px_-10px_rgba(75,52,230,0.8)]" : "bg-white text-[#6b6780]"}`}>{t.icon}</span>
            ))}
          </div>
        </div>

        <div className="rounded-[40px] bg-white p-6 shadow-[0_30px_70px_-34px_rgba(60,40,180,0.5)] sm:p-8" aria-label="Ask Juskoe example">
          <div className="h-[390px] space-y-4 overflow-hidden sm:h-[330px]">
            <div key={`q${topic}`} className="fade-up ml-auto w-fit max-w-[88%] rounded-[22px] rounded-br-[6px] bg-[#17151d] px-5 py-3 text-[15px] text-white">{cur.q}</div>
            {phase >= 1 && (
              <div className="fade-up flex items-start gap-3">
                <img src={logo} alt="" width={34} height={34} className="mt-1 h-[34px] w-[34px] shrink-0 rounded-[10px]" />
                <div className="min-w-0 rounded-[22px] rounded-tl-[6px] bg-[#f1eeff] px-5 py-3 text-[15px] leading-relaxed text-[#2b2938]">
                  {phase === 1 ? (
                    <span className="flex gap-1.5 py-1.5" aria-label="Looking through your records"><i className="h-2 w-2 animate-bounce rounded-full bg-[#7a6cf0]" /><i className="h-2 w-2 animate-bounce rounded-full bg-[#7a6cf0] [animation-delay:150ms]" /><i className="h-2 w-2 animate-bounce rounded-full bg-[#7a6cf0] [animation-delay:300ms]" /></span>
                  ) : (
                    <>
                      <p className="whitespace-pre-line">{cur.a.slice(0, typed)}{typed < cur.a.length && <span className="caret" aria-hidden="true" />}</p>
                      {typed >= cur.a.length && <p className="mt-2.5 inline-flex rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-[#4b34e6]">Source: {cur.src}</p>}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="mt-2 flex items-center gap-3 rounded-full bg-[#f4f4f6] py-2 pl-5 pr-2 text-[14px] text-[#8a859c]">
            <span className="flex-1">Ask about your meetings and notes</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#17151d] text-white" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
