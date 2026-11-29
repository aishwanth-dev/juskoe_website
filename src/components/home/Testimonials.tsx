// PLACEHOLDER CONTENT: replace with real reviews and real Microsoft Store / Trustpilot figures before public launch.
// Every name, role, quote and rating number below is invented for the design. Do not publish them as real customer feedback,
// and do not add Review or AggregateRating structured data for them.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import { AppleIcon, WindowsIcon } from "../PlatformDownloadButton";
import { SECTION_PAD, SectionTag } from "./shared";
import { TrustpilotWidget, ZeroRating } from "./TrustpilotWidget";

type Tone = "dark" | "blue" | "violet" | "lavender" | "white";

export interface Review {
  name: string;
  role: string;
  text: string;
  tone: Tone;
  /** The grid slot on large screens (see `.testi-grid` in index.css). */
  slot: "c1" | "c2" | "c3" | "c4" | "c5";
  /** Rest angle in degrees on large screens. */
  tilt: number;
}

export const REVIEWS: Review[] = [
  { name: "Rohan Mehta", role: "Software Engineer", slot: "c1", tone: "dark", tilt: -2, text: "I put the cursor in VS Code, ask for a small function out loud and it shows up right there. For little things it is quicker than opening a chat window." },
  { name: "Arjun Nair", role: "Startup Founder", slot: "c2", tone: "blue", tilt: 2, text: "The meeting notes save me the half hour after every call. I get the summary, the decisions and who does what, and I can ask about last week's meeting later." },
  { name: "Kavya Reddy", role: "Freelance Writer", slot: "c3", tone: "violet", tilt: -1.5, text: "I write client emails by talking now. The grammar comes out right and it leaves my wording alone, which matters more to me than I expected." },
  { name: "Ananya Iyer", role: "Product Manager", slot: "c4", tone: "lavender", tilt: 1.5, text: "I hold Win + Alt, say what I mean and it lands in Slack cleaned up. I have stopped retyping my own sentences, which was most of what I wanted." },
  { name: "Sneha Patel", role: "Customer Support Lead", slot: "c5", tone: "white", tilt: -2, text: "Our team answers in WhatsApp and Gmail all day. Speaking the reply and having it pasted at the cursor has cut a lot of typing for all of us." },
];

/** Real store figures. There are no ratings yet, so both stores show an honest zero. Update when real reviews exist. */
export const RATINGS = {
  microsoftStore: { score: "0.0", count: "0 reviews" },
  trustpilot: { score: "0.0", count: "0 reviews", site: "juskoe.com" },
} as const;

/** Where each card sits in the pile before it is dealt: a small turn and nudge, so the stack looks hand-squared. */
const PILE = [
  { r: -9, x: -7, y: 5 },
  { r: 6, x: 6, y: 2 },
  { r: -4, x: -3, y: -2 },
  { r: 9, x: 7, y: -5 },
  { r: -6, x: 0, y: -8 },
];
const DEAL_SPRING = { type: "spring", stiffness: 110, damping: 16, mass: 0.9 } as const;
type Offset = { x: number; y: number };

const TONES: Record<Tone, { box: string; style?: CSSProperties; text: string; sub: string; star: string; chip: string; avatar: string }> = {
  dark: { box: "ring-1 ring-white/10", style: { background: "linear-gradient(180deg, #34343b 0%, #17171b 55%, #0d0d10 100%)" }, text: "text-white", sub: "text-white/55", star: "text-white", chip: "bg-white/15 text-white", avatar: "bg-white/15 text-white" },
  blue: { box: "", style: { background: "linear-gradient(160deg, #4a32e8 0%, #3a22d8 55%, #2a17ad 100%)" }, text: "text-white", sub: "text-white/65", star: "text-white", chip: "bg-white/20 text-white", avatar: "bg-white/20 text-white" },
  violet: { box: "", style: { background: "linear-gradient(160deg, #9a52f0 0%, #b447e0 55%, #cf3fcf 100%)" }, text: "text-white", sub: "text-white/70", star: "text-white", chip: "bg-white/25 text-white", avatar: "bg-white/25 text-white" },
  lavender: { box: "", style: { background: "linear-gradient(170deg, #e4e5ff 0%, #f1ecff 55%, #ffffff 100%)" }, text: "text-[#17151d]", sub: "text-[#6b6780]", star: "text-[#4b34e6]", chip: "bg-[#8f86ff] text-white", avatar: "bg-[#4b34e6] text-white" },
  white: { box: "", style: { background: "linear-gradient(165deg, #ffffff 0%, #ddd8ff 55%, #b3aaff 100%)" }, text: "text-[#17151d]", sub: "text-[#4b4760]", star: "text-[#4b34e6]", chip: "bg-[#4b34e6] text-white", avatar: "bg-[#17151d] text-white" },
};

/** True from 1024px up, where the cards are tilted and placed around the heading. Below that they stack with no tilt. */
function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return wide;
}

const Stars = ({ cls }: { cls: string }) => (
  <div className={`flex gap-1 ${cls}`} role="img" aria-label="5 out of 5 stars">
    {[0, 1, 2, 3, 4].map((k) => <Star key={k} className="h-[18px] w-[18px] fill-current" aria-hidden="true" />)}
  </div>
);

const initials = (name: string) => name.split(" ").map((p) => p[0]).join("").slice(0, 2);

interface CardProps {
  r: Review;
  index: number;
  wide: boolean;
  reduce: boolean;
  /** True once the section has scrolled into view: the pile is dealt out. */
  dealt: boolean;
  /** Distance from this card's grid slot to the pile. Null until measured, so the card stays hidden instead of flashing. */
  pile: Offset | null;
  cardRef: (el: HTMLElement | null) => void;
}

const Card = ({ r, index, wide, reduce, dealt, pile, cardRef }: CardProps) => {
  const t = TONES[r.tone];
  const rest = wide ? r.tilt : 0;
  const p = PILE[index % PILE.length];
  // Reduced motion: the final layout straight away, no pile, no deal, no hover lift (the rest angle is set in `style` below).
  // Otherwise the card starts in the pile (translated to the pile spot, turned, a little smaller) and springs to its grid slot.
  const motionProps = reduce
    ? {}
    : {
        initial: false as const,
        animate: dealt
          ? { x: 0, y: 0, rotate: rest, scale: 1, opacity: 1 }
          : { x: (pile?.x ?? 0) + p.x, y: (pile?.y ?? 0) + p.y, rotate: p.r, scale: 0.9, opacity: pile ? 1 : 0 },
        transition: dealt ? { ...DEAL_SPRING, delay: 0.1 + index * 0.11 } : { duration: 0 },
        whileHover: dealt ? { y: -6 } : undefined,
      };
  return (
    <motion.article
      ref={cardRef}
      {...motionProps}
      className={`testi-${r.slot} flex min-h-[250px] flex-col justify-between rounded-[30px] p-6 text-left shadow-[0_30px_60px_-34px_rgba(0,0,0,0.9)] ${t.box} ${t.text}`}
      style={{ ...t.style, ...(reduce ? { rotate: rest } : null) }}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className={`flex h-9 w-9 items-center justify-center rounded-[12px] ${t.chip}`}><Quote className="h-4 w-4 fill-current" aria-hidden="true" /></span>
          <Stars cls={t.star} />
        </div>
        <p className="mt-5 text-[15px] leading-[1.55]">{r.text}</p>
      </div>
      <footer className="mt-6 flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${t.avatar}`} aria-hidden="true">{initials(r.name)}</span>
        <span className="leading-tight"><b className="block text-[14px]">{r.name}</b><span className={`text-[12.5px] ${t.sub}`}>{r.role}</span></span>
      </footer>
    </motion.article>
  );
};

/** One of the three store blocks under the heading. */
const Badge = ({ icon, name, line, tone }: { icon: React.ReactNode; name: string; line: React.ReactNode; tone: string }) => (
  <div className="flex items-center gap-3 rounded-[18px] bg-white/[0.07] py-2.5 pl-2.5 pr-5 text-left ring-1 ring-white/10">
    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] ${tone}`}>{icon}</span>
    <span className="leading-tight">
      <b className="block text-[13.5px] text-white">{name}</b>
      <span className="text-[12.5px] text-white/65">{line}</span>
    </span>
  </div>
);

export const Testimonials = ({ reviews = REVIEWS }: { reviews?: Review[] }) => {
  const reduce = !!useReducedMotion();
  const wide = useWide();
  const gridRef = useRef<HTMLDivElement>(null);
  const cardEls = useRef<(HTMLElement | null)[]>([]);
  const firstRef = useRef<HTMLElement | null>(null);
  const [piles, setPiles] = useState<Offset[] | null>(null);

  // Deal once. On wide screens the pile sits at the centre of the grid (over the heading), so the grid itself is the trigger.
  // Below 1024px the cards are a column, the pile sits at the first card and the rest are dealt down from it, so the first card is.
  const gridIn = useInView(gridRef, { once: true, margin: "0px 0px -80px 0px", amount: 0.2 });
  const firstIn = useInView(firstRef, { once: true, margin: "0px 0px -80px 0px", amount: 0.5 });
  const dealt = reduce || (wide ? gridIn : firstIn);

  // Where each slot is relative to the pile. offset* ignore transforms, and the grid is the offsetParent (it is `relative`).
  const measure = useCallback(() => {
    const grid = gridRef.current;
    const first = cardEls.current[0];
    if (!grid || !first) return;
    const cx = grid.offsetWidth / 2;
    const cy = wide ? grid.offsetHeight / 2 : first.offsetTop + first.offsetHeight / 2;
    setPiles(
      cardEls.current.map((el) => (el ? { x: cx - (el.offsetLeft + el.offsetWidth / 2), y: cy - (el.offsetTop + el.offsetHeight / 2) } : { x: 0, y: 0 })),
    );
  }, [wide]);

  useLayoutEffect(() => {
    if (reduce) return;
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, reduce, reviews.length]);

  return (
    <section id="testimonials" className={`testimonials on-dark overflow-x-clip px-5 text-white ${SECTION_PAD}`} style={{ background: "#121214" }} aria-label="Testimonials">
      <div ref={gridRef} className="testi-grid relative mx-auto max-w-[1240px]">
        <motion.div
          className="testi-mid text-center"
          initial={false}
          animate={{ opacity: reduce || !wide || dealt ? 1 : 0 }}
          transition={{ duration: 0.5, delay: dealt && wide ? 0.5 : 0 }}
        >
          <SectionTag n="08" dark>Testimonials</SectionTag>
          <h2 className="cond mt-4 text-[clamp(2rem,3.2vw,2.9rem)] text-white">Trusted by professionals, loved by everyone.</h2>
          <p className="mx-auto mt-5 max-w-[30rem] text-[16px] leading-relaxed text-white/70">See how people from every kind of work use their voice to write, take notes and run meetings with Juskoe.</p>
          <div className="mt-7 flex flex-wrap items-stretch justify-center gap-3">
            <Badge tone="bg-white text-[#17151d]" icon={<WindowsIcon className="h-5 w-5" />} name="Microsoft Store" line={<><span className="block"><ZeroRating /></span><span className="block">No reviews yet</span></>} />
            {/* Trustpilot: zero state until the TrustBox values are pasted into src/lib/trustpilot.ts */}
            <TrustpilotWidget />
            <Badge tone="bg-white text-[#17151d]" icon={<AppleIcon className="h-5 w-5" />} name="Apple" line={<span className="rounded-full bg-white/15 px-2 py-0.5 text-[11.5px] font-bold text-white">Coming soon</span>} />
          </div>
        </motion.div>
        {reviews.map((r, i) => (
          <Card
            key={r.name}
            r={r}
            index={i}
            wide={wide}
            reduce={reduce}
            dealt={dealt}
            pile={piles?.[i] ?? null}
            cardRef={(el) => {
              cardEls.current[i] = el;
              if (i === 0) firstRef.current = el;
            }}
          />
        ))}
      </div>
    </section>
  );
};

export default Testimonials;
