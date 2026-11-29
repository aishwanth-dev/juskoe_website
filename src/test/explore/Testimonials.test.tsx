import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import "./envStubs";

/**
 * Bug condition exploration (task 4): the homepage must render `section.testimonials` with the store blocks and five reviews.
 * Expected to FAIL on unfixed code (no Testimonials component).
 *
 * **Validates: Requirements 1.10.1, 1.10.2, 1.10.3, 2.10.4**
 */
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, isPro: false }) }));


const SRC = resolve(__dirname, "../..");

async function renderBelowFold() {
  const { default: BelowFold } = await import("@/components/home/BelowFold");
  return render(
    <MemoryRouter>
      <BelowFold />
    </MemoryRouter>
  );
}

describe("Testimonials section on the home page", () => {
  it("control: BelowFold renders in jsdom (pricing section present), so a failure below is about Testimonials only", async () => {
    const { container } = await renderBelowFold();
    expect(container.querySelector("#pricing")).not.toBeNull();
  });

  it("renders section.testimonials with the Microsoft Store, Trustpilot (juskoe.com) and Apple 'Coming soon' blocks", async () => {
    const { container } = await renderBelowFold();
    const section = container.querySelector("section.testimonials");
    expect(section, "section.testimonials").not.toBeNull();
    const text = section!.textContent ?? "";
    for (const needle of ["Microsoft Store", "Trustpilot", "juskoe.com", "Apple", "Coming soon"]) expect(text, needle).toContain(needle);
  });

  it("shows five review articles", async () => {
    const { container } = await renderBelowFold();
    expect(container.querySelectorAll("section.testimonials article")).toHaveLength(5);
  });

  it("Testimonials.tsx exists and carries the PLACEHOLDER CONTENT comment", () => {
    const file = resolve(SRC, "components/home/Testimonials.tsx");
    expect(existsSync(file), "components/home/Testimonials.tsx exists").toBe(true);
    expect(readFileSync(file, "utf8")).toContain("PLACEHOLDER CONTENT");
  });
});
