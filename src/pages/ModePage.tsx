import { Helmet } from "react-helmet-async";
import { Link, Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import PageShell from "@/components/PageShell";
import PlatformDownloadButton from "@/components/PlatformDownloadButton";
import { AiDemo, DemoPanel, GrammarDemo } from "@/components/home/ModeDemos";
import { MeetingDemo } from "@/components/home/MeetingAsk";

type ModeKey = "ai" | "grammar" | "notes" | "meetings" | "rewrite";

interface ModeContent {
  path: string;
  name: string;
  shortcut: string;
  title: string[];
  accent: string[];
  lead: string;
  steps: { t: string; d: string }[];
  /** A text example, for the modes that have no animated demo. */
  said?: string;
  result?: string;
  /** The animated demo shown instead of the text example. */
  demo?: ReactNode;
  note: string;
}

const MODES: Record<ModeKey, ModeContent> = {
  ai: {
    path: "/modes/ai",
    name: "AI mode",
    shortcut: "Win + Alt",
    title: ["One shortcut.", "Juskoe decides."],
    accent: ["decides."],
    lead: "Hold Win + Alt and say what you want. AI mode works out whether you are dictating, fixing grammar, rewriting selected text, asking a question or asking for a draft. No mode switching.",
    steps: [
      { t: "Hold Win + Alt", d: "Double tap to lock it on for longer thoughts, and tap to stop." },
      { t: "Say what you want", d: "Talk naturally. Juskoe uses your dictionary, snippets and what it remembers about your work." },
      { t: "It lands at your cursor", d: "The result is checked before it is pasted. If your voice was too unclear, Juskoe tells you instead of guessing." },
    ],
    demo: <DemoPanel label="Example: in a code editor, you ask for a function out loud and AI mode writes it at the cursor"><AiDemo /></DemoPanel>,
    note: "Free: 10 AI uses per day. Pro: unlimited voice.",
  },
  grammar: {
    path: "/modes/grammar",
    name: "Grammar mode",
    shortcut: "Win + Alt",
    title: ["Say it messy.", "Get it clean."],
    accent: ["clean."],
    lead: "Speak with the ums, restarts and rough grammar. Grammar mode returns the same words with spelling, grammar and punctuation corrected, and never changes what you meant.",
    steps: [
      { t: "Hold Win + Alt", d: "Just talk. Juskoe recognises when you are dictating something that needs fixing." },
      { t: "Meaning stays, mistakes go", d: "Spelling, grammar, capitals and punctuation are fixed. Lists and paragraphs are formatted." },
      { t: "Paste in place", d: "Clean text appears at your cursor in the app you are using." },
    ],
    demo: <DemoPanel label="Example: in Slack, you speak a messy sentence and Grammar mode pastes a clean one into the message box"><GrammarDemo /></DemoPanel>,
    note: "Free: 15 Grammar uses per day. Pro: unlimited voice.",
  },
  notes: {
    path: "/modes/notes",
    name: "Voice notes",
    shortcut: "Alt + N",
    title: ["Say it once.", "Find it later."],
    accent: ["later."],
    lead: "Press Alt + N and speak. The note is saved to your library only after a quality check, so junk never piles up. Filter by personal or meetings, search, edit with history and pin what matters.",
    steps: [
      { t: "Press Alt + N", d: "Speak your idea, task or reminder." },
      { t: "It is saved to your notes", d: "Notes stay on your computer. With Pro and Cloud Sync switched on they appear on your other devices too." },
      { t: "Ask about it later", d: "Ask Juskoe can answer from your notes and show which note it used." },
    ],
    said: "remind me to call the vendor about the invoice before friday",
    result: "Call the vendor about the invoice before Friday.",
    note: "Notes from meetings and personal notes live in one library.",
  },
  meetings: {
    path: "/modes/meetings",
    name: "Meetings",
    shortcut: "Alt + M",
    title: ["Meetings that", "write themselves."],
    accent: ["write themselves."],
    lead: "Press Alt + M to start. Juskoe records the room, or your microphone and the sound your computer plays on Zoom, Meet and Teams, shows the transcript as it happens, and ends with a summary, decisions and action items.",
    steps: [
      { t: "Press Alt + M", d: "One start button for in person and online meetings. Juskoe never joins the call, so nobody sees a bot." },
      { t: "Follow along", d: "A small overlay shows the live transcript, the time left in your plan and who is speaking. Names are filled in when the call window shows them." },
      { t: "Get the notes", d: "When you stop, you get a summary, the decisions and the action items. Export them as PDF, Word, Markdown or text." },
    ],
    demo: <MeetingDemo />,
    note: "Free: 1 hour of meeting notes per week. Pro: 2 hours per day. Online meetings work on Windows today.",
  },
  rewrite: {
    path: "/modes/rewrite",
    name: "Rewrite",
    shortcut: "Win + Alt",
    title: ["Select it.", "Say how to change it."],
    accent: ["change"],
    lead: "Select text in any app, hold Win + Alt and tell Juskoe what to do: make it shorter, more formal, friendlier or in another language. The selection is replaced in place.",
    steps: [
      { t: "Select the text", d: "Highlight a sentence, a paragraph or a whole draft." },
      { t: "Hold Win + Alt and instruct", d: "Say it the way you would tell a colleague." },
      { t: "The selection is rewritten", d: "The new version replaces the old one at your cursor." },
    ],
    said: "make this sound more professional",
    result: "Hello, I wanted to check whether you received my previous email.",
    note: "Selected text: \"Hey just checking if u saw my last mail?\"",
  },
};

const ModePage = ({ mode }: { mode: ModeKey }) => {
  const reduce = useReducedMotion();
  const m = MODES[mode];
  if (!m) return <Navigate to="/" replace />;
  const title = `${m.name} | Juskoe`;
  const description = m.lead;
  const others = (Object.keys(MODES) as ModeKey[]).filter((k) => k !== mode);

  return (
    <>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={`https://juskoe.com${m.path}`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Juskoe" />
        <meta property="og:image" content="https://juskoe.com/juskoe-logo.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="canonical" href={`https://juskoe.com${m.path}`} />
      </Helmet>

      <PageShell eyebrow={`${m.name} / ${m.shortcut}`} title={m.title} accent={m.accent} lead={m.lead}>
        <section className="mx-auto max-w-5xl px-5 py-20 md:py-28">
          <h2 className="display text-3xl text-[#17151d] md:text-4xl">How it works</h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {m.steps.map((s, i) => (
              <motion.li
                key={s.t}
                initial={reduce ? false : { opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                className="rounded-3xl border border-[#17151d]/10 bg-white p-6"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5424df] text-sm font-bold text-white">{i + 1}</span>
                <h3 className="mt-4 text-lg font-bold text-[#17151d]">{s.t}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#3d3950]">{s.d}</p>
              </motion.li>
            ))}
          </ol>

          {m.demo ? (
            <div className="mt-14">{m.demo}</div>
          ) : (
            <div className="mt-14 grid gap-5 md:grid-cols-2">
              <div className="rounded-3xl border border-[#17151d]/10 bg-white p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-[#5424df]">You say</p>
                <p className="mt-3 text-[18px] leading-relaxed text-[#17151d]">&ldquo;{m.said}&rdquo;</p>
              </div>
              <div className="rounded-3xl bg-[#12111a] p-6 text-white">
                <p className="text-xs font-bold uppercase tracking-wider text-violet-300">Juskoe writes</p>
                <p className="mt-3 text-[18px] leading-relaxed">{m.result}</p>
              </div>
            </div>
          )}
          <p className="mt-4 text-sm text-[#4b4760]">Illustrative example. {m.note}</p>

          <div className="mt-14 flex flex-col gap-3 sm:flex-row">
            <PlatformDownloadButton target="windows" variant="purple" />
            <PlatformDownloadButton target="mac" variant="black" />
          </div>

          <div className="mt-16 border-t border-[#17151d]/10 pt-10">
            <p className="text-sm font-bold uppercase tracking-widest text-[#4b4760]">More</p>
            <ul className="mt-4 flex flex-wrap gap-3">
              {others.map((k) => (
                <li key={k}>
                  <Link
                    to={MODES[k].path}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#17151d]/15 bg-white px-4 text-sm font-semibold text-[#17151d] transition-colors duration-200 hover:border-[#5424df] hover:bg-[#f3eeff]"
                  >
                    {MODES[k].name}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </PageShell>
    </>
  );
};

export default ModePage;

