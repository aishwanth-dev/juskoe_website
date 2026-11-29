import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import logo from "@/assets/juskoe-logo.png";
import { useAuth } from "@/hooks/useAuth";
import { isHeroTopPath } from "./heroTop";
import { SmartDownloadButton } from "./PlatformDownloadButton";
import Wordmark from "./Wordmark";

/** `section` is the id on the home page that the link points at; `path` is the page that also counts as this link. */
const navItems = [
  { label: "Home", href: "/", section: "home", path: "" },
  { label: "Features", href: "/#features", section: "features", path: "" },
  { label: "Meetings", href: "/#meetings", section: "meetings", path: "/modes/meetings" },
  { label: "Pricing", href: "/#pricing", section: "pricing", path: "/pricing" },
  { label: "FAQ", href: "/#faq", section: "faq", path: "" },
  { label: "About", href: "/about", section: "", path: "/about" },
];
const HOME_SECTIONS = ["features", "meetings", "pricing", "faq"];

/** Scroll distance (px) past which the bar becomes the compact pill, and the lower distance it must drop back to (so it never flickers). */
export const SCROLL_ON = 24;
export const SCROLL_OFF = 12;

/**
 * The section being read: the last one in `ids` whose top is at or above the reading `line`, or "home" when none is.
 * `topOf` returns null for a section that is not in the page yet (the below-the-fold chunk loads lazily); those are skipped.
 */
export function pickSection(ids: readonly string[], topOf: (id: string) => number | null, line: number): string {
  let current = "home";
  for (const id of ids) {
    const top = topOf(id);
    if (top !== null && top <= line) current = id;
  }
  return current;
}

/**
 * One navbar that changes shape as you scroll. Everything is driven by a single `scrolled` flag and plain CSS
 * transitions that share one timing (`--nav-dur` and `--nav-ease` in index.css), so nothing lags behind or jumps:
 *  - at the top it spans the page: logo and name at the left edge, links centred in the space between, Sign in and Download at the right edge;
 *  - after a little scrolling the box narrows, the name folds away, and a blurred pill fades in behind it. Sign in stays visible.
 * The links sit in the normal flex flow between the logo and the buttons on the right, so they cannot overlap either.
 * The highlighted link follows the section you are reading (and the page you are on).
 */
const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [section, setSection] = useState("home");
  const [narrow, setNarrow] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const { session, profile, isPro } = useAuth();
  const onHome = location.pathname === "/";

  // scrolled flag (with a gap so it never flickers) and which home section is being read
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > SCROLL_OFF : y > SCROLL_ON));
      if (onHome) {
        const line = window.innerHeight * 0.35;
        setSection(pickSection(HOME_SECTIONS, (id) => document.getElementById(id)?.getBoundingClientRect().top ?? null, line));
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [onHome, location.pathname]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 520px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleHash = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      if (!href.startsWith("/#") && href !== "/") return;
      setMobileOpen(false);
      e.preventDefault();
      if (!onHome) {
        navigate(href);
        return;
      }
      if (href === "/") {
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        window.history.replaceState(null, "", "/");
        return;
      }
      document.getElementById(href.slice(2))?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      window.history.replaceState(null, "", href);
    },
    [onHome, navigate, reduce]
  );

  const metadata = (session?.user?.user_metadata ?? {}) as Record<string, string | undefined>;
  const accountEmail = profile?.email ?? session?.user?.email ?? "";
  const avatarUrl = profile?.avatar_url ?? metadata.avatar_url ?? metadata.picture ?? "";
  const avatarInitial = (accountEmail.trim()[0] ?? "J").toUpperCase();

  const isActive = (item: (typeof navItems)[number]) => {
    if (item.path && location.pathname === item.path) return true;
    if (!onHome) return false;
    return item.section === section;
  };

  // on the blue pages the logo and Sign in sit straight on the hero with no background; on pages that start white they keep a glass pill
  const heroTop = isHeroTopPath(location.pathname);
  const glassOn = "bg-[#1e2246]/70 shadow-[0_10px_30px_-12px_rgba(20,16,80,0.55)] backdrop-blur-xl";
  const glassOff = "bg-[#1e2246]/0 shadow-none";
  // every moving part uses the same duration and easing (defined on .nav-shell), so the pill, the width and the contents finish together
  const T = "[transition-duration:var(--nav-dur)] [transition-timing-function:var(--nav-ease)]";
  const tr = `transition-[background-color,box-shadow] ${T}`;
  const group = `rounded-[22px] ${tr} ${scrolled ? glassOff : glassOn}`;
  const flat = `rounded-[22px] ${tr} ${scrolled || heroTop ? glassOff : glassOn}`;
  const linkBase = `relative inline-flex cursor-pointer items-center gap-1.5 rounded-[16px] px-3.5 py-2 text-[14px] font-medium transition-colors ${T} xl:px-4`;

  return (
    <>
      <header className="on-dark pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-3 md:top-4 md:px-6">
        <motion.nav
          aria-label="Main"
          data-scrolled={scrolled}
          initial={reduce ? false : { opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="nav-shell pointer-events-auto flex items-center justify-between p-1.5"
        >
          <span className="nav-bg" aria-hidden="true" />

          {/* left: the logo, and the name that folds away on scroll */}
          <Link
            to="/"
            aria-label="Juskoe home"
            className={`relative z-10 flex w-fit shrink-0 cursor-pointer items-center py-1 pl-1 ${scrolled ? "pr-3" : "pr-4"} ${flat} transition-[padding,background-color,box-shadow] ${T}`}
            onClick={(e) => {
              if (onHome) {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
              }
            }}
          >
            <img src={logo} alt="" width={36} height={36} className="block h-9 w-9" draggable={false} />
            <span className={`nav-fold ${scrolled ? "ml-0 max-w-0 opacity-0" : "ml-2.5 max-w-[140px] opacity-100"}`} aria-hidden={scrolled}>
              <Wordmark size={narrow ? 19 : 22} color="#ffffff" />
            </span>
          </Link>

          {/* middle: links, centred in the space between the logo and the buttons. In the flex flow, so nothing can sit on top of them. */}
          <div className="relative z-10 hidden min-w-0 flex-1 justify-center lg:flex">
            <div className={`flex items-center gap-0.5 p-1.5 ${group}`}>
              {navItems.map((item) => {
                const active = isActive(item);
                const cls = `${linkBase} ${active ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"}`;
                const dot = <span className={`h-1.5 rounded-full bg-white transition-all ${T} ${active ? "w-1.5 opacity-100" : "w-0 opacity-0"}`} aria-hidden="true" />;
                return item.href === "/" || item.href.startsWith("/#") ? (
                  <a key={item.label} href={item.href} onClick={(e) => handleHash(e, item.href)} className={cls} aria-current={active ? "page" : undefined}>
                    {dot}
                    {item.label}
                  </a>
                ) : (
                  <Link key={item.label} to={item.href} className={cls} aria-current={active ? "page" : undefined}>
                    {dot}
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* right: Sign in (visible at every width once scrolled) and Download */}
          <div className="relative z-10 flex shrink-0 items-center justify-end gap-2">
            {session ? (
              <Link
                to="/account"
                aria-label={`Your account, ${isPro ? "Pro" : "Free"} plan`}
                className={`hidden cursor-pointer items-center gap-2 py-2 text-white transition-all ${T} lg:inline-flex ${scrolled ? "px-2" : "px-3"} ${group}`}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" width={24} height={24} referrerPolicy="no-referrer" className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-xs font-bold">{avatarInitial}</span>
                )}
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider ${isPro ? "bg-violet-500 text-white" : "bg-white/20 text-white"}`}>{isPro ? "PRO" : "FREE"}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className={`cursor-pointer py-2.5 text-[14px] font-medium text-white hover:text-white/80 transition-all ${T} ${scrolled ? "inline-flex px-3 max-[340px]:hidden" : "hidden px-4 lg:inline-flex"} ${flat}`}
              >
                Sign in
              </Link>
            )}
            <SmartDownloadButton variant="white" label={scrolled || narrow ? "Download" : "Download Now"} className="!rounded-[18px]" />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center text-white lg:hidden ${group}`}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </motion.nav>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="on-dark fixed inset-x-3 top-[76px] z-40 mx-auto max-w-[520px] rounded-[24px] bg-[#1c1f3d]/92 p-3 shadow-2xl backdrop-blur-2xl md:inset-x-6"
          >
            <ul className="flex flex-col">
              {navItems.map((item) => {
                const active = isActive(item);
                const cls = `block cursor-pointer rounded-2xl px-4 py-3 text-base font-medium transition-colors duration-200 hover:bg-white/10 ${active ? "bg-white/15 text-white" : "text-white/90"}`;
                return (
                  <li key={item.label}>
                    {item.href === "/" || item.href.startsWith("/#") ? (
                      <a href={item.href} onClick={(e) => handleHash(e, item.href)} className={cls} aria-current={active ? "page" : undefined}>{item.label}</a>
                    ) : (
                      <Link to={item.href} className={cls} aria-current={active ? "page" : undefined}>{item.label}</Link>
                    )}
                  </li>
                );
              })}
              <li>
                <Link to={session ? "/account" : "/login"} className="block cursor-pointer rounded-2xl px-4 py-3 text-base font-medium text-white/90 transition-colors duration-200 hover:bg-white/10">
                  {session ? `Your account (${isPro ? "Pro" : "Free"})` : "Sign in"}
                </Link>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
