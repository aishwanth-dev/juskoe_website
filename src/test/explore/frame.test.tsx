import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import "./envStubs";

/**
 * Bug condition exploration (task 6): Login, Terms, Contact, AuthCallback and the 404 page must sit inside the shared PageShell frame.
 * Two angles: (1) render, with PageShell swapped for a marker wrapper, so "inside PageShell" is observable;
 * (2) source, no local PAGE_GRADIENT constant and no inline copy of the hero gradient.
 * Expected to FAIL on unfixed code.
 *
 * **Validates: Requirements 1.1.1, 1.1.5, 1.1.6, 1.1.8, 1.1.10, 1.1.12**
 */
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ session: null, profile: null, loading: false, isPro: false, signInWithGoogle: vi.fn(), signOut: vi.fn() }),
}));
vi.mock("@/components/PageShell", async (orig) => {
  const real = (await orig()) as Record<string, unknown>;
  return { ...real, default: ({ children }: { children?: React.ReactNode }) => <div data-testid="page-shell">{children}</div> };
});

const PAGES = [
  { file: "Login.tsx", route: "/login", load: () => import("@/pages/Login") },
  { file: "Terms.tsx", route: "/terms", load: () => import("@/pages/Terms") },
  { file: "Contact.tsx", route: "/contact", load: () => import("@/pages/Contact") },
  { file: "AuthCallback.tsx", route: "/auth/web-callback", load: () => import("@/pages/AuthCallback") },
  { file: "NotFound.tsx", route: "/this-route-does-not-exist", load: () => import("@/pages/NotFound") },
];

describe("inner pages use the shared frame", () => {
  for (const p of PAGES) {
    it(`${p.route} renders inside PageShell`, async () => {
      const { default: Page } = await p.load();
      const { getByTestId, queryByTestId } = render(
        <HelmetProvider>
          <MemoryRouter initialEntries={[p.route]}>
            <Routes>
              <Route path={p.route === "/this-route-does-not-exist" ? "*" : p.route} element={<Page />} />
            </Routes>
          </MemoryRouter>
        </HelmetProvider>
      );
      expect(queryByTestId("page-shell"), `${p.route} is not wrapped by PageShell`).not.toBeNull();
      expect(getByTestId("page-shell").textContent?.length ?? 0).toBeGreaterThan(0);
    });

    it(`${p.file} has no local PAGE_GRADIENT and no inline hero gradient literal, and imports PageShell`, () => {
      const src = readFileSync(resolve(__dirname, "../../pages", p.file), "utf8");
      const problems = [
        /\bPAGE_GRADIENT\s*=/.test(src) && "defines its own PAGE_GRADIENT",
        /linear-gradient\(180deg,\s*#4d86ff/.test(src) && "inline copy of the hero gradient (#4d86ff ...)",
        !/from\s+["']@\/components\/PageShell["']/.test(src) && "does not import PageShell",
      ].filter(Boolean);
      expect(problems, `${p.file}: ${problems.join("; ")}`).toEqual([]);
    });
  }
});
