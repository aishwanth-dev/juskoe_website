import { cleanup, fireEvent, render } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONTACT } from "@/lib/contact";
import "@/test/explore/envStubs";
import Contact from "./Contact";

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, loading: false, isPro: false }) }));

afterEach(cleanup);

const renderPage = () =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={["/contact"]}>
        <Contact />
      </MemoryRouter>
    </HelmetProvider>
  );

describe("Contact page", () => {
  it("shows every contact value from CONTACT", () => {
    const { container } = renderPage();
    const main = container.querySelector("main")!;
    const hrefOf = (text: string) => [...main.querySelectorAll("a")].find((a) => a.textContent === text)?.getAttribute("href");
    expect(hrefOf(CONTACT.email)).toBe(`mailto:${CONTACT.email}`);
    expect(hrefOf(CONTACT.phone)).toBe(CONTACT.phoneHref);
    expect(hrefOf("Juskoe on LinkedIn")).toBe(CONTACT.linkedin);
    expect(main.textContent).not.toContain(CONTACT.location);
  });

  it("has no hard-coded LinkedIn or phone literal in its source", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const src = readFileSync(resolve(__dirname, "Contact.tsx"), "utf8");
    expect(src).not.toMatch(/linkedin\.com/);
    expect(src).not.toMatch(/8884543690/);
    expect(src).not.toMatch(/support@juskoe/);
  });

  it("still opens a mailto message to support when the form is submitted", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const { container } = renderPage();
    const set = (id: string, value: string) => fireEvent.change(container.querySelector(`#${id}`)!, { target: { value } });
    set("contact-name", "Asha");
    set("contact-email", "asha@example.com");
    set("contact-subject", "Billing");
    set("contact-message", "Hello");
    fireEvent.submit(container.querySelector("form")!);
    expect(open).toHaveBeenCalledTimes(1);
    const url = String(open.mock.calls[0][0]);
    expect(url.startsWith(`mailto:${CONTACT.email}?subject=Billing`)).toBe(true);
    expect(decodeURIComponent(url)).toContain("Name: Asha");
    open.mockRestore();
  });
});
