import { useReducedMotion } from "framer-motion";
import PlatformDownloadButton from "../PlatformDownloadButton";
import { usePlatform } from "@/lib/platform";
import HeroShowcase from "./HeroShowcase";
import { APP_LOGOS, HERO_PARAGRAPH, Keycap } from "./shared";
const HomeHero = () => {
  const reduce = useReducedMotion();
  // the keys of the visitor's computer: Command + Option on a Mac, Win + Alt everywhere else
  const keys = usePlatform() === "mac" ? ["\u2318", "\u2325"] : ["Win", "Alt"];
  const logos = [...APP_LOGOS, ...APP_LOGOS, ...APP_LOGOS];

  return (
    <section id="top" className="on-light relative isolate overflow-hidden" style={{ background: "linear-gradient(180deg, #4d86ff 0%, #7f9fff 14%, #b7aeff 34%, #e6e0ff 54%, #f3f0ff 62%, #c6b7ff 80%, #6a4df2 94%, #4b35e6 100%)" }}>
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true" style={{ background: "radial-gradient(ellipse 55% 34% at 14% 12%, rgba(255,255,255,0.5), transparent 70%), radial-gradient(ellipse 50% 32% at 90% 20%, rgba(110,190,255,0.6), transparent 70%)" }} />

      <div className="mx-auto flex max-w-[1240px] flex-col items-center px-5 pt-32 text-center md:pt-36">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-[13px] font-semibold text-[#2b2938] shadow-[0_8px_24px_-12px_rgba(40,30,160,0.5)] backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          Juskoe 1.0.1 for Windows and macOS
        </span>

        <h1 className="cond mt-6 text-[clamp(3.1rem,9.2vw,8rem)] text-[#3320c9]">
          Just voice.
          <span className="block text-[#111]">Nothing else.</span>
        </h1>
        <p className="mt-6 max-w-[34rem] text-balance text-[clamp(1.05rem,1.8vw,1.25rem)] leading-relaxed text-[#2f2c44]">
          Hold <Keycap loop className="mx-0.5 align-middle !text-[0.72em]">{keys[0]}</Keycap> <Keycap loop delay={0.12} className="mx-0.5 align-middle !text-[0.72em]">{keys[1]}</Keycap> and talk. Juskoe writes it, fixes it or answers it, right where your cursor is.
        </p>
        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-4 sm:w-auto sm:flex-row">
          <PlatformDownloadButton target="windows" variant="purple" className="!min-h-[54px] !px-8 !text-base" />
          <PlatformDownloadButton target="mac" variant="black" className="!min-h-[54px] !px-8 !text-base" />
        </div>

        {/* the scene: one request from voice to finished email, with Juskoe choosing the mode and reading your memory */}
        <p className="mt-14 max-w-[40rem] text-balance text-[15px] leading-relaxed text-[#2f2c44] sm:mt-16">
          {HERO_PARAGRAPH}
        </p>
        <HeroShowcase />
      </div>
      {/* the apps Juskoe writes into, looping */}
      <div className="pb-8 pt-10">
        <p className="mb-6 text-center text-[13px] font-semibold uppercase tracking-[0.2em] text-white/85">Writes into the apps you already use</p>
        <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_9%,#000_91%,transparent)]" aria-label="Apps where Juskoe works">
          <div className="marquee-third items-center" style={reduce ? { animation: "none" } : undefined}>
            {logos.map((app, k) => (
              <div key={`${app.name}-${k}`} className="mr-5 flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-[20px] bg-white shadow-[0_14px_30px_-14px_rgba(20,10,100,0.6)]" aria-hidden={k >= APP_LOGOS.length}>
                <img src={app.src} alt={k < APP_LOGOS.length ? app.name : ""} decoding="async" width={34} height={34} draggable={false} className="h-[34px] w-[34px] object-contain" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomeHero;

