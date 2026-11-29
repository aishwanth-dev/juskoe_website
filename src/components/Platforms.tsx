import { Check, Info } from "lucide-react";
import PlatformDownloadButton, { AppleIcon, WindowsIcon } from "./PlatformDownloadButton";
import CommunityStats from "./CommunityStats";

const WIN = ["Win + Alt voice, Alt + N notes, Alt + M meetings", "In person and online meetings (Zoom, Meet, Teams)", "Windows 10 and later"];
const MAC = ["Same voice, notes and Ask Juskoe", "In person meetings", "Online meetings are Windows only for now"];

/** The two download cards: soft gradient behind, borderless white cards, like the rest of the site. */
const Platforms = ({ id = "download", showStats = true }: { id?: string; showStats?: boolean }) => (
  <section
    id={id}
    className="on-light relative overflow-hidden px-5 pb-28 pt-32 text-[#17151d]"
    style={{ background: "linear-gradient(180deg, #4d86ff 0%, #86a4ff 22%, #c4b6ff 52%, #efeaff 80%, #f2eeff 100%)" }}
  >
    <div className="relative mx-auto max-w-5xl">
      <div className="text-center">
        <p className="text-[13px] font-bold uppercase tracking-[0.2em] text-white/90">Download Juskoe 1.0.1</p>
        <h2 className="cond mt-4 text-[clamp(2.8rem,8vw,6.2rem)] text-white">Pick your desktop.</h2>
      </div>

      <div className="mx-auto mt-12 grid max-w-4xl gap-4 md:grid-cols-2">
        {[
          { key: "win", title: "Windows", tag: "Available", tagCls: "bg-emerald-100 text-emerald-700", icon: <span className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-[#0078d4] text-white"><WindowsIcon className="h-6 w-6" /></span>, items: WIN, target: "windows" as const, variant: "purple" as const },
          { key: "mac", title: "macOS", tag: "Beta, Apple Silicon", tagCls: "bg-amber-100 text-amber-800", icon: <span className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-black text-white"><AppleIcon className="h-6 w-6" /></span>, items: MAC, target: "mac" as const, variant: "black" as const },
        ].map((c) => (
          <div key={c.key} className="flex flex-col rounded-[38px] bg-white p-7 shadow-[0_30px_60px_-34px_rgba(40,30,160,0.5)] sm:p-9">
            <div className="flex items-center justify-between">
              {c.icon}
              <span className={`rounded-full px-3 py-1 text-[12px] font-bold uppercase tracking-wider ${c.tagCls}`}>{c.tag}</span>
            </div>
            <h3 className="cond mt-6 text-[2.4rem] text-[#111]">{c.title}</h3>
            <ul className="mt-4 flex-1 space-y-2.5">
              {c.items.map((w) => (
                <li key={w} className="flex items-start gap-3 text-[15px] text-[#2b2938]">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#4b34e6]" aria-hidden="true" />
                  {w}
                </li>
              ))}
            </ul>
            <PlatformDownloadButton target={c.target} variant={c.variant} className="mt-8 w-full" />
          </div>
        ))}
      </div>

      <p className="mx-auto mt-8 flex max-w-2xl items-start justify-center gap-2 text-center text-sm text-[#4b4760]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Downloads open the latest release on GitHub. You sign in once, and the free plan needs no card.
      </p>

      {showStats && <CommunityStats />}
    </div>
  </section>
);

export default Platforms;
