import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { Check } from "lucide-react";

/** One word of the messy sentence. When the scroll passes [a, b] a line is drawn through it and it fades back. */
const Tok = ({ p, a, b, children, struck = false }: { p: MotionValue<number>; a: number; b: number; children: ReactNode; struck?: boolean }) => {
  const line = useTransform(p, [a, b], [0, 1], { clamp: true });
  const fade = useTransform(p, [b, b + 0.1], [1, 0.3], { clamp: true });
  const color = useTransform(p, [a, b], ["#111111", "#8a859c"], { clamp: true });
  if (!struck) return <span className="mx-[0.14em] inline-block">{children}</span>;
  return (
    <motion.span style={{ opacity: fade, color }} className="relative mx-[0.14em] inline-block">
      {children}
      <motion.i style={{ scaleX: line }} className="absolute -left-[3%] -right-[3%] top-[55%] h-[0.085em] origin-left rounded-full bg-[#ff3d68]" aria-hidden="true" />
    </motion.span>
  );
};

/**
 * "You say it messy. Juskoe writes it clean." The sentence on screen is what was said, with the false start and the
 * fillers. As you scroll, they get struck out one by one and the clean sentence resolves underneath. With reduced
 * motion the finished state is shown at once.
 */
const CorrectionScroll = () => {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.35 });
  const still = useMotionValue(1);
  const p = reduce ? still : smooth;

  const cleanOpacity = useTransform(p, [0.6, 0.78], [0, 1], { clamp: true });
  const cleanY = useTransform(p, [0.6, 0.78], [26, 0], { clamp: true });
  const cleanBlur = useTransform(p, [0.6, 0.78], ["blur(10px)", "blur(0px)"], { clamp: true });
  const badgeOpacity = useTransform(p, [0.8, 0.92], [0, 1], { clamp: true });
  const hintOpacity = useTransform(p, [0, 0.1], [1, 0], { clamp: true });

  const body = (
    <div className="mx-auto flex h-full max-w-[1100px] flex-col items-center justify-center px-5 text-center">
      <p className="text-[13px] font-bold uppercase tracking-[0.2em] text-[#4b34e6]">What you say is not what you write</p>
      <h2 className="cond mt-4 text-[clamp(2.2rem,5.4vw,4.6rem)] text-[#111]">Say it messy.<span className="block">Juskoe writes it clean.</span></h2>

      <div className="mt-12 w-full rounded-[40px] bg-[#f4f4f6] px-6 py-10 sm:px-12 sm:py-14">
        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#8a859c]">You said</p>
        <p className="mt-4 text-[clamp(1.5rem,3.8vw,2.9rem)] font-medium leading-[1.45] tracking-[-0.02em]" aria-label="um so lets meet at two no wait actually three pm tomorrow okay">
          <Tok p={p} a={0.1} b={0.2} struck>um</Tok>
          <Tok p={p} a={0.15} b={0.24} struck>so</Tok>
          <Tok p={p} a={0} b={0}>lets meet at</Tok>
          <Tok p={p} a={0.28} b={0.38} struck>two</Tok>
          <Tok p={p} a={0.36} b={0.48} struck>no wait actually</Tok>
          <Tok p={p} a={0} b={0}>three pm tomorrow</Tok>
          <Tok p={p} a={0.46} b={0.56} struck>okay</Tok>
        </p>

        <div className="mx-auto my-8 h-px w-24 bg-[#dcd9e6]" aria-hidden="true" />

        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#4b34e6]">Juskoe writes</p>
        <motion.p style={{ opacity: cleanOpacity, y: cleanY, filter: cleanBlur }} className="mt-4 text-[clamp(1.7rem,4.4vw,3.4rem)] font-semibold leading-[1.2] tracking-[-0.025em] text-[#17151d]">
          Let&apos;s meet at 3 p.m. tomorrow.
        </motion.p>
        <motion.span style={{ opacity: badgeOpacity }} className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-[#2b2938] shadow-[0_8px_20px_-10px_rgba(60,40,180,0.5)]">
          <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          The false start, the fillers and the punctuation, all handled
        </motion.span>
      </div>
      {!reduce && <motion.p style={{ opacity: hintOpacity }} className="mt-6 text-[13px] text-[#6b6780]">Keep scrolling</motion.p>}
    </div>
  );

  if (reduce) return <section aria-label="Say it messy, Juskoe writes it clean" className="on-light bg-white px-0 py-24">{body}</section>;
  return (
    <section aria-label="Say it messy, Juskoe writes it clean" className="on-light bg-white">
      <div ref={ref} className="relative h-[230vh]">
        <div className="sticky top-0 h-[100svh] pt-16">{body}</div>
      </div>
    </section>
  );
};

export default CorrectionScroll;
