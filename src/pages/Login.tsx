import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Monitor, NotebookPen, Sparkles, Eye, EyeOff } from "lucide-react";
import PageShell from "@/components/PageShell";
import { FIELD_INPUT, FIELD_LABEL, LINK_BUTTON } from "@/components/pages/PageBits";
import Wordmark from "@/components/Wordmark";
import logo from "@/assets/juskoe-logo.png";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { hasPendingDownload, resumePendingDownload } from "@/lib/download";
import { rememberCheckoutIntent, startProCheckout, takeCheckoutIntent } from "@/lib/checkout";

/** Official Google mark (Simple Icons / Google branding guidelines). */
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path
      fill="#4285F4"
      d="M23.06 12.25c0-.85-.08-1.67-.22-2.45H12v4.63h6.19a5.3 5.3 0 0 1-2.3 3.48v2.9h3.72c2.17-2 3.45-4.95 3.45-8.56Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.11 0 5.72-1.03 7.61-2.79l-3.72-2.89c-1.03.69-2.35 1.1-3.89 1.1-3 0-5.54-2.02-6.44-4.74H1.71v3A11.99 11.99 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.56 14.68a7.2 7.2 0 0 1 0-4.6v-3H1.71a12 12 0 0 0 0 10.6l3.85-3Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.69 0 3.21.58 4.4 1.72l3.3-3.3C17.71 1.19 15.1 0 12 0 7.44 0 3.5 2.62 1.71 6.44l3.85 3c.9-2.72 3.44-4.69 6.44-4.69Z"
    />
  </svg>
);

type Mode = "signin" | "signup";

/**
 * Turns a Supabase auth error into something a person can act on.
 * Supabase returns fairly terse strings, so the common ones are mapped by hand.
 */
const friendlyAuthError = (raw: string, mode: Mode): string => {
  const message = raw.toLowerCase();

  if (message.includes("email not confirmed") || message.includes("not confirmed")) {
    return "Your email isn't confirmed yet. Open the confirmation link we emailed you, then sign in.";
  }
  if (message.includes("invalid login credentials")) {
    return "That email and password don't match. Check your password, or create an account if you're new.";
  }
  if (
    message.includes("already registered") ||
    message.includes("already been registered") ||
    message.includes("user already exists")
  ) {
    return "That email already has an account. Sign in instead, or reset your password.";
  }
  if (message.includes("password should be at least")) {
    return "Passwords need at least 6 characters.";
  }
  if (message.includes("unable to validate email") || message.includes("invalid email")) {
    return "That doesn't look like a valid email address.";
  }
  if (message.includes("rate limit") || message.includes("too many")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (message.includes("signups not allowed") || message.includes("signup is disabled")) {
    return "New sign-ups are paused right now. Try Google sign-in instead.";
  }
  return raw || (mode === "signup" ? "Could not create your account." : "Could not sign you in.");
};

const BENEFITS = [
  { icon: Sparkles, title: "Free plan needs no card", text: "Start with a real free plan and upgrade only if you want more." },
  { icon: NotebookPen, title: "Notes and meetings in one place", text: "Your voice notes and meeting notes stay together in your account." },
  { icon: Monitor, title: "Windows and macOS", text: "Sign in once and download Juskoe for your computer." },
];

const Login = () => {
  const navigate = useNavigate();
  const { session, profile, loading, signInWithGoogle } = useAuth();
  const reduceMotion = useReducedMotion();

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // Supabase emails a 6-digit code after signUp, so the code is entered on this page
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // A download click is what usually sends people here, so say so up front.
  const pendingDownload = useMemo(hasPendingDownload, []);

  useEffect(() => {
    document.title = "Juskoe";
    return () => {
      document.title = "Juskoe";
    };
  }, []);

  // Deep link for shared links and QR codes: /login?upgrade=1 records the
  // upgrade intent up front, so a first-time visitor only has to tap
  // "Continue with Google" and the Pro checkout opens by itself. Declared
  // before the session effect below so the intent is already stored when that
  // effect calls takeCheckoutIntent(), and it rides out the Google redirect in
  // sessionStorage exactly like the download intent does.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wantsUpgrade = params.get("upgrade");
    if (wantsUpgrade === "1" || wantsUpgrade === "pro_monthly") {
      rememberCheckoutIntent("pro_monthly");
    } else if (wantsUpgrade === "pro_annual") {
      rememberCheckoutIntent("pro_annual");
    }
  }, []);

  // Already signed in (or just came back from Google) → finish what they started.
  useEffect(() => {
    if (loading || !session) return;

    // A pending download fires right here, an anchor click, so it does not
    // navigate away and the upgrade intent below still gets its turn.
    resumePendingDownload();

    const pendingUpgrade = takeCheckoutIntent();
    if (pendingUpgrade) {
      void startProCheckout({
        plan: pendingUpgrade,
        fullName: profile?.full_name ?? session.user?.user_metadata?.full_name ?? null,
      }).then((started) => {
        if (!started) navigate("/account", { replace: true });
      });
      return;
    }

    navigate("/account", { replace: true });
  }, [loading, session, profile, navigate]);

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setGoogleBusy(true);
    try {
      await signInWithGoogle(`${window.location.origin}/auth/web-callback`);
      // On success the browser leaves this page for Google's consent screen.
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not start Google sign-in. Please try again."
      );
      setGoogleBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Enter your email and password.");
      return;
    }
    const trimmedName = name.trim();
    if (mode === "signup" && !trimmedName) {
      setError("Enter your name.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            // Same shape the desktop app uses, so full_name lands in user metadata.
            data: { full_name: trimmedName },
            emailRedirectTo: `${window.location.origin}/auth/web-callback`,
          },
        });
        if (signUpError) {
          setError(friendlyAuthError(signUpError.message, "signup"));
          return;
        }
        // Supabase returns a user with no identities when the address is taken
        // and "confirm email" is on, rather than an explicit error.
        if (data.user && data.user.identities && data.user.identities.length === 0) {
          setError("That email already has an account. Sign in instead, or reset your password.");
          setMode("signin");
          return;
        }
        if (!data.session) {
          // Confirmation is on: Supabase just emailed a 6-digit code, so move to the in-page verification step.
          setAwaitingCode(true);
          setCode("");
          setNotice(`We emailed a 6-digit code to ${trimmedEmail}. Enter it below to finish creating your account.`);
          setPassword("");
          return;
        }
        // Email confirmation is off → the session effect above takes over.
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (signInError) {
        setError(friendlyAuthError(signInError.message, "signin"));
        return;
      }
      // Signed in → the session effect above resumes any pending download/upgrade.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (code.length < 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }

    setSubmitting(true);
    try {
      // Supabase labels the emailed code differently depending on which
      // template sent it: "signup" for a signup-confirmation code, "email" for
      // a magic-link / OTP code. We cannot tell which one the project is
      // configured for from the browser, so try "signup" first and retry once
      // as "email" on any error before telling the user the code is bad.
      const { error: signupTypeError } = await supabase.auth.verifyOtp({
        email: trimmedEmail,
        token: code,
        type: "signup",
      });

      let failure = signupTypeError;
      if (failure) {
        const { error: emailTypeError } = await supabase.auth.verifyOtp({
          email: trimmedEmail,
          token: code,
          type: "email",
        });
        failure = emailTypeError;
      }

      if (failure) {
        setError(
          "That code is incorrect or expired. Check the email again or request a new one."
        );
        return;
      }

      // Verified → verifyOtp returns a session, and the session effect above
      // handles the redirect plus any pending download/upgrade. Nothing to do here.
      setNotice("Verified. Setting up your account…");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify that code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    // Guarded so a double tap cannot fire two resends and trip the rate limit.
    if (submitting) return;
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    setSubmitting(true);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: trimmedEmail,
      });
      if (resendError) {
        setError(friendlyAuthError(resendError.message, "signup"));
        return;
      }
      setNotice(`New code sent to ${trimmedEmail}. It can take a moment to arrive.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send a new code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    setNotice(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter your email address first, then tap Forgot password.");
      return;
    }
    setSubmitting(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/auth/web-callback`,
      });
      if (resetError) {
        setError(friendlyAuthError(resetError.message, "signin"));
        return;
      }
      setNotice(`Password reset link sent to ${trimmedEmail}. Check your inbox.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the reset email.");
    } finally {
      setSubmitting(false);
    }
  };

  const busy = loading || submitting || googleBusy;
  const isSignup = mode === "signup";
  // Only ever reachable after a successful signUp, never in sign-in mode.
  const showCodeStep = awaitingCode && isSignup;

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const subtitle = pendingDownload
    ? isSignup
      ? "Create your account and your download starts automatically."
      : "Sign in and your download starts automatically."
    : isSignup
      ? "Free to start. Sync your notes and download Juskoe."
      : "Manage your plan, sync your notes and download Juskoe.";

  const rise = (delay: number) =>
    reduceMotion
      ? { initial: false as const }
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
        };

  return (
    <PageShell layout="bare" footer={false}>
      <div className="relative mx-auto grid w-full max-w-[1180px] items-center gap-10 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-16">
        {/* Brand panel (large screens only) */}
        <motion.div {...rise(0.1)} className="hidden max-w-[540px] lg:block">
          <span className="inline-flex items-center rounded-full bg-white/70 px-4 py-2 text-[12.5px] font-bold uppercase tracking-[0.16em] text-[#3320c9] shadow-[0_8px_24px_-12px_rgba(40,30,160,0.5)] backdrop-blur">
            Your Juskoe account
          </span>
          <p className="cond mt-6 text-[clamp(3.4rem,5.6vw,5.4rem)] text-[#111]" aria-hidden="true">
            {isSignup ? (
              <>
                <span className="block">Create your</span>
                <span className="block text-[#3320c9]">account.</span>
              </>
            ) : (
              <>
                <span className="block">Welcome</span>
                <span className="block text-[#3320c9]">back.</span>
              </>
            )}
          </p>
          <p className="mt-6 max-w-[30rem] text-[17px] leading-relaxed text-[#2f2c44]">
            {pendingDownload
              ? "One quick step and your download starts on its own."
              : "One account for your plan, your synced notes and your downloads."}
          </p>

          <ul className="mt-9 space-y-3">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <li
                key={title}
                className="flex items-start gap-4 rounded-[28px] bg-white p-5 shadow-[0_30px_70px_-40px_rgba(60,40,180,0.5)]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#f5f3ff] text-[#3a22d8]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="block">
                  <span className="block text-[16px] font-semibold text-[#17151d]">{title}</span>
                  <span className="mt-0.5 block text-[14px] leading-relaxed text-[#4b4760]">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Form card */}
        <motion.div
          {...rise(0)}
          className="w-full max-w-[460px] justify-self-center rounded-[32px] bg-white p-6 shadow-[0_30px_70px_-40px_rgba(60,40,180,0.5)] sm:p-9 lg:justify-self-end"
        >
          <Link to="/" aria-label="Juskoe home" className="inline-flex cursor-pointer items-center gap-2.5">
            <img src={logo} alt="" width={36} height={36} className="block h-9 w-9" draggable={false} />
            <Wordmark size={24} />
          </Link>

          {/* Sign in / sign up switch */}
          <div role="group" aria-label="Sign in or create an account" className="relative mt-6 grid grid-cols-2 rounded-[18px] bg-[#f5f3ff] p-1">
            <span
              aria-hidden="true"
              className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-[14px] bg-white shadow-[0_6px_16px_-8px_rgba(60,40,180,0.45)] transition-transform duration-300 ease-out"
              style={{ transform: isSignup ? "translateX(100%)" : "translateX(0)" }}
            />
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                disabled={busy}
                aria-pressed={mode === m}
                className={`relative z-10 h-11 cursor-pointer rounded-[14px] text-[15px] font-semibold transition-colors duration-200 disabled:cursor-progress ${
                  mode === m ? "text-[#3320c9]" : "text-[#6b6780] hover:text-[#17151d]"
                }`}
              >
                {m === "signin" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>

          <h1 className="cond mt-7 text-[clamp(1.7rem,6.4vw,2.1rem)] text-[#111]">
            {isSignup ? "Create your account" : "Sign in to Juskoe"}
          </h1>
          <p className="mt-2 min-h-[3rem] text-[15px] leading-6 text-[#4b4760]">{subtitle}</p>

          {showCodeStep ? (
            <form onSubmit={handleVerifyCode} noValidate className="mt-5">
              <label htmlFor="login-code" className={FIELD_LABEL}>6-digit code</label>
              <input
                id="login-code"
                name="code"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                disabled={busy}
                className={`${FIELD_INPUT} text-center text-[22px] font-bold tracking-[0.4em]`}
              />
              <button type="submit" disabled={busy || code.length < 6} className="btn btn-purple mt-4 w-full disabled:cursor-progress disabled:opacity-70">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {submitting ? "Verifying…" : "Verify and continue"}
              </button>
              <div className="mt-3 flex items-center justify-between">
                <button type="button" onClick={handleResendCode} disabled={busy} className={LINK_BUTTON}>Resend code</button>
                <button type="button" onClick={() => { setAwaitingCode(false); setCode(""); setError(null); setNotice(null); }} disabled={busy} className={LINK_BUTTON}>Use a different email</button>
              </div>
            </form>
          ) : (
            <>
          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="btn btn-white mt-5 w-full ring-1 ring-black/10 disabled:cursor-progress disabled:opacity-60"
          >
            {googleBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <GoogleIcon />}
            {googleBusy ? "Opening Google…" : "Continue with Google"}
          </button>

          <p className="my-5 text-center text-[13px] font-medium text-[#6b6780]">or use your email</p>

          <form onSubmit={handleEmailSubmit} noValidate>
            {isSignup && (
              <div className="mb-4">
                <label htmlFor="login-name" className={FIELD_LABEL}>Name</label>
                <input id="login-name" name="name" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" disabled={busy} className={FIELD_INPUT} />
              </div>
            )}
            <div>
              <label htmlFor="login-email" className={FIELD_LABEL}>
                Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={busy}
                className={FIELD_INPUT}
              />
            </div>

            <div className="mt-4">
              <label htmlFor="login-password" className={FIELD_LABEL}>
                Password
              </label>
              <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSignup ? "At least 6 characters" : "Your password"}
                disabled={busy}
                className={`${FIELD_INPUT} pr-12`}
              />
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center text-[#6b6780] transition-colors duration-200 hover:text-[#17151d]">
                  {showPassword ? <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" /> : <Eye className="h-[18px] w-[18px]" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {/* Same height in both modes: the hint and the reset link share one slot. */}
            <div className="flex h-10 items-center">
              {isSignup ? (
                <p className="text-[13px] text-[#6b6780]">Use at least 6 characters.</p>
              ) : (
                <button type="button" onClick={handleReset} disabled={busy} className={LINK_BUTTON}>
                  Forgot password?
                </button>
              )}
            </div>

            <button type="submit" disabled={busy} className="btn btn-purple mb-1 w-full disabled:cursor-progress disabled:opacity-70">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting
                ? isSignup
                  ? "Creating account…"
                  : "Signing in…"
                : isSignup
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>
            </>
          )}

          {/* Message slot: reserved so an error or notice does not push the card around. */}
          <div className="mt-4 min-h-[60px]">
            {loading && !submitting && !googleBusy && !error && !notice && (
              <p className="flex items-center gap-2 px-1 py-2 text-[13px] text-[#6b6780]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Checking your session…
              </p>
            )}

            {notice && (
              <div role="status" className="flex items-start gap-2.5 rounded-[16px] bg-emerald-50 px-4 py-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                <span className="text-[13.5px] leading-relaxed text-emerald-900">{notice}</span>
              </div>
            )}

            {error && (
              <div role="alert" className="mt-2 flex items-start gap-2.5 rounded-[16px] bg-red-50 px-4 py-3 first:mt-0">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                <span className="text-[13.5px] leading-relaxed text-red-900">{error}</span>
              </div>
            )}
          </div>

          <div className="mt-3 rounded-[18px] bg-[#f5f3ff] px-4 py-3">
            <p className="text-[13.5px] leading-relaxed text-[#4b4760]">
              The free plan needs no card. By continuing you agree to our{" "}
              <Link to="/terms" className="font-semibold text-[#3320c9] hover:underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link to="/privacy" className="font-semibold text-[#3320c9] hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>

          <Link
            to="/"
            className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#4b4760] transition-colors duration-200 hover:text-[#17151d]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        </motion.div>
      </div>
    </PageShell>
  );
};

export default Login;
