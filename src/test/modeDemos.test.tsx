import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AI_STEPS_MS, AiDemo, GRAMMAR_STEPS_MS, GrammarDemo, timelineTotal } from "@/components/home/ModeDemos";
import "./explore/envStubs";

/**
 * Task 18.1: the two mode demos are timelines of four steps (listen, process, paste, hold).
 * Real timing (reduced motion off, see modeDemos.reduced.test.tsx for the other path), driven by fake timers.
 *
 * **Validates: Requirements 2.9.2, 2.9.3, 2.9.4**
 */
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const stepOf = (c: HTMLElement) => Number(c.querySelector("[data-demo]")!.getAttribute("data-step"));
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
/** Plays whole steps one by one: React needs to render between two timers for the next step to be scheduled. */
const play = (ms: number[]) => { for (const m of ms) advance(m); };

describe.each([
  ["GrammarDemo", GrammarDemo, GRAMMAR_STEPS_MS],
  ["AiDemo", AiDemo, AI_STEPS_MS],
] as const)("%s timeline", (_name, Demo, ms) => {
  it("visits listen, process, paste, hold in order and calls onDone exactly once", () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    const { container } = render(<Demo onDone={onDone} />);
    const seen = [stepOf(container)];
    for (let k = 0; k < ms.length - 1; k++) {
      advance(ms[k]);
      seen.push(stepOf(container));
    }
    expect(seen).toEqual([0, 1, 2, 3]);
    expect(onDone).not.toHaveBeenCalled();
    advance(ms[ms.length - 1]);
    expect(onDone).toHaveBeenCalledTimes(1);
    play([...ms, ...ms]);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(stepOf(container)).toBe(3); // stays on the last frame
  });

  it("starts over by itself when there is no onDone", () => {
    vi.useFakeTimers();
    const { container } = render(<Demo />);
    play(ms);
    expect(stepOf(container)).toBe(0);
  });

  it("keeps the time left while paused", () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<Demo />);
    advance(ms[0] - 500);
    rerender(<Demo paused />);
    advance(60_000);
    expect(stepOf(container)).toBe(0);
    rerender(<Demo />);
    advance(499);
    expect(stepOf(container)).toBe(0);
    advance(2);
    expect(stepOf(container)).toBe(1);
  });
});

describe("demo content", () => {
  it("GrammarDemo is a Slack channel with a message box and no WhatsApp", () => {
    const { container } = render(<GrammarDemo />);
    expect(container.textContent).toContain("Slack");
    expect(container.textContent).not.toContain("WhatsApp");
    expect(screen.getByLabelText("Slack message box")).toBeInTheDocument();
  });

  it("GrammarDemo shows the messy sentence, strikes the fillers, then pastes the clean one", () => {
    vi.useFakeTimers();
    const { container } = render(<GrammarDemo />);
    advance(GRAMMAR_STEPS_MS[0]); // process: the whole spoken sentence is in the box
    const box = screen.getByLabelText("What you said"); // the natural speech sits above the orb, not in the message box
    expect(box.textContent).toContain("uh okay so reminder that the the invoices needs to be send like before friday");
    expect(box.querySelectorAll("i").length).toBe(6); // one strike line per filler
    expect(screen.getByText("Processing")).toBeInTheDocument();
    play(GRAMMAR_STEPS_MS.slice(1, 3)); // hold
    expect(stepOf(container)).toBe(3);
    expect(screen.getByLabelText("Slack message box").textContent).toContain("Reminder: the invoices need to be sent before Friday, or the vendor won't release the stock.");
    expect(screen.getByText("Done")).toBeInTheDocument();
  });

  it("GrammarDemo uses another sentence on the second pass", () => {
    vi.useFakeTimers();
    render(<GrammarDemo />);
    play(GRAMMAR_STEPS_MS); // back to listen, second set
    advance(GRAMMAR_STEPS_MS[0]);
    expect(screen.getByLabelText("What you said").textContent).toContain("so basically um i have i have finish the banner designs");
  });

  it("AiDemo pastes a long, detailed prompt into the Lovable prompt box in one go", () => {
    vi.useFakeTimers();
    const { container } = render(<AiDemo />);
    expect(screen.getByLabelText("Lovable")).toBeInTheDocument();
    expect(container.querySelector(".caret")).not.toBeNull(); // the cursor waits in the empty prompt box
    advance(AI_STEPS_MS[0]);
    expect(screen.getByLabelText("What you said").textContent).toContain("Give me a prompt for a landing page for a bakery");
    expect(screen.getByLabelText("Lovable prompt box").textContent).not.toContain("Golden Crust");
    advance(AI_STEPS_MS[1]);
    const box = screen.getByLabelText("Lovable prompt box").textContent!;
    expect(box).toContain("Golden Crust");
    expect(box.split("\n").length).toBeGreaterThan(60); // a full, detailed prompt
    expect(box).not.toMatch(/\[[^\]]*\]/); // no bracket placeholders
  });
});
describe("Grammar then AI play one after another in Key Features", () => {
  it("when the Grammar demo ends, the AI mode tab is selected", async () => {
    vi.useFakeTimers();
    const { KeyFeatures } = await import("@/components/home/KeyFeatures");
    render(<KeyFeatures />);
    const sel = () => screen.getAllByRole("tab").find((t) => t.getAttribute("aria-selected") === "true")!.textContent;
    expect(sel()).toBe("Grammar");
    play(GRAMMAR_STEPS_MS.slice(0, -1));
    advance(GRAMMAR_STEPS_MS[GRAMMAR_STEPS_MS.length - 1] - 10);
    expect(sel()).toBe("Grammar");
    advance(20);
    expect(sel()).toBe("AI mode");
  });

  it("hovering the panel holds the demo, leaving it lets Grammar hand over", async () => {
    vi.useFakeTimers();
    const { KeyFeatures } = await import("@/components/home/KeyFeatures");
    render(<KeyFeatures />);
    const sel = () => screen.getAllByRole("tab").find((t) => t.getAttribute("aria-selected") === "true")!.textContent;
    const panel = screen.getByRole("tabpanel");
    play(GRAMMAR_STEPS_MS.slice(0, -1)); // up to the last step
    fireEvent.mouseEnter(panel);
    advance(GRAMMAR_STEPS_MS[GRAMMAR_STEPS_MS.length - 1] * 3); // held: the pointer is over the panel
    expect(sel()).toBe("Grammar");
    fireEvent.mouseLeave(panel);
    advance(GRAMMAR_STEPS_MS[GRAMMAR_STEPS_MS.length - 1]);
    expect(sel()).toBe("AI mode");
  });
});




