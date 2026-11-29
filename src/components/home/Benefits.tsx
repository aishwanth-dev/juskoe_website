import { useLoop, SectionTag, SECTION_PAD } from "./shared";
import logo from "@/assets/juskoe-logo.png";

const Chip = ({ children }: { children: string }) => (
  <span className="mx-1 inline-flex translate-y-[-0.06em] items-center rounded-[22px] bg-[#f1f0f4] px-5 py-2 align-middle text-[0.52em] font-medium text-[#2b2938] shadow-[inset_0_-3px_0_rgba(0,0,0,0.04)]">{children}</span>
);

/** The big sentence under the hero. Plain and fully readable: nothing fades in with scrolling. */
export const Statement = () => (
  <section className={`bg-white px-5 ${SECTION_PAD}`}>
    <p className="mx-auto max-w-[1060px] text-center text-[clamp(1.8rem,4.2vw,3.5rem)] font-medium leading-[1.3] tracking-[-0.02em] text-[#111]">
      From fast <Chip>Dictation</Chip> to careful <Chip>Writing</Chip>, one shortcut puts every way you use your voice in one calm place, so you can take charge of your day in an app that stays out of your way.
    </p>
  </section>
);

const MODES = ["Dictation", "Grammar", "Rewrite", "Question", "Write"];

/** Card 1: Win + Alt, with a live waveform. */
const SpeakCard = () => (
  <div className="flex h-full flex-col items-center justify-between px-6 pb-9 pt-10 text-center">
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      <div className="eq flex h-[70px] items-center gap-[7px] text-[#4b34e6]" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
      <div className="flex items-center gap-2" aria-hidden="true">
        <span className="rounded-[12px] bg-white px-4 py-2 text-[15px] font-bold text-[#17151d] shadow-[0_4px_0_rgba(23,21,29,0.14)]">Win</span>
        <span className="text-[#6b6780]">+</span>
        <span className="rounded-[12px] bg-white px-4 py-2 text-[15px] font-bold text-[#17151d] shadow-[0_4px_0_rgba(23,21,29,0.14)]">Alt</span>
      </div>
    </div>
    <p className="text-[20px] font-medium leading-snug text-[#17151d]">Speak in any app,<br />let go to write</p>
  </div>
);

/** Card 2: the five things one shortcut does, taking turns. */
const ModesCard = () => {
  const [i] = useLoop(MODES.length, 1500);
  return (
    <div className="flex h-full flex-col items-center justify-between px-6 pb-9 pt-10 text-center">
      <p className="text-[20px] font-medium leading-snug text-[#17151d]">One shortcut,<br />the right action</p>
      <div className="flex flex-1 flex-col items-center justify-center gap-2.5" aria-hidden="true">
        {MODES.map((m, k) => (
          <span key={m} className={`rounded-full px-5 py-2 text-[14px] font-semibold transition-all duration-500 ${k === i ? "scale-110 bg-[#4b34e6] text-white shadow-[0_10px_24px_-8px_rgba(75,52,230,0.7)]" : "bg-white text-[#6b6780]"}`}>{m}</span>
        ))}
      </div>
      <p className="text-[13px] text-[#6b6780]">Juskoe works out which one you meant</p>
    </div>
  );
};

/** Card 3: meetings, on a colour wash like the photo card in the reference. */
const MeetingCard = () => {
  const [s] = useLoop(3600, 1000);
  const mm = String(Math.floor(((s + 2538) % 3600) / 60)).padStart(2, "0");
  const ss = String((s + 2538) % 60).padStart(2, "0");
  return (
    <div className="relative flex h-full flex-col items-center justify-end overflow-hidden px-6 pb-9 text-center text-white" style={{ background: "radial-gradient(circle at 25% 15%, #ffb0e6 0%, transparent 45%), radial-gradient(circle at 85% 35%, #6aa8ff 0%, transparent 50%), linear-gradient(170deg, #8f82ff 0%, #5a3df0 55%, #2a1aa8 100%)" }}>
      <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-black/25 px-3 py-1.5 text-[12px] font-semibold backdrop-blur"><span className="h-2 w-2 animate-pulse rounded-full bg-rose-300" aria-hidden="true" />Recording</span>
      <p className="cond text-[64px] leading-none tracking-tight tabular-nums" aria-label="Meeting timer">00:{mm}:{ss}</p>
      <span className="mt-3 inline-flex items-center rounded-full bg-white/20 px-4 py-1.5 text-[13px] font-semibold backdrop-blur">In person or online</span>
      <p className="mt-5 text-[20px] font-medium leading-snug">Meetings that<br />write themselves</p>
    </div>
  );
};

const QA = [
  { q: "What did we decide on pricing?", a: "Keep the price. Revisit in March." },
  { q: "What did I ask you yesterday?", a: "A reply to Ravi about the invoice." },
  { q: "Who owns the release notes?", a: "Priya, due Friday." },
];

/** Card 4: Ask Juskoe answering from your own records. */
const AskCard = () => {
  const [i] = useLoop(QA.length, 3200);
  return (
    <div className="flex h-full flex-col items-center justify-between px-6 pb-9 pt-10 text-center">
      <p className="text-[20px] font-medium leading-snug text-[#17151d]">Ask your own<br />notes and meetings</p>
      <div className="w-full flex-1 pt-6" aria-hidden="true">
        <div key={i} className="fade-up mx-auto w-[92%] rounded-[24px] bg-white p-4 text-left shadow-[0_18px_40px_-20px_rgba(40,30,140,0.35)]">
          <p className="ml-auto w-fit max-w-[88%] rounded-[16px] rounded-br-[5px] bg-[#17151d] px-3.5 py-2 text-[13px] text-white">{QA[i].q}</p>
          <div className="mt-3 flex items-start gap-2">
            <img src={logo} alt="" width={26} height={26} className="mt-0.5 h-[26px] w-[26px] rounded-[8px]" />
            <p className="rounded-[16px] rounded-tl-[5px] bg-[#f1eeff] px-3.5 py-2 text-[13px] text-[#2b2938]">{QA[i].a}</p>
          </div>
        </div>
      </div>
      <p className="text-[13px] text-[#6b6780]">Answers come from what you saved</p>
    </div>
  );
};

export const Benefits = () => (
  <section id="features" className={`bg-white px-5 ${SECTION_PAD}`}>
    <div className="mx-auto max-w-[1240px] text-center">
      <SectionTag n="01">Features</SectionTag>
      <h2 className="cond mt-4 text-[clamp(2.4rem,6.6vw,5.4rem)] text-[#111]">One shortcut. Every app.</h2>
      <p className="mx-auto mt-5 max-w-[40rem] text-[17px] leading-relaxed text-[#2f2c44]">
        Juskoe turns your voice into finished text, notes and meeting summaries without leaving the app you are in.
      </p>
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[SpeakCard, ModesCard, MeetingCard, AskCard].map((Card, k) => (
          <div key={k} className="soft-card h-[400px] overflow-hidden" style={k === 2 ? { background: "transparent" } : undefined}>
            <Card />
          </div>
        ))}
      </div>
    </div>
  </section>
);
