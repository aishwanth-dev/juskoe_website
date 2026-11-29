import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@/test/explore/envStubs";
import NotFound from "./NotFound";

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, loading: false, isPro: false }) }));

afterEach(cleanup);

describe("NotFound", () => {
  it("shows a 404 message and a link back to the home page", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container, getByRole } = render(
      <MemoryRouter initialEntries={["/nope"]}>
        <NotFound />
      </MemoryRouter>
    );
    expect(container.querySelector("h1")?.textContent).toBe("Page not found");
    expect(getByRole("link", { name: "Return to Home" }).getAttribute("href")).toBe("/");
    expect(err).toHaveBeenCalledWith("404 Error: User attempted to access non-existent route:", "/nope");
    err.mockRestore();
  });
});
