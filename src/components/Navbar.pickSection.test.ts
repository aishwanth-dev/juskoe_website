import { describe, expect, it, vi } from "vitest";
import "@/test/explore/envStubs";

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, loading: false, isPro: false }) }));

import { pickSection, SCROLL_OFF, SCROLL_ON } from "./Navbar";

const IDS = ["features", "meetings", "pricing", "faq"] as const;
const topsOf = (tops: Record<string, number | null>) => (id: string) => (id in tops ? tops[id] : null);

describe("pickSection", () => {
  it("is home while every section is below the reading line", () => {
    expect(pickSection(IDS, topsOf({ features: 900, meetings: 1700, pricing: 2500, faq: 3300 }), 280)).toBe("home");
  });

  it("returns the last section whose top is at or above the line", () => {
    expect(pickSection(IDS, topsOf({ features: 200, meetings: 1000, pricing: 1800, faq: 2600 }), 280)).toBe("features");
    expect(pickSection(IDS, topsOf({ features: -600, meetings: 280, pricing: 1000, faq: 1800 }), 280)).toBe("meetings");
    expect(pickSection(IDS, topsOf({ features: -2400, meetings: -1600, pricing: -800, faq: 270 }), 280)).toBe("faq");
  });

  it("skips sections that are not in the page yet", () => {
    expect(pickSection(IDS, topsOf({ features: -3000 }), 280)).toBe("features");
    expect(pickSection(IDS, topsOf({}), 280)).toBe("home");
  });

  it("uses scroll thresholds 24 and 12 with a gap between them", () => {
    expect(SCROLL_ON).toBe(24);
    expect(SCROLL_OFF).toBe(12);
    expect(SCROLL_OFF).toBeLessThan(SCROLL_ON);
  });

  it("seeded property (200 runs): always an input id or home, and monotonic as the line moves down", () => {
    let seed = 0xc0ffee;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const rank = (id: string) => (id === "home" ? -1 : IDS.indexOf(id as (typeof IDS)[number]));
    for (let run = 0; run < 200; run++) {
      // page order: tops increase down the page
      let y = -2000 + rnd() * 1500;
      const tops: Record<string, number | null> = {};
      for (const id of IDS) {
        y += 100 + rnd() * 900;
        tops[id] = rnd() < 0.15 ? null : Math.round(y);
      }
      const lines = Array.from({ length: 12 }, () => Math.round(rnd() * 1800 - 400)).sort((a, b) => a - b);
      let last = -2;
      for (const line of lines) {
        const got = pickSection(IDS, topsOf(tops), line);
        expect(["home", ...IDS], `run ${run}, line ${line}`).toContain(got);
        expect(rank(got), `run ${run}: monotonic at line ${line}`).toBeGreaterThanOrEqual(last);
        last = rank(got);
      }
    }
  });
});
