import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
// (headings per Key Features tab: see homePreservation.keyFeatures.test.tsx)
import { MemoryRouter } from "react-router-dom";
import logo from "@/assets/juskoe-logo.png";
import { APP_LOGOS } from "@/components/home/shared";
import "./explore/envStubs";

/**
 * Preservation (task 10): homepage behaviour outside the bug condition, observed on the UNFIXED code.
 *
 *  3.1  Navbar: `data-scrolled` flips with the scroll position, and the wordmark wrapper is aria-hidden while scrolled.
 *       Thresholds: not scrolled -> scrolled when scrollY > 24, scrolled -> not scrolled when scrollY <= 12.
 *       Recorded at 56 / 16 on the unfixed code; task 14.2 (group B) changed them to 24 / 12 and THRESHOLD_ON / THRESHOLD_OFF below in the same change.
 *  3.2  HeroShowcase: Grammar in Slack then AI in Gmail (Listening -> Processing -> Pasting -> Done each), then back to Listening.
 *  3.14 HomeHero: two looping keycaps and the apps strip with 3 x APP_LOGOS.length items.
 *  3.3 / 3.4 Words section (three cards: dictionary, snippets, languages) and Key Features (six mode tabs) keep their content.
 *  3.5  The squared logo asset in Navbar and Footer.
 *
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.14**
 */
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, loading: false, isPro: false }) }));

const THRESHOLD_ON = 24; // scrolled when scrollY is above this ...
const THRESHOLD_OFF = 12; // ... and stays scrolled until scrollY is at or below this (task 14.2: was 56 / 16)
const model = (prev: boolean, y: number) => (prev ? y > THRESHOLD_OFF : y > THRESHOLD_ON);

const inRouter = (ui: React.ReactElement) => <MemoryRouter initialEntries={["/"]}>{ui}</MemoryRouter>;

beforeEach(() => {
  Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Navbar scroll morph (3.1)", () => {
  async function mountNavbar() {
    // Navbar throttles with requestAnimationFrame; run it on the fake clock so every scroll is applied deterministically
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => window.setTimeout(() => cb(0), 0));
    vi.stubGlobal("cancelAnimationFrame", (id: number) => window.clearTimeout(id));
    const { default: Navbar } = await import("@/components/Navbar");
    const view = render(inRouter(<Navbar />));
    const nav = () => view.container.querySelector('nav[aria-label="Main"]') as HTMLElement;
    const fold = () => view.container.querySelector('a[aria-label="Juskoe home"] > span') as HTMLElement;
    const scrollTo = (y: number) => {
      (window as unknown as { scrollY: number }).scrollY = y;
      act(() => {
        window.dispatchEvent(new Event("scroll"));
        vi.advanceTimersByTime(1);
      });
    };
    return { view, nav, fold, scrollTo };
  }

  it("is flat at scroll 0 and morphs at scroll 200, folding the wordmark", async () => {
    const { nav, fold, scrollTo } = await mountNavbar();
    expect(nav().getAttribute("data-scrolled")).toBe("false");
    expect(fold().getAttribute("aria-hidden")).toBe("false");
    scrollTo(200);
    expect(nav().getAttribute("data-scrolled")).toBe("true");
    expect(fold().getAttribute("aria-hidden")).toBe("true");
    scrollTo(0);
    expect(nav().getAttribute("data-scrolled")).toBe("false");
    expect(fold().getAttribute("aria-hidden")).toBe("false");
  });

  it("has a gap between the two thresholds, so it does not flicker", async () => {
    const { nav, scrollTo } = await mountNavbar();
    scrollTo(THRESHOLD_ON); // exactly on the threshold is not past it
    expect(nav().getAttribute("data-scrolled")).toBe("false");
    scrollTo(THRESHOLD_ON + 1);
    expect(nav().getAttribute("data-scrolled")).toBe("true");
    scrollTo(THRESHOLD_ON); // inside the gap: stays scrolled
    expect(nav().getAttribute("data-scrolled")).toBe("true");
    scrollTo(THRESHOLD_OFF + 1);
    expect(nav().getAttribute("data-scrolled")).toBe("true");
    scrollTo(THRESHOLD_OFF);
    expect(nav().getAttribute("data-scrolled")).toBe("false");
  });

  it("follows the threshold function for 200 seeded random scroll positions (0..2000)", async () => {
    const { nav, scrollTo } = await mountNavbar();
    let seed = 0x5eed;
    const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    let prev = false;
    for (let i = 0; i < 200; i++) {
      // half of the draws land near the thresholds, where bugs hide
      const y = next() < 0.5 ? Math.floor(next() * 2001) : Math.floor(THRESHOLD_OFF - 8 + next() * (THRESHOLD_ON - THRESHOLD_OFF + 16));
      prev = model(prev, y);
      scrollTo(y);
      expect(nav().getAttribute("data-scrolled"), `iteration ${i}: scrollY=${y}`).toBe(String(prev));
    }
  });
});

describe("HeroShowcase loop (3.2)", () => {
  it("plays Grammar in Slack, then AI in Gmail (Listening, Processing, Pasting, Done each) and wraps to Listening", async () => {
    vi.useFakeTimers();
    const { default: HeroShowcase } = await import("@/components/home/HeroShowcase");
    const { GRAMMAR_STEPS_MS, AI_STEPS_MS } = await import("@/components/home/ModeDemos");
    const { container } = render(<HeroShowcase />);
    const has = (t: string) => screen.queryAllByText(t).length > 0;
    const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
    const at = () => container.querySelector("[data-hero-kind]")!.getAttribute("data-hero-kind") + ":" + container.querySelector("[data-hero-kind]")!.getAttribute("data-hero-step");
    const labels = ["Listening", "Processing", "Pasting", "Done"];

    const seen: string[] = [];
    const all = [...GRAMMAR_STEPS_MS, ...AI_STEPS_MS];
    for (let k = 0; k < all.length; k++) {
      expect(has(labels[k % 4])).toBe(true);
      seen.push(at());
      advance(all[k]);
    }
    expect(seen).toEqual(["grammar:0", "grammar:1", "grammar:2", "grammar:3", "ai:0", "ai:1", "ai:2", "ai:3"]);
    expect(has("Listening")).toBe(true); // wrapped
    expect(has("Done")).toBe(false);
    expect(at()).toBe("grammar:0");
  });
});
describe("HomeHero (3.14)", () => {
  it("renders two looping keycaps and the apps strip with three copies of every logo", async () => {
    const { default: HomeHero } = await import("@/components/home/HomeHero");
    const { container } = render(inRouter(<HomeHero />));
    expect(container.querySelectorAll(".keycap.loop")).toHaveLength(2);
    expect([...container.querySelectorAll(".keycap.loop")].map((k) => k.textContent)).toEqual(["Win", "Alt"]);
    const strip = container.querySelector(".marquee-third");
    expect(strip).not.toBeNull();
    expect(strip!.children).toHaveLength(3 * APP_LOGOS.length);
    // only the first copy is exposed to assistive tech
    expect([...strip!.children].filter((c) => c.getAttribute("aria-hidden") === "true")).toHaveLength(2 * APP_LOGOS.length);
  });
});

describe("Words section and Key Features keep their content (3.3, 3.4)", () => {
  it("Words section: dictionary, snippet and language cards", async () => {
    const { WordsSection } = await import("@/components/home/WordsSection");
    const { container } = render(<WordsSection />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Your words, your shortcuts.");
    expect([...container.querySelectorAll("h3")].map((h) => h.textContent)).toEqual(["Teach it your vocabulary.", "Speak a cue, paste full text.", "Speak in any language."]);
    for (const w of ["Aishwanth M S", "Juskoe", "Serendipity", "Ephemeral", "Eloquence"]) expect(container.textContent).toContain(w);
    expect(container.textContent).toContain("5 words");
    for (const s of ["my email", "support@juskoe.com", "sign off", "Best, Aishwanth, Founder, Juskoe"]) expect(container.textContent).toContain(s);
    for (const l of ["English", "Spanish", "French", "German", "Japanese", "Korean", "Hindi", "Chinese", "100+ in all"]) expect(container.textContent).toContain(l);
  });

  it("Key Features: six mode tabs in order, the first selected, and a click selects the clicked one", async () => {
    // The heading shown for each tab is checked in homePreservation.keyFeatures.test.tsx (it needs reduced motion, because
    // AnimatePresence never finishes its exit animation in jsdom).
    const { KeyFeatures } = await import("@/components/home/KeyFeatures");
    render(<KeyFeatures />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["Grammar", "AI mode", "Notes", "Meetings", "Ask", "Your words"]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Every mode. One shortcut.");
    for (let k = 0; k < tabs.length; k++) {
      fireEvent.click(screen.getAllByRole("tab")[k]);
      await waitFor(() => expect(screen.getAllByRole("tab")[k]).toHaveAttribute("aria-selected", "true"));
      expect(screen.getAllByRole("tab").filter((t) => t.getAttribute("aria-selected") === "true")).toHaveLength(1);
    }
  });
});

describe("Logo asset (3.5)", () => {
  it("Navbar uses @/assets/juskoe-logo.png", async () => {
    const { default: Navbar } = await import("@/components/Navbar");
    const { container } = render(inRouter(<Navbar />));
    expect(container.querySelector('a[aria-label="Juskoe home"] img')?.getAttribute("src")).toBe(logo);
  });

  it("Footer uses @/assets/juskoe-logo.png", async () => {
    const { default: Footer } = await import("@/components/Footer");
    const { container } = render(inRouter(<Footer />));
    expect(container.querySelector('a[aria-label="Juskoe home"] img')?.getAttribute("src")).toBe(logo);
  });
});
