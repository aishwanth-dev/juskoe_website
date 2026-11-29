import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import PageShell, { PAGE_GRADIENT, PAGE_GLOWS } from "./PageShell";
import { AuthCard, LegalSection, parseLegalText } from "./pages/PageBits";
import "@/test/explore/envStubs";

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, loading: false, isPro: false }) }));

afterEach(cleanup);

const inRouter = (ui: React.ReactElement) => render(<MemoryRouter initialEntries={["/"]}>{ui}</MemoryRouter>);

describe("PageShell layouts", () => {
  it('"header" (default) renders the navbar, an <h1> with the title, <main> and the footer', () => {
    const { container } = inRouter(
      <PageShell eyebrow="Legal" title={["Terms of service"]} lead="Last updated">
        <p>body</p>
      </PageShell>
    );
    expect(container.querySelector("nav[aria-label='Main']")).not.toBeNull();
    expect(container.querySelector("h1")?.textContent).toBe("Terms of service");
    expect(container.querySelector("main")?.textContent).toBe("body");
    expect(container.querySelector("footer")).not.toBeNull();
  });

  it('"bare" renders navbar, <main> and footer, but no <h1> band and no eyebrow', () => {
    const { container } = inRouter(
      <PageShell layout="bare">
        <p>card</p>
      </PageShell>
    );
    expect(container.querySelector("nav[aria-label='Main']")).not.toBeNull();
    expect(container.querySelector("main")?.textContent).toBe("card");
    expect(container.querySelector("footer")).not.toBeNull();
    expect(container.querySelector("h1")).toBeNull();
    expect(container.querySelector("header h1")).toBeNull();
  });

  it('"bare" has the dust layer, and the shared gradient constants are the header palette', () => {
    // (jsdom drops gradient values from inline styles, so the painted gradient is checked in the browser harness)
    const { container } = inRouter(<PageShell layout="bare">x</PageShell>);
    expect((container.firstElementChild as HTMLElement).className).toContain("dust");
    expect(PAGE_GRADIENT).toMatch(/#4d86ff.*#7f9fff.*#b7aeff.*#f2eeff/);
    expect(PAGE_GLOWS).toContain("radial-gradient");
  });

  it("footer={false} omits the footer in both layouts", () => {
    const bare = inRouter(<PageShell layout="bare" footer={false}>x</PageShell>);
    expect(bare.container.querySelector("footer")).toBeNull();
    cleanup();
    const header = inRouter(<PageShell eyebrow="E" title={["T"]} footer={false}>x</PageShell>);
    expect(header.container.querySelector("footer")).toBeNull();
  });
});

describe("AuthCard", () => {
  it("shows the logo, the wordmark, the heading and its children", () => {
    const { container, getByText } = inRouter(
      <AuthCard title="Page not found">
        <p>child</p>
      </AuthCard>
    );
    expect(container.querySelector("img")).not.toBeNull();
    expect(getByText("juskoe.")).toBeTruthy();
    expect(container.querySelector("h1")?.textContent).toBe("Page not found");
    expect(getByText("child")).toBeTruthy();
  });
});

describe("LegalSection", () => {
  it("renders heading, paragraphs and bullets in the given order without changing words", () => {
    const { container } = inRouter(<LegalSection title="Heading" paragraphs={["First.", "Second."]} bullets={["a", "b"]} />);
    expect(container.querySelector("h2")?.textContent).toBe("Heading");
    expect(container.textContent).toBe("HeadingFirst.Second.ab");
    expect(container.querySelectorAll("li")).toHaveLength(2);
  });

  it("parseLegalText keeps interleaved paragraphs and lists in order and drops only the bullet glyph", () => {
    const blocks = parseLegalText("Free Plan:\n• one\n• two\n\nPro Plan:\n• three");
    expect(blocks).toEqual([
      { kind: "p", text: "Free Plan:" },
      { kind: "ul", items: ["one", "two"] },
      { kind: "p", text: "Pro Plan:" },
      { kind: "ul", items: ["three"] },
    ]);
  });
});
