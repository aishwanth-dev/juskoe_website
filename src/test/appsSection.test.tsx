import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MemoryRouter } from "react-router-dom";
import { APP_LOGOS } from "@/components/home/shared";
import "./explore/envStubs";

/**
 * Task 16 (verify only): the apps section is wired into the home page, the hero logo strip loops without a jump,
 * and the apps section has no connecting lines to the blob.
 *
 * **Validates: Requirements 2.5.1, 2.5.2, 2.5.3, 2.5.4, 3.14**
 */
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, loading: false, isPro: false }) }));
afterEach(cleanup);
const SRC = resolve(__dirname, "..");
const css = readFileSync(resolve(SRC, "index.css"), "utf8");
const apps = readFileSync(resolve(SRC, "components/home/AppsSection.tsx"), "utf8");

describe("apps section", () => {
  it("BelowFold renders AppsSection (section#apps)", async () => {
    const { default: BelowFold } = await import("@/components/home/BelowFold");
    const { container } = render(<MemoryRouter><BelowFold /></MemoryRouter>);
    const s = container.querySelector("section#apps");
    expect(s).not.toBeNull();
    expect(s!.getAttribute("aria-label")).toBe("Apps Juskoe works with");
    expect(s!.querySelectorAll("img").length).toBe(16); // every app logo is rendered
  });

  it("has no connector lines: no <line>, <path>, <polyline> or svg inside the section", async () => {
    const { default: AppsSection } = await import("@/components/home/AppsSection");
    const { container } = render(<AppsSection />);
    expect(container.querySelectorAll("line, path, polyline, svg")).toHaveLength(0);
    expect(apps).not.toMatch(/<svg|<line|<path|<polyline/);
  });

  it("the hero logo strip has 3 x APP_LOGOS.length items and its keyframes move by exactly one copy (-33.3333%)", async () => {
    const { default: HomeHero } = await import("@/components/home/HomeHero");
    const { container } = render(<MemoryRouter><HomeHero /></MemoryRouter>);
    expect(container.querySelector(".marquee-third")!.children).toHaveLength(3 * APP_LOGOS.length);
    expect(css).toMatch(/@keyframes marquee-third \{ from \{ transform: translate3d\(0, 0, 0\); \} to \{ transform: translate3d\(-33\.3333%, 0, 0\); \} \}/);
    expect(css).toMatch(/\.marquee-third \{[^}]*animation: marquee-third [\d.]+s linear infinite/);
  });

  it("under reduced motion the section is laid out in flow (no tall scroll track)", () => {
    expect(apps).toMatch(/height: reduce \? "auto" : "230vh"/);
  });
});
