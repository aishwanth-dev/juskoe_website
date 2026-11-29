import { useEffect, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SmartDownloadButton } from "../PlatformDownloadButton";
import { startProCheckout } from "@/lib/checkout";
import { useAuth } from "@/hooks/useAuth";
import { FAQS } from "../faqData";
import { SectionTag, SECTION_PAD } from "./shared";

/* Location-aware pricing (same rule as before: an India timezone shows rupees). */
const useIsIndia = () => {
  const [isIndia, setIsIndia] = useState(false);
  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (tz.startsWith("Asia/Kolkata") || tz.startsWith("Asia/Calcutta")) setIsIndia(true);
    } catch {
      /* not India */
    }
  }, []);
  return isIndia;
};

const FREE_LIMITS = ["10 AI uses per day", "15 Grammar uses per day", "Meeting notes up to 1 hour per week"];
const FREE_INCLUDES = ["Win + Alt voice in any app", "AI mode on one shortcut", "Alt + N voice notes", "Alt + M meetings, in person or online"];
const PRO_LIMITS = ["Unlimited voice", "Meeting notes up to 2 hours per day", "Cloud sync of notes, meetings and memories"];

export const HomePricing = () => {
  const isIndia = useIsIndia();
  const [isAnnual, setIsAnnual] = useState(true);
  const { profile } = useAuth();

  // Pro: login-gated checkout for the chosen billing period, resumes after sign-in.
  const handleUpgrade = () => {
    void startProCheckout({ plan: isAnnual ? "pro_annual" : "pro_monthly", fullName: profile?.full_name ?? null });
  };

  const freePrice = isIndia ? "₹0" : "$0";
  const proPrice = isAnnual ? (isIndia ? "₹300" : "$8") : isIndia ? "₹359" : "$10";
  const proPeriod = isAnnual ? "/month, billed yearly" : "/month";

  return (
    <section id="pricing" className={`bg-white px-5 ${SECTION_PAD}`}>
      <div className="mx-auto max-w-[1100px] text-center">
        <SectionTag n="06">Pricing</SectionTag>
        <h2 className="cond mt-4 text-[clamp(2.4rem,6vw,4.8rem)] text-[#111]">
          Start free.
          <span className="block">Go Pro when you need more.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-[34rem] text-[17px] leading-relaxed text-[#2f2c44]">Free is a real plan. Pro adds room and cloud sync.</p>

        <div className="mt-9 flex items-center justify-center gap-3 text-[13px] font-semibold uppercase tracking-wide">
          <span className={isAnnual ? "text-[#8a859c]" : "text-[#111]"}>Monthly</span>
          <button
            type="button"
            role="switch"
            aria-checked={isAnnual}
            aria-label="Bill yearly"
            onClick={() => setIsAnnual((v) => !v)}
            className={`relative h-[30px] w-[54px] cursor-pointer rounded-full transition-colors duration-300 ${isAnnual ? "bg-[#4b34e6]" : "bg-[#cfcbe0]"}`}
          >
            <span className={`absolute top-[3px] h-6 w-6 rounded-full bg-white shadow transition-all duration-300 ${isAnnual ? "left-[27px]" : "left-[3px]"}`} />
          </button>
          <span className={isAnnual ? "text-[#111]" : "text-[#8a859c]"}>Yearly <span className="text-emerald-600">(save 20%)</span></span>
        </div>

        <div className="mx-auto mt-10 grid gap-3 rounded-[48px] bg-[#f4f4f6] p-3 text-left md:grid-cols-2">
          <div className="flex flex-col rounded-[38px] p-8 sm:p-10">
            <div className="flex items-center gap-3"><h3 className="text-[22px] font-medium text-[#17151d]">Free</h3><span className="rounded-lg bg-[#dcdce2] px-2.5 py-1 text-[12px] font-semibold text-[#4b4760]">Start smart</span></div>
            <p className="mt-6 flex items-baseline gap-2"><span className="cond text-[64px] leading-none text-[#17151d]">{freePrice}</span><span className="text-[15px] text-[#4b4760]">forever</span></p>
            <p className="mt-3 text-[15px] leading-relaxed text-[#4b4760]">Everything you need to try voice on your desktop.</p>
            <p className="mt-8 text-[13px] font-bold text-[#17151d]">Limits</p>
            <ul className="mt-3 space-y-2.5">
              {FREE_LIMITS.map((f) => (<li key={f} className="flex items-start gap-3 text-[14.5px] text-[#2b2938]"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{f}</li>))}
            </ul>
            <p className="mt-6 text-[13px] font-bold text-[#17151d]">Includes</p>
            <ul className="mt-3 space-y-2.5">
              {FREE_INCLUDES.map((f) => (<li key={f} className="flex items-start gap-3 text-[14.5px] text-[#2b2938]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#8a859c]" aria-hidden="true" />{f}</li>))}
            </ul>
            <div className="mt-auto pt-9"><SmartDownloadButton variant="black" compact={false} label="Download free" /></div>
          </div>

          <div className="relative flex flex-col overflow-hidden rounded-[38px] bg-white p-8 sm:p-10" style={{ background: "radial-gradient(circle at 90% 6%, #8d5bff 0%, transparent 42%), radial-gradient(circle at 12% 30%, #ffbdf0 0%, transparent 40%), radial-gradient(circle at 80% 70%, #b6f0ff 0%, transparent 46%), #f4f0ff" }}>
            <div className="flex items-center gap-3"><h3 className="text-[22px] font-medium text-[#17151d]">Pro</h3><span className="rounded-lg bg-white/60 px-2.5 py-1 text-[12px] font-semibold text-[#4b34e6]">More room</span></div>
            <p className="mt-6 flex items-baseline gap-2">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={proPrice} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.16 }} className="cond text-[64px] leading-none text-[#17151d]">{proPrice}</motion.span>
              </AnimatePresence>
              <span className="text-[15px] text-[#3d3950]">{proPeriod}</span>
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-[#3d3950]">For people who talk to their computer all day.</p>
            <p className="mt-8 text-[13px] font-bold text-[#17151d]">Everything in Free, and</p>
            <ul className="mt-3 space-y-2.5">
              {PRO_LIMITS.map((f) => (<li key={f} className="flex items-start gap-3 text-[14.5px] font-medium text-[#17151d]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4b34e6]" aria-hidden="true" />{f}</li>))}
            </ul>
            <div className="mt-auto pt-9">
              <button type="button" onClick={handleUpgrade} className="btn btn-black !min-h-[50px]">Upgrade to Pro</button>
              <p className="mt-3 text-[13px] text-[#4b4760]">Cancel any time from your account page.</p>
            </div>
          </div>
        </div>
        <p className="mt-6 text-[13px] text-[#6b6780]">{isIndia ? "Prices in rupees." : "Prices in US dollars."} No card needed for Free.</p>
      </div>
    </section>
  );
};

export const HomeFAQ = () => {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className={`on-dark px-5 text-white ${SECTION_PAD}`} style={{ background: "#121214" }}>
      <div className="mx-auto max-w-[860px] rounded-[48px] bg-[#232326] px-5 pb-12 pt-14 sm:px-12">
        <div className="text-center">
          <SectionTag n="07" dark>FAQs</SectionTag>
          <h2 className="cond mt-4 text-[clamp(2rem,5vw,3.6rem)] text-white">Got questions?<span className="block">We have clear answers.</span></h2>
        </div>
        <ul className="mt-10 space-y-2.5">
          {FAQS.map((f, k) => {
            const on = open === k;
            return (
              <li key={f.q} className={`rounded-[28px] transition-colors duration-300 ${on ? "bg-[#34343c]" : ""}`}>
                <button
                  type="button"
                  aria-expanded={on}
                  aria-controls={`faq-${k}`}
                  onClick={() => setOpen(on ? -1 : k)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="flex items-center gap-3.5">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] text-[12px] font-bold ${on ? "bg-white text-[#111]" : "bg-[#17171a] text-white/60"}`}>{k + 1}</span>
                    <span className="text-[16.5px] font-semibold">{f.q}</span>
                  </span>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] ${on ? "bg-[#3a22d8]" : "bg-[#2e2e33]"}`}>{on ? <Minus className="h-[18px] w-[18px]" aria-hidden="true" /> : <Plus className="h-[18px] w-[18px]" aria-hidden="true" />}</span>
                </button>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div
                      id={`faq-${k}`}
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={reduce ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-[40rem] px-5 pb-6 pl-[3.6rem] text-[14.5px] leading-relaxed text-white/70">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
