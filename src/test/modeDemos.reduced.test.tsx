import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import "./explore/envStubs";

/**
 * Reduced motion (3.18): with `prefers-reduced-motion: reduce` the demos, Testimonials and the hero keys are static.
 * framer-motion reads the media query once per module, so this lives in its own file with the emulation set before any import of it.
 *
 * **Validates: Requirements 2.9.1, 2.10.5, 2.3.3, 2.3.5, 3.18**
 */
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: /prefers-reduced-motion/.test(query),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("reduced motion", () => {
  it("both demos start on their last frame, never advance and never call onDone", async () => {
    vi.useFakeTimers();
    const { AiDemo, GrammarDemo } = await import("@/components/home/ModeDemos");
    for (const Demo of [GrammarDemo, AiDemo]) {
      const onDone = vi.fn();
      const { container, unmount } = render(<Demo onDone={onDone} />);
      expect(container.querySelector("[data-demo]")!.getAttribute("data-step")).toBe("3");
      act(() => { vi.advanceTimersByTime(60_000); });
      expect(container.querySelector("[data-demo]")!.getAttribute("data-step")).toBe("3");
      expect(onDone).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("the final frames show the finished text at once", async () => {
    const { AiDemo, GrammarDemo } = await import("@/components/home/ModeDemos");
    const g = render(<GrammarDemo />);
    expect(screen.getByLabelText("Slack message box").textContent).toContain("Reminder: the invoices need to be sent before Friday, or the vendor won't release the stock.");
    g.unmount();
    const a = render(<AiDemo />);
    expect(screen.getByLabelText("Lovable prompt box").textContent).toContain("Golden Crust");
    expect(screen.getByLabelText("What you said").textContent).toContain("Give me a prompt for a landing page for a bakery");
  });

  it("Testimonials renders all five cards at rest with no entrance state", async () => {
    const { Testimonials } = await import("@/components/home/Testimonials");
    const { container } = render(<Testimonials />);
    const cards = [...container.querySelectorAll("article")] as HTMLElement[];
    expect(cards).toHaveLength(5);
    for (const c of cards) {
      expect(c.style.opacity === "" || c.style.opacity === "1").toBe(true);
      expect(c.style.transform).not.toMatch(/translateY\(40px\)/);
    }
  });

  it("hero keys are looped with the `loop` class and the stylesheet turns that loop off under reduced motion", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const { MemoryRouter } = await import("react-router-dom");
    const { default: HomeHero } = await import("@/components/home/HomeHero");
    const { container } = render(<MemoryRouter><HomeHero /></MemoryRouter>);
    expect(container.querySelectorAll(".keycap.loop")).toHaveLength(2);
    expect((container.querySelector(".marquee-third") as HTMLElement).style.animation).toBe("none"); // the apps strip stops too
    const css = readFileSync(resolve(__dirname, "../index.css"), "utf8");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.keycap\.loop \{ animation: none; \} \}/);
    // the buttons: under reduced motion no hover lift, no press and no transition, for every variant including the ghosts
    const btnBlock = css.match(/@media \(prefers-reduced-motion: reduce\) \{\s*\.btn,[\s\S]*?\{ transition: none; transform: none; \}\s*\}/)?.[0] ?? "";
    for (const sel of [".btn:hover", ".btn:active", ".btn:is(.btn-purple, .btn-black, .btn-white):hover", ".btn:is(.btn-purple, .btn-black, .btn-white):active", ".btn-ghost-dark:hover", ".btn-ghost-light:hover"]) expect(btnBlock, sel).toContain(sel);
    expect(btnBlock).not.toMatch(/background/);
  });
});


