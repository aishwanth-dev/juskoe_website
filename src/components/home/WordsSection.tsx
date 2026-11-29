import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen, Globe2, Plus, Zap } from "lucide-react";
import { SectionTag, SECTION_PAD } from "./shared";

const WORDS = [
  { word: "Aishwanth M S", kind: "Name" },
  { word: "Juskoe", kind: "Brand" },
  { word: "Serendipity", kind: "Word" },
  { word: "Ephemeral", kind: "Word" },
  { word: "Eloquence", kind: "Word" },
];

const SNIPPETS = [
  { cue: "my email", text: "support@juskoe.com" },
  { cue: "sign off", text: "Best, Aishwanth, Founder, Juskoe" },
];

const LANGS = ["English", "Spanish", "French", "German", "Japanese", "Korean", "Hindi", "Chinese"];

const Head = ({ Icon, small, title, text }: { Icon: typeof BookOpen; small: string; title: string; text: string }) => (
  <div className="flex items-start gap-4">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#4b34e6] text-white shadow-[0_12px_24px_-10px_rgba(75,52,230,0.8)]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
    <div className="min-w-0">
      <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#4b34e6]">{small}</p>
      <h3 className="cond mt-1 text-[clamp(1.4rem,2.2vw,1.9rem)] text-[#111]">{title}</h3>
      <p className="mt-1.5 max-w-[30rem] text-[14px] leading-relaxed text-[#4b4760]">{text}</p>
    </div>
  </div>
);

/** Three calm cards in one tidy block: nothing loops, nothing swaps. */
export const WordsSection = () => {
  const reduce = useReducedMotion();
  const pop = (d: number) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -8% 0px" },
    transition: { duration: 0.6, delay: d, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  });
  const card = "flex min-w-0 flex-col rounded-[36px] bg-white p-6 shadow-[0_30px_70px_-40px_rgba(60,40,180,0.5)] sm:p-8";
  const well = "rounded-[24px] bg-[#f5f3ff] p-3.5 sm:p-4";

  return (
    <section id="words" className={`px-5 ${SECTION_PAD}`} style={{ background: "#f2eeff" }}>
      <div className="mx-auto max-w-[1180px] text-center">
        <SectionTag n="03">Your words</SectionTag>
        <h2 className="cond mt-4 text-[clamp(2.4rem,6vw,4.8rem)] text-[#111]">Your words, your shortcuts.</h2>
        <p className="mx-auto mt-5 max-w-[38rem] text-[17px] leading-relaxed text-[#2f2c44]">Teach Juskoe your vocabulary, save the text you repeat, and speak in the language you think in.</p>

        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-4 text-left lg:h-[640px] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:grid-rows-2">
          {/* dictionary, the tall card */}
          <motion.div {...pop(0)} className={`${card} lg:row-span-2`}>
            <Head Icon={BookOpen} small="Personal dictionary" title="Teach it your vocabulary." text="Add names, brands and technical terms. Juskoe spells them the way you do." />
            <div className={`${well} mt-6 flex flex-1 flex-col`} aria-label="Personal dictionary example">
              <div className="mb-3 flex items-center justify-between px-1 text-[12px] font-semibold text-[#6b6780]"><span>Your dictionary</span><span>{WORDS.length} words</span></div>
              <ul className="flex flex-1 flex-col gap-2">
                {WORDS.map((it) => (
                  <li key={it.word} className="flex flex-1 items-center justify-between rounded-[16px] bg-white px-4 py-2.5 text-[15px] shadow-[0_8px_18px_-14px_rgba(40,30,150,0.55)]">
                    <span className="font-semibold text-[#17151d]">{it.word}</span>
                    <span className="rounded-full bg-[#efeaff] px-2.5 py-0.5 text-[11px] font-bold text-[#4b34e6]">{it.kind}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex items-center gap-2 rounded-full bg-white/70 px-4 py-2.5 text-[13.5px] text-[#8a859c]"><Plus className="h-4 w-4 text-[#4b34e6]" aria-hidden="true" />Add a word</p>
            </div>
          </motion.div>

          {/* snippets */}
          <motion.div {...pop(0.1)} className={card}>
            <Head Icon={Zap} small="Snippet library" title="Speak a cue, paste full text." text="Say the cue and Juskoe expands it." />
            <div className={`${well} mt-5 flex flex-1 flex-col justify-center gap-2`} aria-label="Snippet library example">
              {SNIPPETS.map((it) => (
                <div key={it.cue} className="flex items-center gap-3 rounded-[16px] bg-white px-4 py-2.5 shadow-[0_8px_18px_-14px_rgba(40,30,150,0.55)]">
                  <span className="shrink-0 rounded-full bg-[#efeaff] px-3 py-1 text-[12.5px] font-bold text-[#4b34e6]">{it.cue}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#8a859c]" aria-hidden="true" />
                  <span className="min-w-0 truncate text-[14px] font-semibold text-[#17151d]">{it.text}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* languages */}
          <motion.div {...pop(0.2)} className={card}>
            <Head Icon={Globe2} small="100+ languages" title="Speak in any language." text="Switch languages without any setup." />
            <div className={`${well} mt-5 flex flex-1 items-center`} aria-label="Language examples">
              <ul className="flex flex-wrap gap-2">
                {LANGS.map((l) => (
                  <li key={l} className="rounded-full bg-white px-3.5 py-1.5 text-[13.5px] font-semibold text-[#17151d] shadow-[0_8px_18px_-14px_rgba(40,30,150,0.55)]">{l}</li>
                ))}
                <li className="rounded-full bg-[#4b34e6] px-3.5 py-1.5 text-[13.5px] font-bold text-white">100+ in all</li>
              </ul>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
