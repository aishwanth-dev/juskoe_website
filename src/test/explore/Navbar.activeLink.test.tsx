import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/**
 * Bug condition exploration (task 2): the highlighted nav link must follow the section at the reading line.
 * With stubbed section tops this isolates the LOGIC in Navbar.tsx from the MEASUREMENT (lazy BelowFold ids).
 * May PASS on unfixed code; if it does, the cause of "stuck on Home" is measurement, not logic.
 *
 * **Validates: Requirements 2.2.3**
 */
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, isPro: false }) }));
vi.mock("@/components/PlatformDownloadButton", () => ({ SmartDownloadButton: () => <a href="/download">Download</a> }));

import Navbar from "@/components/Navbar";

const realGetById = document.getElementById.bind(document);
let tops: Record<string, number> = {};

beforeEach(() => {
  tops = {};
  Object.defineProperty(window, "innerHeight", { value: 800, configurable: true }); // reading line = 0.35 * 800 = 280
  vi.spyOn(document, "getElementById").mockImplementation((id: string) =>
    id in tops ? ({ getBoundingClientRect: () => ({ top: tops[id] }) } as unknown as HTMLElement) : realGetById(id)
  );
});
afterEach(() => vi.restoreAllMocks());

async function activeAfterScroll(next: Record<string, number>) {
  tops = next;
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    await new Promise((r) => setTimeout(r, 40)); // requestAnimationFrame in jsdom
  });
}

const TABLE: Array<{ name: string; tops: Record<string, number>; expect: string }> = [
  { name: "top of page", tops: { features: 900, meetings: 1700, pricing: 2500, faq: 3300 }, expect: "Home" },
  { name: "Features at the line", tops: { features: 200, meetings: 1000, pricing: 1800, faq: 2600 }, expect: "Features" },
  { name: "Meetings at the line", tops: { features: -600, meetings: 250, pricing: 1000, faq: 1800 }, expect: "Meetings" },
  { name: "Pricing at the line", tops: { features: -1500, meetings: -700, pricing: 100, faq: 900 }, expect: "Pricing" },
  { name: "FAQ at the line", tops: { features: -2400, meetings: -1600, pricing: -800, faq: 270 }, expect: "FAQ" },
];

describe("Navbar active link follows the section at the reading line (stubbed tops)", () => {
  for (const row of TABLE) {
    it(`${row.name} -> aria-current is ${row.expect}`, async () => {
      const { container } = render(
        <MemoryRouter initialEntries={["/"]}>
          <Navbar />
        </MemoryRouter>
      );
      await activeAfterScroll(row.tops);
      await waitFor(() => {
        const cur = [...container.querySelectorAll('a[aria-current="page"]')].map((a) => a.textContent?.trim());
        expect(cur).toEqual([row.expect]);
      });
    });
  }

  it("a section that is not in the document yet (lazy BelowFold) leaves the highlight on the last measurable section", async () => {
    // BelowFold ids are absent: only "features" exists. The reader is physically past where meetings/pricing/faq will be, but they are not measurable.
    const { container } = render(
      <MemoryRouter initialEntries={["/"]}>
        <Navbar />
      </MemoryRouter>
    );
    await activeAfterScroll({ features: -3000 });
    const cur = [...container.querySelectorAll('a[aria-current="page"]')].map((a) => a.textContent?.trim());
    // documents the measurement dependency: with only `features` measurable the nav can only say Features (never Meetings/Pricing/FAQ)
    expect(cur).toEqual(["Features"]);
  });
});
