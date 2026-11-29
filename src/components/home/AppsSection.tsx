import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import AuraBlob from "../aura/AuraBlob";

/**
 * "Apps Juskoe works with". Juskoe types at the cursor, so it works in any app that takes text. These are examples,
 * not integrations with their own connection to each app.
 * Scrolling drives the whole animation: the icons start as one tight, overlapping row, spread out into a ring around
 * the Juskoe blob, and settle. Scrolling back up plays it in reverse.
 */
const APPS = [
  { name: "Cursor", src: "/icons/cursor.svg" },
  { name: "VS Code", src: "/icons/vscode.png" },
  { name: "Gmail", src: "/icons/gmail.svg" },
  { name: "Google Docs", src: "/icons/googledocs.svg" },
  { name: "WhatsApp", src: "/icons/whatsapp.svg" },
  { name: "Slack", src: "/icons/slack.svg" },
  { name: "Discord", src: "/icons/discord.svg" },
  { name: "Notion", src: "/icons/notion.svg" },
  { name: "Microsoft Word", src: "/icons/word.webp" },
  { name: "Microsoft Teams", src: "/icons/teams.webp" },
  { name: "Zoom", src: "/icons/zoom.svg" },
  { name: "ChatGPT", src: "/icons/chatgpt.svg" },
  { name: "Claude", src: "/icons/claude.svg" },
  { name: "Lovable", src: "/icons/lovable.png" },
  { name: "Figma", src: "/icons/figma.svg" },
  { name: "LinkedIn", src: "/icons/linkedin.svg" },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const ease = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

type Geo = { w: number; h: number; icon: number };

/** Points spread evenly along the ellipse (by distance, not by angle), so the sides are not more crowded than the top. */
const ringCache = new Map<string, { x: number; y: number }[]>();
function ring(g: Geo) {
  const rx = Math.min(g.w * 0.43, 470);
  const ry = Math.min(g.h * 0.37, 195);
  const key = `${Math.round(rx)}x${Math.round(ry)}`;
  const hit = ringCache.get(key);
  if (hit) return hit;
  const N = 720;
  const cum: number[] = [0];
  let px = rx * Math.cos(-Math.PI / 2), py = ry * Math.sin(-Math.PI / 2);
  for (let k = 1; k <= N; k++) {
    const a = (k / N) * Math.PI * 2 - Math.PI / 2;
    const x = rx * Math.cos(a), y = ry * Math.sin(a);
    cum.push(cum[k - 1] + Math.hypot(x - px, y - py));
    px = x; py = y;
  }
  const total = cum[N];
  const pts = APPS.map((_, i) => {
    const want = (i / APPS.length) * total;
    let k = 1;
    while (k < N && cum[k] < want) k++;
    const a = (k / N) * Math.PI * 2 - Math.PI / 2;
    return { x: rx * Math.cos(a), y: ry * Math.sin(a) };
  });
  ringCache.set(key, pts);
  return pts;
}

/** Where icon i sits in the tight row, and where it settles on the ring. */
function place(i: number, g: Geo) {
  const n = APPS.length;
  const step = g.icon * 0.42;
  const start = { x: (i - (n - 1) / 2) * step, y: ((i % 3) - 1) * 3, r: ((i % 5) - 2) * 5 };
  const pt = ring(g)[i];
  const end = { x: pt.x, y: pt.y, r: (((i * 37) % 25) - 12) * 0.9 };
  return { start, end };
}
const AppIcon = ({ i, app, p, g, settled }: { i: number; app: (typeof APPS)[number]; p: MotionValue<number>; g: Geo; settled: boolean }) => {
  const { start, end } = place(i, g);
  // each icon leaves the row a little after the one before it
  const t = (v: number) => ease((v - 0.04 - i * 0.012) / 0.5);
  const x = useTransform(p, (v) => lerp(start.x, end.x, t(v)));
  const y = useTransform(p, (v) => lerp(start.y, end.y, t(v)));
  const rotate = useTransform(p, (v) => lerp(start.r, end.r, t(v)));
  const scale = useTransform(p, (v) => lerp(0.9, 1, t(v)));
  const z = Math.round(100 - Math.abs(i - 7.5) * 6);
  return (
    <motion.div className="absolute left-1/2 top-1/2" style={{ x, y, rotate, scale, zIndex: z, marginLeft: -g.icon / 2, marginTop: -g.icon / 2, width: g.icon, height: g.icon }}>
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: 0.5, delay: i * 0.035, ease: [0.22, 1, 0.36, 1] }}
        className="h-full w-full"
      >
        <div
          className={`group relative flex h-full w-full cursor-default items-center justify-center rounded-[24%] bg-gradient-to-b from-white to-[#f1eeff] shadow-[0_22px_38px_-14px_rgba(60,40,200,0.55),inset_0_1px_0_#fff] ring-1 ring-[#7a63ff]/15 transition-transform duration-300 hover:scale-[1.14] ${settled ? "app-float" : ""}`}
          style={{ animationDelay: `${-(i % 6) * 0.7}s` }}
        >
          <img src={app.src} alt={app.name} width={64} height={64} draggable={false} loading="lazy" className="h-[56%] w-[56%] object-contain" />
          <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#17151d] px-3 py-1 text-[12px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100">{app.name}</span>
        </div>
      </motion.div>
    </motion.div>
  );
};

/** Soft discs behind the blob, like a spoken sound spreading out. No lines, nothing attached to the blob. */
const Discs = ({ p, g, settled }: { p: MotionValue<number>; g: Geo; settled: boolean }) => {
  const rx = Math.min(g.w * 0.43, 470);
  const ry = Math.min(g.h * 0.37, 195);
  const o = useTransform(p, [0.3, 0.8], [0, 1]);
  const sc = useTransform(p, [0.2, 0.8], [0.6, 1]);
  const disc = "absolute left-1/2 top-1/2 rounded-[50%]";
  return (
    <motion.div className="pointer-events-none absolute inset-0" style={{ opacity: o, scale: sc }} aria-hidden="true">
      <div className={disc} style={{ width: rx * 2.15, height: ry * 2.3, transform: "translate(-50%,-50%)", background: "radial-gradient(closest-side, rgba(122,99,255,0.10), rgba(122,99,255,0.04) 62%, transparent 100%)" }} />
      <div className={disc} style={{ width: rx * 1.35, height: ry * 1.4, transform: "translate(-50%,-50%)", background: "radial-gradient(closest-side, rgba(122,99,255,0.14), rgba(122,99,255,0.05) 65%, transparent 100%)" }} />
      <div className={disc} style={{ width: 260, height: 260, transform: "translate(-50%,-50%)", background: "radial-gradient(closest-side, rgba(150,120,255,0.38), rgba(150,120,255,0.10) 60%, transparent 100%)" }} />
      {settled && [0, 1, 2].map((k) => (
        <span key={k} className="ripple absolute left-1/2 top-1/2 -ml-[90px] -mt-[90px] block h-[180px] w-[180px] rounded-full border border-[#7a63ff]/30" style={{ animationDelay: `${k * 1.4}s` }} />
      ))}
    </motion.div>
  );
};
const AppsSection = () => {
  const reduce = !!useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geo>({ w: 1100, h: 520, icon: 72 });
  const [settled, setSettled] = useState(reduce);
  const still = useMotionValue(1);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const raw = reduce ? still : scrollYProgress;
  // the animation runs over the first 70% of the scroll; the rest is a short hold
  const p = useTransform(raw, [0, 0.7], [0, 1], { clamp: true });
  const blobO = useTransform(p, [0.22, 0.6], [0, 1]);
  const blobS = useTransform(p, [0.22, 0.7], [0.55, 1]);
  const msgO = useTransform(p, [0.72, 0.98], [0, 1]);
  const msgY = useTransform(p, [0.72, 0.98], [24, 0]);

  useMotionValueEvent(p, "change", (v) => setSettled(v > 0.92));

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const icon = r.width < 520 ? 48 : r.width < 900 ? 60 : 72;
      setGeo({ w: r.width, h: r.height, icon });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <section id="apps" ref={sectionRef} aria-label="Apps Juskoe works with" className="on-light relative bg-white" style={{ height: reduce ? "auto" : "230vh" }}>
      <div className={`${reduce ? "py-20" : "sticky top-0 h-[100svh]"} flex flex-col items-center overflow-hidden px-5 pb-6 pt-24 text-center md:pt-28`}>
        <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#4b34e6]">Apps Juskoe works with</p>
        <h2 className="cond mt-3 max-w-[22ch] text-balance text-[clamp(1.9rem,5.2vw,4.2rem)] uppercase text-[#111]">Your workspace. Your apps. One voice.</h2>
        <p className="mx-auto mt-3 max-w-[40rem] text-balance text-[clamp(0.9rem,1.5vw,1.1rem)] leading-relaxed text-[#4b4760]">
          From writing emails to building software, Juskoe works alongside the apps you already use. Just speak naturally and get things done without changing your workflow.
        </p>

        {/* the stage: a fixed box, so nothing around it moves while the icons do */}
        <div ref={stageRef} className="relative mt-2 w-full max-w-[1100px] flex-1 min-h-[300px]">
          <Discs p={p} g={geo} settled={settled && !reduce} />
          <motion.div className="absolute left-1/2 top-1/2 z-[60] -ml-[70px] -mt-[70px] h-[140px] w-[140px] sm:-ml-[85px] sm:-mt-[85px] sm:h-[170px] sm:w-[170px]" style={{ opacity: blobO, scale: blobS }} aria-hidden="true">
            <AuraBlob state={settled ? "listening" : "idle"} />
          </motion.div>
          {APPS.map((a, i) => <AppIcon key={`${a.name}-${geo.w}-${geo.icon}`} i={i} app={a} p={p} g={geo} settled={settled && !reduce} />)}
        </div>

        <motion.div style={reduce ? undefined : { opacity: msgO, y: msgY }} className="mx-auto max-w-[44rem] pb-2">
          <h3 className="cond text-[clamp(1.4rem,3.2vw,2.4rem)] uppercase text-[#3320c9]">One voice. Every workflow.</h3>
          <p className="mt-2 text-balance text-[clamp(0.85rem,1.3vw,1rem)] leading-relaxed text-[#4b4760]">
            Write, rewrite, dictate, and get things done across the applications you use every day. No constant app switching. No interrupted flow. Just Juskoe.
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default AppsSection;
