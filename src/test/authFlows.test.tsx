import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import "./explore/envStubs";

/**
 * Preservation (task 9): Login and AuthCallback behaviour, observed on the UNFIXED pages. Only behaviour and visible text are asserted
 * (no classes or pixels), so restyling them onto PageShell / AuthCard must leave every test here green.
 *
 * Observed behaviour (unfixed):
 *  Login     two modes (Sign in / Sign up) switched by two toggle buttons; Email and Password fields; submit button "Sign in" / "Create account";
 *            "Forgot password?" in sign-in mode and the hint "Use at least 6 characters." in sign-up mode; empty submit shows an alert;
 *            Supabase calls and their messages; a ready session redirects to /account (or starts a pending Pro checkout first).
 *  Callback  shows "Signing you in…"; an OAuth error in the URL, or 12 s (TIMEOUT_MS) without a session, shows "Sign-in didn't complete"
 *            with a link back to /login; a ready session redirects to /account.
 *
 * **Validates: Requirements 3.8, 3.13, 2.1.1, 2.1.3, 2.1.10**
 */
const auth = vi.hoisted(() => ({
  value: { session: null as unknown, profile: null as unknown, loading: false, isPro: false, signInWithGoogle: vi.fn() },
}));
const sb = vi.hoisted(() => ({ signUp: vi.fn(), signInWithPassword: vi.fn(), resetPasswordForEmail: vi.fn() }));
const co = vi.hoisted(() => ({ takeCheckoutIntent: vi.fn(() => null as string | null), startProCheckout: vi.fn(async () => true), rememberCheckoutIntent: vi.fn() }));
const dl = vi.hoisted(() => ({ hasPendingDownload: vi.fn(() => false), resumePendingDownload: vi.fn() }));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => auth.value }));
vi.mock("@/lib/supabase", async (orig) => ({ ...((await orig()) as object), supabase: { auth: sb } }));
vi.mock("@/lib/checkout", async (orig) => ({ ...((await orig()) as object), ...co }));
vi.mock("@/lib/download", async (orig) => ({ ...((await orig()) as object), ...dl }));

import Login from "@/pages/Login";
import AuthCallback from "@/pages/AuthCallback";

const READY = { user: { id: "u1", user_metadata: { full_name: "Asha Rao" } } };
const setAuth = (patch: Partial<typeof auth.value>) => { auth.value = { ...auth.value, ...patch }; };

const loginTree = (entry = "/login") => (
  <MemoryRouter initialEntries={[entry]}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/account" element={<div>ACCOUNT MARKER</div>} />
    </Routes>
  </MemoryRouter>
);
const callbackTree = () => (
  <MemoryRouter initialEntries={["/auth/web-callback"]}>
    <Routes>
      <Route path="/auth/web-callback" element={<AuthCallback />} />
      <Route path="/login" element={<div>LOGIN MARKER</div>} />
      <Route path="/account" element={<div>ACCOUNT MARKER</div>} />
    </Routes>
  </MemoryRouter>
);
const h1 = () => screen.getByRole("heading", { level: 1 }).textContent;

beforeEach(() => {
  auth.value = { session: null, profile: null, loading: false, isPro: false, signInWithGoogle: vi.fn() };
  for (const f of [sb.signUp, sb.signInWithPassword, sb.resetPasswordForEmail, co.startProCheckout, co.rememberCheckoutIntent, dl.resumePendingDownload]) f.mockReset();
  co.takeCheckoutIntent.mockReset().mockReturnValue(null);
  co.startProCheckout.mockResolvedValue(true);
  dl.hasPendingDownload.mockReset().mockReturnValue(false);
  window.history.replaceState({}, "", "/");
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("Login", () => {
  it("starts in sign-in mode and toggles to sign-up and back", () => {
    render(loginTree());
    expect(h1()).toBe("Sign in to Juskoe");
    expect(screen.getByRole("button", { name: "Sign in", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Forgot password?" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
    expect(h1()).toBe("Create your account");
    expect(screen.getByRole("button", { name: "Create account" })).toBeInTheDocument();
    expect(screen.getByText("Use at least 6 characters.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Forgot password?" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Sign in", pressed: false }));
    expect(h1()).toBe("Sign in to Juskoe");
  });

  it("shows the Email and Password fields, Google button and the Terms and Privacy links", () => {
    render(loginTree());
    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: /Continue with Google/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
  });

  it("an empty submit shows an alert and calls Supabase for nothing", async () => {
    render(loginTree());
    fireEvent.submit(screen.getByLabelText("Email").closest("form")!);
    expect((await screen.findByRole("alert")).textContent).toBe("Enter your email and password.");
    expect(sb.signInWithPassword).not.toHaveBeenCalled();
  });

  it("sign in sends the trimmed email and the password, and maps invalid credentials to a readable message", async () => {
    sb.signInWithPassword.mockResolvedValue({ error: { message: "Invalid login credentials" } });
    render(loginTree());
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "  asha@example.com " } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret12" } });
    fireEvent.submit(screen.getByLabelText("Email").closest("form")!);
    expect((await screen.findByRole("alert")).textContent).toBe("That email and password don't match. Check your password, or create an account if you're new.");
    expect(sb.signInWithPassword).toHaveBeenCalledWith({ email: "asha@example.com", password: "secret12" });
  });

  it("sign up asks Supabase with the web-callback redirect and moves to the 6-digit code step when no session comes back", async () => {
    sb.signUp.mockResolvedValue({ data: { user: { identities: [{ id: "i1" }] }, session: null }, error: null });
    render(loginTree());
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Asha Rao" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "new@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret12" } });
    fireEvent.submit(screen.getByLabelText("Email").closest("form")!);
    expect((await screen.findByRole("status")).textContent).toBe("We emailed a 6-digit code to new@example.com. Enter it below to finish creating your account.");
    expect(screen.getByLabelText("6-digit code")).toBeInTheDocument(); // the code is entered on this page
    expect(sb.signUp).toHaveBeenCalledWith({ email: "new@example.com", password: "secret12", options: { data: { full_name: "Asha Rao" }, emailRedirectTo: `${window.location.origin}/auth/web-callback` } });
  });

  it("sign up with an address that already exists reports it and returns to sign-in mode", async () => {
    sb.signUp.mockResolvedValue({ data: { user: { identities: [] }, session: null }, error: null });
    render(loginTree());
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Asha Rao" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "old@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret12" } });
    fireEvent.submit(screen.getByLabelText("Email").closest("form")!);
    expect((await screen.findByRole("alert")).textContent).toBe("That email already has an account. Sign in instead, or reset your password.");
    expect(h1()).toBe("Sign in to Juskoe");
  });

  it("Forgot password needs an email first, then asks Supabase for a reset link", async () => {
    sb.resetPasswordForEmail.mockResolvedValue({ error: null });
    render(loginTree());
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Enter your email address first, then tap Forgot password.");
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "asha@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect((await screen.findByRole("status")).textContent).toBe("Password reset link sent to asha@example.com. Check your inbox.");
    expect(sb.resetPasswordForEmail).toHaveBeenCalledWith("asha@example.com", { redirectTo: `${window.location.origin}/auth/web-callback` });
  });

  it("Continue with Google starts OAuth with the web-callback URL", async () => {
    render(loginTree());
    fireEvent.click(screen.getByRole("button", { name: /Continue with Google/ }));
    await waitFor(() => expect(auth.value.signInWithGoogle).toHaveBeenCalledWith(`${window.location.origin}/auth/web-callback`));
  });

  it("a ready session resumes a pending download and redirects to /account", async () => {
    setAuth({ session: READY });
    render(loginTree());
    expect(await screen.findByText("ACCOUNT MARKER")).toBeInTheDocument();
    expect(dl.resumePendingDownload).toHaveBeenCalledTimes(1);
    expect(co.startProCheckout).not.toHaveBeenCalled();
  });

  it("a ready session with a pending Pro upgrade starts that checkout (with the user's name) before going anywhere", async () => {
    co.takeCheckoutIntent.mockReturnValue("pro_annual");
    setAuth({ session: READY });
    render(loginTree());
    await waitFor(() => expect(co.startProCheckout).toHaveBeenCalledWith({ plan: "pro_annual", fullName: "Asha Rao" }));
    await act(async () => {});
    expect(screen.queryByText("ACCOUNT MARKER")).toBeNull(); // checkout started, so no redirect
  });

  it("if that checkout does not start, it falls back to /account", async () => {
    co.takeCheckoutIntent.mockReturnValue("pro_monthly");
    co.startProCheckout.mockResolvedValue(false);
    setAuth({ session: READY });
    render(loginTree());
    expect(await screen.findByText("ACCOUNT MARKER")).toBeInTheDocument();
  });

  it("?upgrade=1 remembers a monthly upgrade intent", () => {
    window.history.replaceState({}, "", "/login?upgrade=1");
    render(loginTree("/login?upgrade=1"));
    expect(co.rememberCheckoutIntent).toHaveBeenCalledWith("pro_monthly");
  });
});

describe("AuthCallback (/auth/web-callback)", () => {
  it("shows the signing-in state while it waits", () => {
    render(callbackTree());
    expect(h1()).toBe("Signing you in…");
  });

  it("shows the OAuth error from the query string, with a link back to sign in", () => {
    window.history.replaceState({}, "", "/auth/web-callback?error=access_denied&error_description=User%20cancelled");
    render(callbackTree());
    expect(h1()).toBe("Sign-in didn't complete");
    expect(screen.getByRole("alert").textContent).toBe("User cancelled");
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/login");
  });

  it("reads the error from the hash, and falls back to the error code when there is no description", () => {
    window.history.replaceState({}, "", "/auth/web-callback#error=server_error");
    render(callbackTree());
    expect(screen.getByRole("alert").textContent).toBe("server_error");
  });

  it("gives up after 12 seconds (TIMEOUT_MS) without a session", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    render(callbackTree());
    act(() => { vi.advanceTimersByTime(11_999); });
    expect(h1()).toBe("Signing you in…");
    act(() => { vi.advanceTimersByTime(1); });
    expect(h1()).toBe("Sign-in didn't complete");
    expect(screen.getByRole("alert").textContent).toBe("We couldn't confirm your session. Please try signing in again.");
  });

  it("a ready session cleans the URL, resumes a pending download and redirects to /account", async () => {
    window.history.replaceState({}, "", "/auth/web-callback?code=abc");
    setAuth({ session: READY });
    render(callbackTree());
    expect(await screen.findByText("ACCOUNT MARKER")).toBeInTheDocument();
    expect(dl.resumePendingDownload).toHaveBeenCalledTimes(1);
    expect(window.location.search).toBe("");
  });

  it("does nothing while the session is still loading", async () => {
    setAuth({ loading: true, session: READY });
    render(callbackTree());
    await act(async () => {});
    expect(screen.queryByText("ACCOUNT MARKER")).toBeNull();
    expect(dl.resumePendingDownload).not.toHaveBeenCalled();
  });

  it("a pending Pro upgrade starts checkout instead of opening /account", async () => {
    co.takeCheckoutIntent.mockReturnValue("pro_monthly");
    setAuth({ session: READY });
    render(callbackTree());
    await waitFor(() => expect(co.startProCheckout).toHaveBeenCalledWith({ plan: "pro_monthly", fullName: "Asha Rao" }));
    expect(screen.queryByText("ACCOUNT MARKER")).toBeNull();
  });
});

describe("Login: session state x mode table (seeded, 200 iterations)", () => {
  type SessionState = "none" | "loading" | "ready";
  type Mode = "signin" | "signup";
  const states: SessionState[] = ["none", "loading", "ready"];
  const modes: Mode[] = ["signin", "signup"];
  /** The observed table. */
  const expected = (s: SessionState, m: Mode) =>
    s === "ready"
      ? { redirected: true }
      : { redirected: false, h1: m === "signup" ? "Create your account" : "Sign in to Juskoe", checking: s === "loading", submitDisabled: s === "loading", submit: m === "signup" ? "Create account" : "Sign in" };

  // mulberry32: small seeded generator, so a failure names the exact iteration
  const rng = (seed: number) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  it("matches the observed table for 200 random (state, mode) pairs", async () => {
    const next = rng(20260512);
    for (let i = 0; i < 200; i++) {
      const s = states[Math.floor(next() * states.length)];
      const m = modes[Math.floor(next() * modes.length)];
      const where = `iteration ${i}: state=${s} mode=${m}`;
      auth.value = { session: null, profile: null, loading: false, isPro: false, signInWithGoogle: vi.fn() };
      dl.resumePendingDownload.mockReset();
      co.takeCheckoutIntent.mockReturnValue(null);
      const view = render(loginTree());
      if (m === "signup") fireEvent.click(screen.getByRole("button", { name: "Sign up" })); // choose the mode while the form is usable
      auth.value = { ...auth.value, session: s === "ready" ? READY : null, loading: s === "loading" };
      view.rerender(loginTree());
      const want = expected(s, m);
      if (want.redirected) {
        expect(await screen.findByText("ACCOUNT MARKER"), where).toBeInTheDocument();
      } else {
        await act(async () => {});
        expect(h1(), where).toBe(want.h1);
        expect(screen.queryByText("ACCOUNT MARKER"), where).toBeNull();
        expect(!!screen.queryByText("Checking your session…"), where).toBe(want.checking);
        const submit = screen.getByLabelText("Email").closest("form")!.querySelector('button[type="submit"]') as HTMLButtonElement;
        expect(submit.textContent, where).toBe(want.submit);
        expect(submit.disabled, where).toBe(want.submitDisabled);
      }
      view.unmount();
    }
  }, 180_000);
});
