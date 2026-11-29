import { useEffect, useRef } from "react";
import { Star } from "lucide-react";
import { TRUSTPILOT, TRUSTPILOT_SCRIPT_SRC, type TrustpilotConfig } from "@/lib/trustpilot";

declare global {
  interface Window {
    Trustpilot?: { loadFromElement: (el: HTMLElement, full?: boolean) => void };
  }
}

/** True once the TrustBox values (or a pasted snippet) are filled in `src/lib/trustpilot.ts`. */
export const isTrustpilotConfigured = (c: TrustpilotConfig = TRUSTPILOT) =>
  c.embedHtml.trim() !== "" || (c.businessUnitId.trim() !== "" && c.templateId.trim() !== "");

/** Keeps a pasted snippet to its markup: scripts and inline event handlers are removed, the loader below does the work. */
const cleanEmbed = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "");

let loader: Promise<void> | null = null;
/** Adds the official TrustBox script to the page once. */
function loadTrustpilotScript(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (loader) return loader;
  loader = new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${TRUSTPILOT_SCRIPT_SRC}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = TRUSTPILOT_SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loader = null; // allow a later retry
      s.remove();
      reject(new Error("Trustpilot widget script failed to load"));
    };
    document.head.appendChild(s);
  });
  return loader;
}

/** Five empty stars, "0.0 /5" and "(0 reviews)". Used while a store has no reviews, so no star is ever filled. */
export const ZeroRating = () => (
  <span className="inline-flex items-center gap-1.5">
    <span className="inline-flex" role="img" aria-label="0 out of 5 stars">
      {[0, 1, 2, 3, 4].map((k) => <Star key={k} className="h-3.5 w-3.5 text-white/35" aria-hidden="true" />)}
    </span>
    <span>0.0 /5 <span className="text-white/45">(0 reviews)</span></span>
  </span>
);

const FRAME = "flex items-center gap-3 rounded-[18px] bg-white/[0.07] py-2.5 pl-2.5 pr-5 text-left ring-1 ring-white/10";
const ICON = "flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-[#00b67a] text-white";

/**
 * The Trustpilot block in the Testimonials header.
 * Configured (see `src/lib/trustpilot.ts`): loads the TrustBox script once and renders `div.trustpilot-widget`, which Trustpilot
 * keeps up to date by itself. Not configured: an honest zero state with a link to leave the first review.
 */
export const TrustpilotWidget = ({ config = TRUSTPILOT }: { config?: TrustpilotConfig }) => {
  const ref = useRef<HTMLDivElement>(null);
  const configured = isTrustpilotConfigured(config);
  const embed = config.embedHtml.trim();

  useEffect(() => {
    if (!configured) return;
    let cancelled = false;
    loadTrustpilotScript()
      .then(() => {
        const host = ref.current;
        if (cancelled || !host) return;
        const target = embed ? host.querySelector<HTMLElement>(".trustpilot-widget") : host;
        if (target) window.Trustpilot?.loadFromElement(target, true);
      })
      .catch(() => { /* the link inside the widget stays as the fallback */ });
    return () => { cancelled = true; };
  }, [configured, embed]);

  if (!configured) {
    return (
      <div className={FRAME} data-testid="trustpilot-zero">
        <span className={ICON}><Star className="h-5 w-5 fill-current" aria-hidden="true" /></span>
        <span className="leading-tight">
          <b className="block text-[13.5px] text-white">Trustpilot, juskoe.com</b>
          <span className="block text-[12.5px] text-white/65"><ZeroRating /></span>
          <span className="block text-[12.5px] text-white/65">
            No reviews yet.{" "}
            <a href={config.reviewUrl} target="_blank" rel="noopener noreferrer" className="cursor-pointer font-semibold text-white underline underline-offset-2 transition-colors duration-200 hover:text-[#7ee8c0]">
              Review us on Trustpilot
            </a>
          </span>
        </span>
      </div>
    );
  }

  return (
    <div className={`${FRAME} min-w-[240px]`} data-testid="trustpilot-live">
      <span className={ICON}><Star className="h-5 w-5 fill-current" aria-hidden="true" /></span>
      <div className="min-w-0 leading-tight">
        <b className="block text-[13.5px] text-white">Trustpilot, juskoe.com</b>
        {embed ? (
          <div ref={ref} dangerouslySetInnerHTML={{ __html: cleanEmbed(embed) }} />
        ) : (
          <div ref={ref}
            className="trustpilot-widget"
            data-locale={config.locale}
            data-template-id={config.templateId}
            data-businessunit-id={config.businessUnitId}
            data-style-height={config.styleHeight}
            data-style-width="100%"
            data-theme={config.theme}
          >
            <a href={config.reviewUrl} target="_blank" rel="noopener noreferrer" className="text-[12.5px] text-white/65 underline">Trustpilot</a>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrustpilotWidget;
