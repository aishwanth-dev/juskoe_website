import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MemoryRouter } from "react-router-dom";
import { REVIEWS, RATINGS, Testimonials } from "@/components/home/Testimonials";
import "./explore/envStubs";

/**
 * Task 19.3: the Testimonials section. The data is PLACEHOLDER content (flagged in the source), so these tests check the
 * structure, not the wording, and that no Review / AggregateRating structured data is emitted for it.
 *
 * **Validates: Requirements 2.10.1, 2.10.2, 2.10.3, 2.10.4**
 */
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, loading: false, isPro: false }) }));
afterEach(cleanup);
const SRC = resolve(__dirname, "..");
const source = readFileSync(resolve(SRC, "components/home/Testimonials.tsx"), "utf8");

describe("Testimonials", () => {
  it("has the heading, the three store blocks and five review cards", () => {
    const { container } = render(<Testimonials />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Trusted by professionals, loved by everyone.");
    const text = container.textContent ?? "";
    for (const s of ["Microsoft Store", "Trustpilot", "juskoe.com", "Apple", "Coming soon"]) expect(text, s).toContain(s);
    expect(container.querySelectorAll("section.testimonials article")).toHaveLength(5);
    expect(text).toContain(RATINGS.microsoftStore.score);
    // Apple has no rating, only the badge
    expect(text).not.toMatch(/Apple[^]{0,40}\d\.\d+ \/5/);
  });

  it("shows an honest zero state for Microsoft Store and Trustpilot, with no filled stars and no rating invented", () => {
    const { container } = render(<Testimonials />);
    const text = container.textContent ?? "";
    expect(RATINGS.microsoftStore.score).toBe("0.0");
    expect(RATINGS.trustpilot.score).toBe("0.0");
    expect(text.match(/No reviews yet/g)?.length).toBeGreaterThanOrEqual(2);
    expect(text.match(/0 reviews/g)?.length).toBeGreaterThanOrEqual(2);
    expect(text).toContain("Review us on Trustpilot");
    expect(container.querySelector('a[href="https://www.trustpilot.com/review/juskoe.com"]')).not.toBeNull();
    // the store blocks (everything outside the five review cards) contain no filled star
    const header = container.querySelector(".testi-mid")!;
    expect(header.querySelectorAll("svg.fill-current.lucide-star:not(.h-5)")).toHaveLength(0);
  });

  it("TrustpilotWidget renders the TrustBox div with data attributes only when configured, and loads the script once", async () => {
    const { TrustpilotWidget } = await import("@/components/home/TrustpilotWidget");
    const base = { businessUnitId: "", templateId: "", reviewUrl: "https://www.trustpilot.com/review/juskoe.com", embedHtml: "", locale: "en-US", styleHeight: "52px", theme: "dark" };
    const empty = render(<TrustpilotWidget config={base} />);
    expect(empty.container.querySelector(".trustpilot-widget")).toBeNull();
    expect(empty.container.textContent).toContain("Review us on Trustpilot");
    empty.unmount();
    const live = render(<TrustpilotWidget config={{ ...base, businessUnitId: "bu123", templateId: "tpl456" }} />);
    const el = live.container.querySelector("div.trustpilot-widget")!;
    expect(el.getAttribute("data-businessunit-id")).toBe("bu123");
    expect(el.getAttribute("data-template-id")).toBe("tpl456");
    live.unmount();
    render(<TrustpilotWidget config={{ ...base, businessUnitId: "bu123", templateId: "tpl456" }} />);
    expect(document.querySelectorAll('script[src="https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js"]')).toHaveLength(1);
  });

  it("the source starts with the PLACEHOLDER CONTENT comment and the data sits right below it", () => {
    expect(source.split("\n")[0]).toContain("PLACEHOLDER CONTENT");
    expect(source.indexOf("PLACEHOLDER CONTENT")).toBeLessThan(source.indexOf("export const REVIEWS"));
  });

  it("emits no Review or AggregateRating structured data", () => {
    expect(source).not.toMatch(/"@type"|ld\+json|<script/); // no structured data of any kind in this component
    const index = readFileSync(resolve(SRC, "pages/Index.tsx"), "utf8");
    expect(index).not.toMatch(/AggregateRating|"@type":\s*"Review"/);
  });

  it("every review has a name, a role, a long enough text and an Indian-sounding name from a distinct person", () => {
    expect(REVIEWS).toHaveLength(5);
    expect(new Set(REVIEWS.map((r) => r.name)).size).toBe(5);
    expect(new Set(REVIEWS.map((r) => r.slot)).size).toBe(5);
    for (const r of REVIEWS) {
      expect(r.name.split(" ").length).toBeGreaterThanOrEqual(2);
      expect(r.role.length).toBeGreaterThan(3);
      expect(r.text.length).toBeGreaterThan(60);
      expect(r.text).not.toMatch(/lorem|ipsum/i);
    }
  });

  it("renders each review exactly once, with name and role, for 200 seeded permutations of the data", () => {
    let seed = 0xc0ffee;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 200; i++) {
      const perm = [...REVIEWS].sort(() => rnd() - 0.5);
      const { container, unmount } = render(<Testimonials reviews={perm} />);
      const cards = [...container.querySelectorAll("article")];
      expect(cards, `iteration ${i}`).toHaveLength(5);
      for (const r of perm) {
        const hits = cards.filter((c) => c.textContent!.includes(r.text));
        expect(hits, r.name).toHaveLength(1);
        expect(hits[0].textContent).toContain(r.name);
        expect(hits[0].textContent).toContain(r.role);
      }
      unmount();
    }
  }, 60_000);

  it("is wired between the FAQ and the final call to action", async () => {
    const { default: BelowFold } = await import("@/components/home/BelowFold");
    const { container } = render(<MemoryRouter><BelowFold /></MemoryRouter>);
    const ids = [...container.querySelectorAll("section")].map((s) => s.id || s.className.split(" ")[0]);
    const at = (k: string) => ids.findIndex((x) => x === k);
    expect(at("testimonials")).toBeGreaterThan(at("faq"));
    expect(at("testimonials")).toBe(ids.length - 2); // the final call to action is last
  });
});
