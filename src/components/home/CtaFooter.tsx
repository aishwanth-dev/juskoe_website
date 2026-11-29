import { Link } from "react-router-dom";
import { Linkedin, Mail, Phone } from "lucide-react";
import logo from "@/assets/juskoe-logo.png";
import Wordmark from "../Wordmark";
import PlatformDownloadButton from "../PlatformDownloadButton";
import { CONTACT } from "@/lib/contact";

const FLOATERS = [
  { src: "/icons/gmail.svg", name: "Gmail", cls: "left-[6%] top-[18%] sm:left-[17%]", r: -8, d: "0s" },
  { src: "/icons/slack.svg", name: "Slack", cls: "right-[6%] top-[8%] sm:right-[17%]", r: 7, d: "-1.6s" },
  { src: "/icons/whatsapp.svg", name: "WhatsApp", cls: "left-[3%] top-[56%] sm:left-[10%]", r: 6, d: "-3s" },
  { src: "/icons/notion.svg", name: "Notion", cls: "right-[4%] top-[50%] sm:right-[11%]", r: -6, d: "-4.2s" },
];

/** Closing call to action on the dark base, ending in the footer colour so there is no seam. */
export const FinalCta = () => (
  <section className="on-dark relative overflow-hidden px-5 pb-28 pt-16 text-center text-white" style={{ background: "linear-gradient(180deg, #121214 0%, #121214 60%, #1b1348 100%)" }}>
    <div className="relative mx-auto max-w-[900px] py-10">
      {FLOATERS.map((f) => (
        <div key={f.name} className={`bob absolute z-10 flex h-[58px] w-[58px] items-center justify-center rounded-[18px] bg-white shadow-[0_18px_36px_-14px_rgba(0,0,0,0.7)] sm:h-[68px] sm:w-[68px] ${f.cls}`} style={{ ["--r" as string]: `${f.r}deg`, animationDelay: f.d }} aria-hidden="true">
          <img src={f.src} alt="" width={34} height={34} loading="lazy" className="h-8 w-8 object-contain" draggable={false} />
        </div>
      ))}
      <h2 className="cond relative text-[clamp(3.6rem,13vw,9.6rem)]">
        <span className="block bg-gradient-to-b from-white to-[#d7ccff] bg-clip-text text-transparent">Speak.</span>
        <span className="block bg-gradient-to-b from-white to-[#d7ccff] bg-clip-text text-transparent">Write.</span>
        <span className="block bg-gradient-to-b from-[#c9bcff] to-[#6b55f5] bg-clip-text text-transparent">Done.</span>
      </h2>
      <p className="relative mx-auto mt-6 max-w-[30rem] text-[17px] leading-relaxed text-white/70">Download Juskoe, hold Win + Alt, and say your first sentence.</p>
      <div className="relative mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
        <PlatformDownloadButton target="windows" variant="purple" className="!min-h-[56px] !px-8 !text-base" />
        <PlatformDownloadButton target="mac" variant="black" className="!min-h-[56px] !px-8 !text-base" />
      </div>
    </div>
  </section>
);

const columns: { title: string; links: { label: string; to: string }[] }[] = [
  { title: "Product", links: [{ label: "Features", to: "/#features" }, { label: "Meetings", to: "/#meetings" }, { label: "Pricing", to: "/#pricing" }, { label: "Download", to: "/download" }, { label: "FAQ", to: "/#faq" }] },
  { title: "Modes", links: [{ label: "AI mode", to: "/modes/ai" }, { label: "Grammar mode", to: "/modes/grammar" }, { label: "Notes", to: "/modes/notes" }, { label: "Meetings", to: "/modes/meetings" }, { label: "Rewrite", to: "/modes/rewrite" }] },
  { title: "Company", links: [{ label: "About", to: "/about" }, { label: "Contact", to: "/contact" }, { label: "Privacy policy", to: "/privacy" }, { label: "Terms of service", to: "/terms" }] },
];

const linkClass = "inline-flex min-h-[32px] cursor-pointer items-center text-[15px] text-white/70 transition-colors duration-200 hover:text-white";

/** Footer: links on top, then the name across the full width, cut off at the bottom and softened with a blur. */
export const SiteFooter = () => (
  <footer className="on-dark relative overflow-hidden text-white" style={{ background: "linear-gradient(180deg, #1b1348 0%, #2a1c8f 55%, #4a30d8 100%)" }}>
    <div className="mx-auto max-w-[1240px] px-5 pt-16">
      <div className="grid gap-12 md:grid-cols-[1.3fr_repeat(3,1fr)]">
        <div>
          <Link to="/" className="inline-flex cursor-pointer items-center gap-3" aria-label="Juskoe home">
            <img src={logo} alt="" width={44} height={44} className="h-11 w-11" />
            <Wordmark size={28} color="#ffffff" />
          </Link>
          <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-white/70">Just voice. Nothing else. A voice layer for Windows and macOS.</p>
          <ul className="mt-5 space-y-2 text-[14.5px] text-white/75">
            <li><a href={CONTACT.phoneHref} className="inline-flex cursor-pointer items-center gap-2.5 transition-colors duration-200 hover:text-white"><Phone className="h-4 w-4 text-[#b9a9ff]" aria-hidden="true" />{CONTACT.phone}</a></li>
          </ul>
          <div className="mt-5 flex items-center gap-2">
            <a href={`mailto:${CONTACT.email}`} aria-label="Email support" className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[14px] bg-white/10 transition-colors duration-200 hover:bg-white/20"><Mail className="h-5 w-5" aria-hidden="true" /></a>
            <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" aria-label="Juskoe on LinkedIn" className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[14px] bg-white/10 transition-colors duration-200 hover:bg-white/20"><Linkedin className="h-5 w-5" aria-hidden="true" /></a>
          </div>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h4 className="text-[13px] font-bold uppercase tracking-[0.16em] text-[#b9a9ff]">{col.title}</h4>
            <ul className="mt-4 space-y-1.5">{col.links.map((l) => (<li key={l.label}><Link to={l.to} className={linkClass}>{l.label}</Link></li>))}</ul>
          </nav>
        ))}
      </div>
      <div className="mt-12 flex flex-wrap items-center justify-between gap-3 pt-2 text-[13.5px] text-white/60">
        <p>&copy; {new Date().getFullYear()} Juskoe.</p>
      </div>
    </div>

    {/* The name, edge to edge. The text is stretched to the exact width of the screen. */}
    <div className="relative mt-6 select-none" aria-hidden="true">
      <div className="overflow-hidden">
        <svg viewBox="0 0 1000 300" preserveAspectRatio="none" className="block w-full" style={{ aspectRatio: "1000 / 300", height: "auto" }}>
          <defs>
            <linearGradient id="foot-word" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f6f1ff" />
              <stop offset="0.5" stopColor="#b7a4ff" />
              <stop offset="1" stopColor="#6a4df2" />
            </linearGradient>
          </defs>
          <text x="0" y="262" textLength="1000" lengthAdjust="spacingAndGlyphs" fill="url(#foot-word)" style={{ fontFamily: "'Lexend Variable','Lexend','Switzer',sans-serif", fontWeight: 700, fontSize: 290 }}>juskoe.</text>
        </svg>
      </div>
      {/* the bottom edge melts away */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%]" style={{ backdropFilter: "blur(9px)", WebkitBackdropFilter: "blur(10px)", WebkitMaskImage: "linear-gradient(to top, #000 0%, #000 25%, transparent 100%)", maskImage: "linear-gradient(to top, #000 0%, #000 25%, transparent 100%)" }} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%]" style={{ background: "linear-gradient(to top, #4a30d8 0%, rgba(74,48,216,0.75) 30%, rgba(74,48,216,0) 100%)" }} />
    </div>
  </footer>
);
