import { motion, useReducedMotion } from "framer-motion";
import Navbar from "./Navbar";
import Footer from "./Footer";

export { HERO_TOP_PATHS } from "./heroTop";

/** The blue to lavender gradient of the home hero, shared by the header band and the bare page background. */
export const PAGE_GRADIENT = "linear-gradient(180deg, #4d86ff 0%, #7f9fff 22%, #b7aeff 52%, #e0d9ff 82%, #f2eeff 100%)";
/** The two soft glows laid over the gradient. */
export const PAGE_GLOWS =
  "radial-gradient(ellipse 55% 40% at 14% 14%, rgba(255,255,255,0.5), transparent 70%), radial-gradient(ellipse 50% 36% at 90% 22%, rgba(110,190,255,0.55), transparent 70%)";

interface PageShellProps {
  /** Header layout only. */
  eyebrow?: string;
  /** Header layout only. */
  title?: string[];
  accent?: string[];
  lead?: string;
  children: React.ReactNode;
  /** Kept for older callers. Every page now uses the same light body on the lavender base. */
  tone?: "light" | "dark";
  /**
   * "header" (default): gradient band with the big heading, then the body.
   * "bare": the same gradient as the page background with the content centred and no heading band (sign in, 404, hand-off pages).
   */
  layout?: "header" | "bare";
  /** Show the site footer. Default true. */
  footer?: boolean;
}

/**
 * Shared frame for the inner pages, in the same look as the home page:
 * floating navbar, the blue to lavender gradient header with the big heading, a soft lavender body, and the footer.
 * Body colour is #f2eeff, so cards on it are white with soft shadows and no borders.
 */
const PageShell = ({ eyebrow = "", title = [], accent = [], lead, children, layout = "header", footer = true }: PageShellProps) => {
  const reduce = useReducedMotion();
  const isAccent = (line: string) => accent.some((a) => line.toLowerCase().includes(a.toLowerCase()));

  if (layout === "bare") {
    return (
      <div className="on-light dust relative flex min-h-screen flex-col overflow-x-clip bg-[#f2eeff] text-[#17151d]" style={{ background: PAGE_GRADIENT }}>
        <Navbar />
        <div className="pointer-events-none absolute inset-0" aria-hidden="true" style={{ background: PAGE_GLOWS }} />
        <main className="relative flex flex-1 flex-col items-center justify-center px-5 pb-16 pt-28 md:px-8 lg:pt-32">{children}</main>
        {footer && <Footer />}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f2eeff]">
      <Navbar />
      <header className="on-light relative px-5 pb-24 pt-36 text-center md:pb-32 md:pt-44" style={{ background: PAGE_GRADIENT }}>
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true" style={{ background: PAGE_GLOWS }} />
        <div className="mx-auto max-w-3xl">
          <motion.span
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center rounded-full bg-white/70 px-4 py-2 text-[12.5px] font-bold uppercase tracking-[0.16em] text-[#3320c9] shadow-[0_8px_24px_-12px_rgba(40,30,160,0.5)] backdrop-blur"
          >
            {eyebrow}
          </motion.span>
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="cond mt-6 text-[clamp(2.6rem,7vw,5.6rem)] text-[#111]"
          >
            {title.map((line) => (
              <span key={line} className={`block ${isAccent(line) ? "text-[#3320c9]" : ""}`}>{line}</span>
            ))}
          </motion.h1>
          {lead && (
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mx-auto mt-6 max-w-2xl text-balance text-[clamp(1.02rem,1.7vw,1.2rem)] leading-relaxed text-[#2f2c44]"
            >
              {lead}
            </motion.p>
          )}
        </div>
      </header>
      <main className="on-light relative bg-[#f2eeff] text-[#17151d]">{children}</main>
      {footer && <Footer />}
    </div>
  );
};

export default PageShell;
