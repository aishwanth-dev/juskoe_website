import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { render } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import "./explore/envStubs";

/**
 * Preservation (task 8): the legal text of /privacy and /terms is unchanged.
 * Fixtures in src/test/fixtures/ were captured from the UNFIXED pages (rendered `textContent`):
 *   privacy.main.txt  the whole <main> of /privacy
 *   terms.body.txt    the legal body of /terms (unfixed Terms has no <main>; the body is its second <section>)
 *   terms.band.txt    the old gradient band of /terms (Legal, title, "Last updated"), which is NOT legal body text
 *
 * Only styling and contact details may change later, so the comparison masks the phone number (written "+91 8884543690" today,
 * "+91 88845 43690" in CONTACT). For Terms, bullet glyphs and whitespace are ignored too, because moving it onto LegalSection
 * can turn "• item" lines into list items. Words, order and punctuation still have to match exactly.
 *
 * **Validates: Requirements 3.17, 2.1.6, 2.1.7**
 */
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, loading: false, isPro: false }) }));

const FIX = resolve(__dirname, "fixtures");
const fixture = (name: string) => readFileSync(resolve(FIX, name), "utf8");

const maskContact = (s: string) => s.replace(/\+91\s?88845\s?43690/g, "<phone>");
const squeeze = (s: string) => maskContact(s).replace(/[•\s]+/g, "");

async function renderPage(path: "/privacy" | "/terms") {
  const Page = (path === "/privacy" ? await import("@/pages/Privacy") : await import("@/pages/Terms")).default;
  return render(createElement(HelmetProvider, null, createElement(MemoryRouter, { initialEntries: [path] }, createElement(Page))));
}

describe("Privacy legal text", () => {
  it("<main> text equals the recorded text exactly (contact masked)", async () => {
    const { container } = await renderPage("/privacy");
    const main = container.querySelector("main");
    expect(main, "<main>").not.toBeNull();
    expect(maskContact(main!.textContent ?? "")).toBe(maskContact(fixture("privacy.main.txt")));
  });

  it("<main> does not contain the page heading band", async () => {
    const { container } = await renderPage("/privacy");
    const main = container.querySelector("main")!;
    expect(main.querySelector("h1")).toBeNull();
  });
});

describe("Terms legal text", () => {
  const body = (c: HTMLElement) => (c.querySelector("main") ?? c.querySelectorAll("section")[1]) as HTMLElement | undefined;

  it("legal body keeps every word, in order (bullets, whitespace and the phone format ignored)", async () => {
    const { container } = await renderPage("/terms");
    const el = body(container);
    expect(el, "legal body element").toBeDefined();
    expect(squeeze(el!.textContent ?? "")).toBe(squeeze(fixture("terms.body.txt")));
  });

  it("the legal body does not include the header band text", async () => {
    const { container } = await renderPage("/terms");
    const text = squeeze(body(container)!.textContent ?? "");
    expect(text).not.toContain(squeeze(fixture("terms.band.txt")));
    expect(text.startsWith(squeeze("Legal"))).toBe(false);
  });

  it("the page still has its heading and the last-updated date", async () => {
    const { container } = await renderPage("/terms");
    expect(container.querySelector("h1")?.textContent).toMatch(/terms of service/i);
    expect(container.textContent).toContain("November 12, 2026");
  });
});

describe("fixtures are what the unfixed pages produced", () => {
  it("are non-trivial", () => {
    expect(fixture("privacy.main.txt").length).toBeGreaterThan(5000);
    expect(fixture("terms.body.txt").length).toBeGreaterThan(3000);
    expect(fixture("terms.band.txt")).toBe("LegalTerms of ServiceLast updated: November 12, 2026");
  });
});
