import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarClock, Check, Crown, LifeBuoy, Loader2, LogOut, Mail, Sparkles } from "lucide-react";
import PageShell from "@/components/PageShell";
import PlatformDownloadButton, { AppleIcon, WindowsIcon } from "@/components/PlatformDownloadButton";
import { useAuth } from "@/hooks/useAuth";
import { startProCheckout, cancelProSubscription } from "@/lib/checkout";

/** The one canonical offer line. Keep in sync with src/components/Pricing.tsx. */
const OFFER_LINE = "Pay 1 month and Get 1 month FREE";

/**
 * Post-payment sync schedule, in milliseconds between attempts.
 *
 * The static checkout page sends the browser here with `?upgraded=1` as soon as
 * `confirm-payment` returns, but that function (and the Razorpay webhook behind
 * it) can finish writing `profiles`/`subscriptions` a beat later. So we re-run
 * the canonical resolution on a backoff instead of trusting the query param.
 * Sum is 10s: the first check is immediate, then 1s, 1.5s, 2s, 2.5s, 3s.
 */
const UPGRADE_POLL_DELAYS_MS = [0, 1000, 1500, 2000, 2500, 3000];

/** Query flag the checkout page appends after a successful confirm-payment. */
const UPGRADED_PARAM = "upgraded";

/** Plan facts, same wording as the home page pricing (src/components/home/PricingFaq.tsx). */
const FREE_LIMITS = ["10 AI uses per day", "15 Grammar uses per day", "Meeting notes up to 1 hour per week"];
const PRO_LIMITS = ["Unlimited voice", "Meeting notes up to 2 hours per day", "Cloud sync of notes, meetings and memories"];

const SUPPORT_EMAIL = "support@juskoe.com";

const formatDate = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/* Shared look. White cards, big radii, soft indigo shadow, no borders. */
const CARD = "rounded-[32px] bg-white shadow-[0_30px_70px_-40px_rgba(60,40,180,0.5)] sm:rounded-[38px]";
const WELL = "rounded-[24px] bg-[#f5f3ff]";
const LABEL = "text-[12px] font-bold uppercase tracking-[0.14em] text-[#6b6780]";
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a22d8]";

/** A block that keeps the exact size of the content it stands in for. */
const Skeleton = ({ className = "" }: { className?: string }) => (
  <div aria-hidden="true" className={`bg-[#ece8fb] motion-safe:animate-pulse ${className}`} />
);

const FeatureList = ({ items, tone }: { items: string[]; tone: "free" | "pro" }) => (
  <ul className="space-y-3">
    {items.map((item) => (
      <li key={item} className="flex items-start gap-3 text-[15px] leading-snug text-[#17151d]">
        <span
          className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
            tone === "pro" ? "bg-[#3a22d8] text-white" : "bg-[#e3def7] text-[#3320c9]"
          }`}
        >
          <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
        </span>
        {item}
      </li>
    ))}
  </ul>
);

/** Placeholder with the same grid and card heights as the loaded page. */
const AccountSkeleton = () => (
  <div className="mx-auto grid max-w-[1100px] gap-5 px-5 pb-24 lg:grid-cols-12" aria-busy="true" aria-live="polite">
    <span className="sr-only">Loading your account…</span>
    <div className="space-y-5 lg:col-span-5">
      <div className={`${CARD} min-h-[320px] p-7 sm:p-9`}>
        <div className="flex items-center gap-4">
          <Skeleton className="h-[72px] w-[72px] rounded-full" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-5 w-3/5 rounded-full" />
            <Skeleton className="h-4 w-4/5 rounded-full" />
          </div>
        </div>
        <Skeleton className="mt-8 h-16 w-full rounded-[24px]" />
        <Skeleton className="mt-6 h-11 w-32 rounded-full" />
      </div>
      <div className="rounded-[32px] bg-[#232326] p-7 sm:rounded-[38px] sm:p-9">
        <div aria-hidden="true" className="h-11 w-11 rounded-[14px] bg-white/10 motion-safe:animate-pulse" />
        <div aria-hidden="true" className="mt-5 h-5 w-2/5 rounded-full bg-white/15 motion-safe:animate-pulse" />
        <div aria-hidden="true" className="mt-3 h-4 w-4/5 rounded-full bg-white/10 motion-safe:animate-pulse" />
        <div aria-hidden="true" className="mt-5 h-10 w-48 max-w-full rounded-full bg-white/10 motion-safe:animate-pulse" />
      </div>
    </div>
    <div className="space-y-5 lg:col-span-7">
      <div className={`${CARD} min-h-[470px] p-7 sm:p-9`}>
        <Skeleton className="h-4 w-28 rounded-full" />
        <Skeleton className="mt-4 h-9 w-40 rounded-full" />
        <Skeleton className="mt-8 h-5 w-4/5 rounded-full" />
        <Skeleton className="mt-4 h-5 w-3/5 rounded-full" />
        <Skeleton className="mt-4 h-5 w-2/3 rounded-full" />
        <Skeleton className="mt-10 h-[120px] w-full rounded-[24px]" />
        <Skeleton className="mt-6 h-[50px] w-64 max-w-full rounded-2xl" />
      </div>
      <div className={`${CARD} min-h-[300px] p-7 sm:p-9`}>
        <Skeleton className="h-4 w-28 rounded-full" />
        <Skeleton className="mt-6 h-[84px] w-full rounded-[24px]" />
        <Skeleton className="mt-3 h-[84px] w-full rounded-[24px]" />
      </div>
    </div>
  </div>
);

const Account = () => {
  const navigate = useNavigate();
  const { user, profile, loading, isPro, entitlement, refreshEntitlement, signOut } = useAuth();
  const reduceMotion = useReducedMotion();
  const [upgrading, setUpgrading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  /** True while we are waiting for a just-completed payment to land in the DB. */
  const [activating, setActivating] = useState(false);
  const pollStarted = useRef(false);

  useEffect(() => {
    document.title = "Your account | Juskoe";
    return () => {
      document.title = "Juskoe";
    };
  }, []);

  // Protected route: bounce anonymous visitors to sign-in.
  useEffect(() => {
    if (!loading && !user) navigate("/login", { replace: true });
  }, [loading, user, navigate]);

  /**
   * Post-payment sync. `?upgraded=1` only tells us to go looking; Pro is shown
   * strictly because `resolveEntitlement` says so.
   */
  const pollForUpgrade = useCallback(async () => {
    setActivating(true);
    try {
      for (const delay of UPGRADE_POLL_DELAYS_MS) {
        if (delay > 0) await new Promise((resolve) => window.setTimeout(resolve, delay));
        const resolved = await refreshEntitlement();
        if (resolved.isPro) return;
      }
      // Still not Pro after ~10s. The webhook may yet land; a refresh or tab
      // focus will pick it up, and the entitlement rule never shows a false Pro.
      console.warn(
        "[juskoe] payment reported success but the entitlement is still free after polling."
      );
    } finally {
      setActivating(false);
    }
  }, [refreshEntitlement]);

  useEffect(() => {
    if (loading || !user || pollStarted.current) return;

    const params = new URLSearchParams(window.location.search);
    if (params.get(UPGRADED_PARAM) !== "1") return;
    pollStarted.current = true;

    // Strip the flag straight away so a reload or a shared link cannot re-trigger it.
    params.delete(UPGRADED_PARAM);
    const query = params.toString();
    window.history.replaceState(
      {},
      document.title,
      `${window.location.pathname}${query ? `?${query}` : ""}`
    );

    void pollForUpgrade();
  }, [loading, user, pollForUpgrade]);

  const metadata = (user?.user_metadata ?? {}) as Record<string, string | undefined>;
  const email = profile?.email ?? user?.email ?? "";
  const fullName = profile?.full_name ?? metadata.full_name ?? metadata.name ?? "";
  const avatarUrl = profile?.avatar_url ?? metadata.avatar_url ?? metadata.picture ?? "";
  const firstName = fullName.trim().split(/\s+/)[0] ?? "";
  const initial = (fullName.trim() || email).charAt(0).toUpperCase() || "J";

  // Billing period comes from the same resolution that decided `isPro`, so the
  // badge and the date can never disagree.
  // "Renews on" while the subscription is live, "Access until" once cancelled.
  const periodEnd = entitlement.currentPeriodEnd
    ? formatDate(entitlement.currentPeriodEnd)
    : "";
  const renewing = entitlement.source === "subscription";
  const periodLabel = periodEnd
    ? `${renewing ? "Renews on" : "Access until"} ${periodEnd}`
    : "";

  const handleUpgrade = async () => {
    setUpgrading(true);
    const started = await startProCheckout({
      plan: "pro_monthly",
      fullName,
      // Already Pro: startProCheckout stops before create-subscription and we
      // just re-render this page with the fresh state.
      onAlreadyPro: () => void refreshEntitlement(),
    });
    // On success the browser navigates away; on failure re-enable the button.
    if (!started) setUpgrading(false);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    navigate("/", { replace: true });
  };

  /**
   * Cancels immediately (same semantics as the desktop app's Cancel Plan):
   * Razorpay subscription cancelled + profile dropped to free right away,
   * not "access until period end". Re-resolves entitlement afterward so the
   * card below flips to Free without a page reload.
   */
  const handleCancelPlan = async () => {
    setCancelling(true);
    const ok = await cancelProSubscription();
    if (ok) {
      setShowCancelConfirm(false);
      await refreshEntitlement();
    }
    setCancelling(false);
  };

  if (loading || !user) {
    return (
      <PageShell eyebrow="Your account" title={["Your account"]} lead="Manage your Juskoe plan, downloads and sign-in details.">
        <div className="-mt-10 md:-mt-14">
          <AccountSkeleton />
        </div>
      </PageShell>
    );
  }

  const rise = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { delay, duration: 0.55, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
        };

  const planBadge = isPro ? "Pro" : activating ? "Activating" : "Free";
  const planTitle = isPro ? "Pro plan" : activating ? "Switching plans" : "Free plan";
  const planBlurb = isPro
    ? "Voice without limits, longer meeting notes and cloud sync."
    : activating
      ? "Your payment went through. Switching your plan over now."
      : "A real plan with daily limits. Pro adds room and cloud sync.";

  return (
    <PageShell
      eyebrow="Your account"
      title={firstName ? ["Welcome,", firstName] : ["Your account"]}
      accent={firstName ? [firstName] : []}
      lead="Manage your Juskoe plan, downloads and sign-in details."
    >
      <div className="-mt-10 md:-mt-14">
        <div className="mx-auto grid max-w-[1100px] gap-5 px-5 pb-24 lg:grid-cols-12">
          {/* Left column: who you are, and how to get help */}
          <div className="space-y-5 lg:col-span-5">
            <motion.section {...rise(0.05)} aria-label="Profile" className={`${CARD} flex min-h-[320px] flex-col p-7 sm:p-9`}>
              <div className="flex items-center gap-4">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName ? `${fullName}'s profile picture` : "Your profile picture"}
                    referrerPolicy="no-referrer"
                    className="h-[72px] w-[72px] shrink-0 rounded-full object-cover shadow-[0_14px_30px_-14px_rgba(60,40,180,0.6)]"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="cond flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full text-[34px] text-white shadow-[0_14px_30px_-14px_rgba(60,40,180,0.7)]"
                    style={{ background: "linear-gradient(160deg, #6b58ff 0%, #3a22d8 100%)" }}
                  >
                    {initial}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {fullName && (
                    <p className="break-words text-[20px] font-semibold leading-tight text-[#17151d]">{fullName}</p>
                  )}
                  <p className="mt-1 flex items-start gap-1.5 break-all text-[14px] leading-snug text-[#4b4760]">
                    <Mail className="mt-[3px] h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {email}
                  </p>
                </div>
              </div>

              <div className={`${WELL} mt-8 flex items-center justify-between gap-3 px-5 py-4`}>
                <div>
                  <p className={LABEL}>Current plan</p>
                  <p className="mt-1 text-[13px] text-[#4b4760]">{isPro ? "Everything unlocked" : "Daily limits apply"}</p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-[14px] font-bold ${
                    isPro ? "bg-[#3a22d8] text-white" : "bg-white text-[#17151d] shadow-[0_6px_16px_-10px_rgba(60,40,180,0.6)]"
                  }`}
                >
                  {isPro && <Crown className="h-3.5 w-3.5" aria-hidden="true" />}
                  {planBadge}
                </span>
              </div>

              <div className="mt-auto pt-7">
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className={`inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#f5f3ff] px-5 text-[14px] font-semibold text-[#17151d] transition-colors duration-200 hover:bg-[#e9e4ff] disabled:cursor-progress disabled:opacity-70 ${FOCUS}`}
                >
                  {signingOut ? (
                    <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                  ) : (
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  )}
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </div>
            </motion.section>

            <motion.section
              {...rise(0.2)}
              aria-label="Help"
              className="flex flex-col rounded-[32px] bg-[#232326] p-7 text-white sm:rounded-[38px] sm:p-9"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#3a22d8]">
                <LifeBuoy className="h-5 w-5" aria-hidden="true" />
              </span>
              {/* The global h2 rule sets a dark colour, so the colour must be set here (white on #232326 is about 14:1). */}
              <h2 className="mt-5 text-[20px] font-semibold text-white">Need a hand?</h2>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-white/85">
                Billing, sign-in or anything else, write to us and a person will reply.
              </p>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="mt-5 inline-flex w-fit max-w-full cursor-pointer items-center gap-2 break-all rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-[#17151d] transition-colors duration-200 hover:bg-[#f1eeff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                {SUPPORT_EMAIL}
              </a>
            </motion.section>
          </div>

          {/* Right column: plan, then downloads */}
          <div className="space-y-5 lg:col-span-7">
            <motion.section
              {...rise(0.12)}
              aria-label="Plan"
              className={`relative flex min-h-[470px] flex-col overflow-hidden p-7 sm:p-9 ${CARD}`}
              style={
                isPro
                  ? {
                      background:
                        "radial-gradient(circle at 92% 4%, #8d5bff 0%, transparent 40%), radial-gradient(circle at 8% 34%, #ffbdf0 0%, transparent 38%), radial-gradient(circle at 80% 78%, #b6f0ff 0%, transparent 44%), #f4f0ff",
                    }
                  : undefined
              }
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className={LABEL}>Your plan</p>
                  <h2 className="cond mt-3 text-[clamp(2rem,4vw,2.8rem)] text-[#17151d]">{planTitle}</h2>
                  <p className="mt-3 max-w-[30rem] text-[15px] leading-relaxed text-[#4b4760]">{planBlurb}</p>
                </div>
                {isPro ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-4 py-2 text-[13px] font-bold text-[#3320c9] shadow-[0_8px_20px_-12px_rgba(60,40,180,0.6)]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Pro is active
                  </span>
                ) : activating ? (
                  /* Payment succeeded, entitlement not visible yet. No upgrade
                     button here, offering one would invite a second charge. */
                  <span
                    role="status"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f3ff] px-4 py-2 text-[13px] font-bold text-[#3320c9]"
                  >
                    <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" />
                    Activating your Pro…
                  </span>
                ) : null}
              </div>

              <div className="mt-8">
                <p className="mb-3 text-[13px] font-bold text-[#17151d]">{isPro ? "Included with Pro" : "Included with Free"}</p>
                <FeatureList items={isPro ? PRO_LIMITS : FREE_LIMITS} tone={isPro ? "pro" : "free"} />
              </div>

              {isPro && periodLabel && (
                <p className="mt-6 flex items-center gap-2 text-[14px] font-medium text-[#3d3950]">
                  <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {periodLabel}
                </p>
              )}

              {!isPro && (
                <div className={`${WELL} mt-8 p-6`}>
                  <p className="text-[13px] font-bold text-[#17151d]">With Pro</p>
                  <div className="mt-3">
                    <FeatureList items={PRO_LIMITS} tone="pro" />
                  </div>
                </div>
              )}

              <div className="mt-auto pt-8">
                {!isPro && !activating && (
                  <>
                    <button
                      type="button"
                      onClick={handleUpgrade}
                      disabled={upgrading}
                      className={`btn btn-purple max-w-full !whitespace-normal !px-6 !py-3 text-center leading-tight disabled:cursor-progress disabled:opacity-70 ${FOCUS}`}
                    >
                      {upgrading ? (
                        <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      {upgrading ? "Starting checkout…" : `Upgrade to Pro: ${OFFER_LINE}`}
                    </button>
                    <p className="mt-4 text-[13px] leading-relaxed text-[#6b6780]">
                      New Pro users get the launch offer: {OFFER_LINE}. ₹49 today covers 2 months,
                      then ₹359/month. Cancel anytime from here or the Juskoe app.
                    </p>
                  </>
                )}

                {/* Cancel Plan, mirrors the desktop app's Settings > Plan > Cancel
                    flow exactly: immediate cancellation, two-step confirm so it
                    can't be triggered by a stray click. */}
                {isPro && !showCancelConfirm && (
                  <button
                    type="button"
                    onClick={() => setShowCancelConfirm(true)}
                    className={`inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-white px-5 text-[14px] font-semibold text-[#d64545] shadow-[0_8px_20px_-12px_rgba(60,40,180,0.5)] transition-colors duration-200 hover:bg-[#fff1f1] ${FOCUS}`}
                  >
                    Cancel Plan
                  </button>
                )}

                {isPro && showCancelConfirm && (
                  <div className="rounded-[24px] bg-white/85 p-5 shadow-[0_14px_30px_-22px_rgba(60,40,180,0.6)]" role="alertdialog" aria-label="Confirm cancellation">
                    <p className="text-[14.5px] leading-relaxed text-[#17151d]">
                      Are you sure? Your plan will be cancelled immediately and you'll drop to the
                      Free plan right away, this can't be undone.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleCancelPlan}
                        disabled={cancelling}
                        className={`inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#fff1f1] px-5 text-[14px] font-semibold text-[#d64545] transition-colors duration-200 hover:bg-[#ffe3e3] disabled:cursor-progress disabled:opacity-70 ${FOCUS}`}
                      >
                        {cancelling && <Loader2 className="h-4 w-4 motion-safe:animate-spin" />}
                        {cancelling ? "Cancelling…" : "Yes, Cancel Plan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCancelConfirm(false)}
                        disabled={cancelling}
                        className={`inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-[#f5f3ff] px-5 text-[14px] font-semibold text-[#17151d] transition-colors duration-200 hover:bg-[#e9e4ff] disabled:cursor-progress disabled:opacity-70 ${FOCUS}`}
                      >
                        Keep my plan
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.section>

            <motion.section {...rise(0.19)} aria-label="Downloads" className={`${CARD} min-h-[300px] p-7 sm:p-9`}>
              <p className={LABEL}>Downloads</p>
              <h2 className="cond mt-3 text-[clamp(1.7rem,3.2vw,2.2rem)] text-[#17151d]">Get Juskoe on your desktop</h2>
              <div className="mt-6 space-y-3">
                <div className={`${WELL} flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:pl-5`}>
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-white text-[#3a22d8] shadow-[0_8px_20px_-12px_rgba(60,40,180,0.6)]">
                      <WindowsIcon className="h-5 w-5" />
                    </span>
                    <p className="text-[17px] font-semibold text-[#17151d]">Windows</p>
                  </div>
                  <PlatformDownloadButton target="windows" variant="purple" label="Download" className="w-full !px-6 sm:w-auto" />
                </div>
                <div className={`${WELL} flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:pl-5`}>
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-white text-[#17151d] shadow-[0_8px_20px_-12px_rgba(60,40,180,0.6)]">
                      <AppleIcon className="h-5 w-5" />
                    </span>
                    <p className="text-[17px] font-semibold text-[#17151d]">macOS</p>
                  </div>
                  <PlatformDownloadButton target="mac" variant="black" label="Download" className="w-full !px-6 sm:w-auto" />
                </div>
              </div>
            </motion.section>
          </div>
        </div>
      </div>
    </PageShell>
  );
};

export default Account;
