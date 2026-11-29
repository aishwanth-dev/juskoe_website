import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { Meetings, MeetingDemo } from "@/components/home/MeetingAsk";
import "./explore/envStubs";

/**
 * Task 18.3: MeetingDemo is one shared component. The home section 04 and /modes/meetings both render it.
 *
 * **Validates: Requirements 2.8.2, 3.15**
 */
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, loading: false, isPro: false }) }));
afterEach(cleanup);

describe("MeetingDemo", () => {
  it("home section 04 keeps its heading and renders the shared demo (transcript list and meeting notes)", () => {
    const { container } = render(<Meetings />);
    expect(container.querySelector("section#meetings")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Meetings that write themselves.");
    expect(screen.getByLabelText("Live transcript example").children).toHaveLength(4);
    for (const s of ["Meeting notes", "Summary", "Decisions", "Action items", "Send the revised deck"]) expect(container.textContent, s).toContain(s);
  });

  it("renders on its own with a class from the caller", () => {
    const { container } = render(<MeetingDemo className="mt-14" />);
    expect(container.firstElementChild!.className).toContain("dark-card");
    expect(container.firstElementChild!.className).toContain("mt-14");
  });

  it("/modes/meetings renders the same demo", async () => {
    const { default: ModePage } = await import("@/pages/ModePage");
    render(<HelmetProvider><MemoryRouter initialEntries={["/modes/meetings"]}><ModePage mode="meetings" /></MemoryRouter></HelmetProvider>);
    expect(screen.getByLabelText("Live transcript example")).toBeInTheDocument();
    expect(screen.getByText("Meeting notes")).toBeInTheDocument();
  });
});
