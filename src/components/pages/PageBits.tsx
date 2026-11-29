import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import PlatformDownloadButton from "@/components/PlatformDownloadButton";
import Wordmark from "@/components/Wordmark";
import logo from "@/assets/juskoe-logo.png";

/** White card, big radius, soft indigo shadow, no border. Shared by the inner pages. */
export const CARD = "rounded-[32px] bg-white shadow-[0_30px_70px_-40px_rgba(60,40,180,0.5)]";

/** Form look shared by Login and Contact. */
export const FIELD_LABEL = "mb-2 block text-[13px] font-semibold text-[#17151d]";
export const FIELD_INPUT =
  "block h-[52px] w-full rounded-[14px] bg-white px-4 text-[16px] text-[#111] shadow-[0_1px_2px_rgba(30,20,100,0.06)] ring-1 ring-black/10 outline-none transition-shadow duration-200 placeholder:text-[#8a859c] focus:ring-[3px] focus:ring-[#3a22d8]/25 disabled:cursor-progress disabled:opacity-60";
export const LINK_BUTTON =
  "cursor-pointer rounded-md text-[13.5px] font-semibold text-[#3320c9] transition-colors duration-200 hover:text-[#4b34e6] hover:underline disabled:cursor-progress disabled:opacity-60";

/**
 * A small centred card for single-message pages (the 404 page, the web sign-in landing):
 * the Juskoe logo and wordmark on top, then an optional heading, then whatever the page puts inside.
 */
export const AuthCard = ({ title, children }: { title?: string; children: React.ReactNode }) => (
  <div className={`${CARD} w-full max-w-[460px] p-6 text-center sm:p-9`}>
    <Link to="/" aria-label="Juskoe home" className="inline-flex cursor-pointer items-center justify-center gap-2.5">
      <img src={logo} alt="" width={36} height={36} className="block h-9 w-9" draggable={false} />
      <Wordmark size={24} />
    </Link>
    {title && <h1 className="cond mt-6 text-[clamp(1.7rem,6.4vw,2.1rem)] text-[#111]">{title}</h1>}
    <div className={title ? "mt-3" : "mt-6"}>{children}</div>
  </div>
);

type LegalBlock = { kind: "p"; text: string } | { kind: "ul"; items: string[] };

/**
 * Turns the plain text of a legal section ("paragraph", blank line, "• item" lines) into blocks, in the same order.
 * Words are not changed: only the leading bullet glyph of a list line is dropped, because the list draws its own dot.
 */
export function parseLegalText(content: string): LegalBlock[] {
  const blocks: LegalBlock[] = [];
  for (const raw of content.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("•")) {
      const item = line.replace(/^•\s*/, "");
      const last = blocks[blocks.length - 1];
      if (last && last.kind === "ul") last.items.push(item);
      else blocks.push({ kind: "ul", items: [item] });
    } else {
      blocks.push({ kind: "p", text: line });
    }
  }
  return blocks;
}

/** One numbered section of a legal page: heading, paragraphs, bullets. Fades in once; plain with reduced motion. */
export const LegalSection = ({
  id,
  title,
  paragraphs,
  bullets,
  text,
  index = 0,
}: {
  id?: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Plain text with "•" list lines (see parseLegalText). Used when the section is stored as one string. */
  text?: string;
  index?: number;
}) => {
  const reduce = useReducedMotion();
  const blocks: LegalBlock[] = text
    ? parseLegalText(text)
    : [
        ...(paragraphs ?? []).map((t) => ({ kind: "p" as const, text: t })),
        ...(bullets ? [{ kind: "ul" as const, items: bullets }] : []),
      ];
  return (
    <motion.section
      id={id}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: Math.min(index, 3) * 0.05 }}
      className="mb-12 scroll-mt-28"
    >
      <h2 className="text-2xl font-bold text-[#17151d]">{title}</h2>
      {blocks.map((b, k) =>
        b.kind === "p" ? (
          <p key={k} className="mt-4 text-[16px] leading-[1.8] text-[#3d3950]">
            {b.text}
          </p>
        ) : (
          <ul key={k} className="mt-4 space-y-3">
            {b.items.map((item) => (
              <li key={item} className="flex gap-3 text-[16px] leading-[1.7] text-[#3d3950]">
                <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5424df]" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        )
      )}
    </motion.section>
  );
};

const MOTION = { div: motion.div, li: motion.li, article: motion.article } as const;

/** Fades and rises once when it scrolls into view. Renders plainly with reduced motion. */
export const Reveal = ({
  children,
  delay = 0,
  className = "",
  as = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: keyof typeof MOTION;
}) => {
  const reduce = useReducedMotion();
  const M = MOTION[as];
  if (reduce) {
    const Plain = as;
    return <Plain className={className}>{children}</Plain>;
  }
  return (
    <M
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </M>
  );
};

/** The one dark highlight block of a page: a call to download Juskoe. */
export const DownloadCta = ({ title, text }: { title: React.ReactNode; text: string }) => (
  <section className="on-dark px-5 pb-24 pt-4 md:pb-28">
    <Reveal className="relative mx-auto max-w-[1100px] overflow-hidden rounded-[44px] bg-[#121214] px-6 py-14 text-center text-white sm:px-12 md:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 50% 60% at 12% 0%, rgba(75,52,230,0.55), transparent 70%), radial-gradient(ellipse 45% 55% at 92% 100%, rgba(77,134,255,0.4), transparent 70%)",
        }}
      />
      <h2 className="cond relative mx-auto max-w-3xl text-[clamp(2.2rem,5.5vw,4.2rem)] text-white">{title}</h2>
      <p className="relative mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-white/70">{text}</p>
      <div className="relative mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <PlatformDownloadButton target="windows" variant="purple" />
        <PlatformDownloadButton target="mac" variant="white" />
      </div>
    </Reveal>
  </section>
);
