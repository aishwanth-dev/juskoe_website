import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import PageShell from "@/components/PageShell";
import { AuthCard } from "@/components/pages/PageBits";
import { useAuth } from "@/hooks/useAuth";
import { takeCheckoutIntent, startProCheckout } from "@/lib/checkout";
import { resumePendingDownload } from "@/lib/download";

/**
 * Web OAuth landing route (/auth/web-callback).
 *
 * The Supabase client is configured with detectSessionInUrl, so it consumes the
 * code/tokens from this URL on load. This page only waits for the resulting
 * session and then forwards the user on.
 *
 * This is intentionally separate from the desktop hand-off page at
 * /auth/callback/index.html, which relays tokens to the local Juskoe app.
 */
const TIMEOUT_MS = 12000;

const readOAuthError = (): string | null => {
  const fromQuery = new URLSearchParams(window.location.search);
  const fromHash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const description =
    fromQuery.get("error_description") ?? fromHash.get("error_description");
  const code = fromQuery.get("error") ?? fromHash.get("error");
  if (!description && !code) return null;
  return description ?? code;
};

const AuthCallback = () => {
  const navigate = useNavigate();
  const { session, profile, loading } = useAuth();
  const oauthError = useMemo(readOAuthError, []);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    document.title = "Signing you in | Juskoe";
    return () => {
      document.title = "Juskoe";
    };
  }, []);

  useEffect(() => {
    if (oauthError) return;
    const timer = window.setTimeout(() => setTimedOut(true), TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [oauthError]);

  useEffect(() => {
    if (oauthError || loading || !session) return;

    // Clean the OAuth params out of the address bar before moving on.
    window.history.replaceState({}, document.title, "/auth/web-callback");

    // Resume a download the visitor asked for before signing in. This is an
    // anchor click, so it does not navigate away, the upgrade intent below
    // still gets its turn, and either way we land on /account.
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
  }, [oauthError, loading, session, profile, navigate]);

  const failed = Boolean(oauthError) || (timedOut && !session);

  return (
    <PageShell layout="bare" footer={false}>
      <AuthCard title={failed ? "Sign-in didn't complete" : "Signing you in…"}>
        {failed ? (
          <>
            <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-red-50">
              <AlertCircle className="h-[22px] w-[22px] text-red-600" aria-hidden="true" />
            </span>
            <p role="alert" className="mb-6 text-[15px] leading-relaxed text-[#4b4760]">
              {oauthError ?? "We couldn't confirm your session. Please try signing in again."}
            </p>
            <Link to="/login" className="btn btn-black">
              Back to sign in
            </Link>
          </>
        ) : (
          <>
            <Loader2 className="mx-auto mb-4 h-7 w-7 animate-spin text-[#3a22d8]" aria-hidden="true" />
            <p className="text-[15px] leading-relaxed text-[#4b4760]">Finishing up with Google. This only takes a moment.</p>
          </>
        )}
      </AuthCard>
    </PageShell>
  );
};

export default AuthCallback;
