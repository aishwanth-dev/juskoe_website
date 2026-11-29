import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "./explore/envStubs";

/**
 * Preservation (task 10, Key Features, 3.4): each of the six mode tabs shows its own heading and the "NN / 06" counter.
 * Lives in its own file because it runs with `prefers-reduced-motion: reduce` emulated: Key Features then swaps the panel at once
 * (no exit animation, no auto-advance timer). With motion on, AnimatePresence does not finish its exit animation in jsdom,
 * so the old heading would stay mounted. framer-motion reads the media query once per module, hence the separate file.
 *
 * **Validates: Requirements 3.4**
 */
const realMatchMedia = window.matchMedia;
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

afterEach(cleanup);

describe("Key Features tabs (reduced motion emulated)", () => {
  it("shows the recorded heading and counter for every tab", async () => {
    const { KeyFeatures } = await import("@/components/home/KeyFeatures");
    render(<KeyFeatures />);
    const headings = ["Say it messy. It lands clean.", "It works out what you meant.", "A thought becomes a note.", "Live transcript and a summary.", "Ask about what you saved.", "It learns your vocabulary."];
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(6);
    for (let k = 0; k < tabs.length; k++) {
      fireEvent.click(tabs[k]);
      expect(screen.getByRole("heading", { level: 3 }).textContent).toBe(headings[k]);
      expect(screen.getAllByRole("tab")[k]).toHaveAttribute("aria-selected", "true");
      expect(screen.getByText(`${String(k + 1).padStart(2, "0")} / 06`)).toBeInTheDocument();
    }
  });

  it("the reduced-motion emulation is active (so this file really tests the reduced path)", () => {
    expect(window.matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(true);
    expect(window.matchMedia).not.toBe(realMatchMedia);
  });
});
