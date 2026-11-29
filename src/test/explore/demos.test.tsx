import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { join, resolve } from "node:path";
import "./envStubs";

/**
 * Bug condition exploration (task 4): sequenced AI (Gmail) and Grammar (Slack) demos in a shared ModeDemos module,
 * used by the mode pages. Expected to FAIL on unfixed code (module missing, mode pages use said/result text boxes).
 *
 * **Validates: Requirements 1.9.2, 1.9.3, 1.9.4, 1.9.5**
 */
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, isPro: false }) }));

const SRC = resolve(__dirname, "../..");
const loadDemos = () => import(/* @vite-ignore */ join(SRC, "components/home/ModeDemos.tsx").replace(/\\/g, "/")) as Promise<{ GrammarDemo: React.ComponentType; AiDemo: React.ComponentType }>;

async function renderMode(mode: "ai" | "grammar" | "meetings") {
  const { default: ModePage } = await import("@/pages/ModePage");
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/modes/${mode}`]}>
        <ModePage mode={mode} />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe("ModeDemos module", () => {
  it("exports GrammarDemo and AiDemo", async () => {
    const m = await loadDemos();
    expect(typeof m.GrammarDemo).toBe("function");
    expect(typeof m.AiDemo).toBe("function");
  });

  it("GrammarDemo is a Slack example", async () => {
    const { GrammarDemo } = await loadDemos();
    const { container } = render(<GrammarDemo />);
    expect(container.textContent).toContain("Slack");
    expect(container.textContent).not.toContain("WhatsApp");
  });

  it("AiDemo is a prompt box (Lovable) with a caret", async () => {
    const { AiDemo } = await loadDemos();
    const { container } = render(<AiDemo />);
    expect(container.querySelector(".caret"), "an element with the caret class").not.toBeNull();
    expect(screen.getByLabelText("Lovable")).toBeInTheDocument();
  });
});

describe("mode pages render the matching demo instead of the said/result text boxes", () => {
  for (const mode of ["ai", "grammar", "meetings"] as const) {
    it(`/modes/${mode} has no plain "You say" / "Juskoe writes" boxes`, async () => {
      await renderMode(mode);
      expect(screen.queryByText("You say"), 'the old text box label "You say"').toBeNull();
      expect(screen.queryByText("Juskoe writes")).toBeNull();
    });
  }

  it("/modes/grammar mentions Slack", async () => {
    const { container } = await renderMode("grammar");
    expect(container.textContent).toContain("Slack");
  });

  it("/modes/ai shows a compose window with a caret", async () => {
    const { container } = await renderMode("ai");
    expect(container.querySelector(".caret")).not.toBeNull();
  });

  it("no mode page labels a mode 'Dictate'", async () => {
    const { container } = await renderMode("grammar");
    expect(container.textContent).not.toMatch(/\bDictate\b/);
  });
});
