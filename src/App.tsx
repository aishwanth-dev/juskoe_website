import { lazy, Suspense, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { motion, useReducedMotion } from "framer-motion";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import { AuthProvider } from "@/hooks/useAuth";

// The landing page (Index) loads eagerly since it's the entry point. Every
// other route is code-split so its JS is only fetched when visited, keeping
// the initial page load small and snappy.
const NotFound = lazy(() => import("./pages/NotFound"));
const About = lazy(() => import("./pages/About"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const Contact = lazy(() => import("./pages/Contact"));
const ModePage = lazy(() => import("./pages/ModePage"));
const Download = lazy(() => import("./pages/Download"));
const PricingPage = lazy(() => import("./pages/PricingPage"));
const Login = lazy(() => import("./pages/Login"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const Account = lazy(() => import("./pages/Account"));

const queryClient = new QueryClient();

/**
 * Scrolls to the top on route changes and to the element on hash links such as
 * /#pricing (which also works when arriving from another page).
 */
const ScrollManager = () => {
  const { pathname, hash } = useLocation();
  const reduce = useReducedMotion();
  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      let tries = 0;
      const attempt = () => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        } else if (tries++ < 20) {
          window.setTimeout(attempt, 100);
        }
      };
      attempt();
      return;
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname, hash, reduce]);
  return null;
};

/**
 * A quick left to right wipe over the page when you move between routes.
 * It never blocks the content (pointer-events none, 0.55 s total), is skipped on
 * the first load, and is off with reduced motion.
 */
const RouteWipe = () => {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const first = useRef(true);
  const prev = useRef(pathname);
  const changed = prev.current !== pathname;
  useEffect(() => {
    first.current = false;
    prev.current = pathname;
  }, [pathname]);
  if (reduce || first.current || !changed) return null;
  return (
    <motion.div
      key={pathname}
      aria-hidden="true"
      initial={{ scaleX: 1 }}
      animate={{ scaleX: 0 }}
      transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
      style={{ transformOrigin: "100% 50%" }}
      className="pointer-events-none fixed inset-0 z-[90] bg-gradient-to-r from-[#5424df] via-[#7a3cf0] to-[#09080f]"
    />
  );
};

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <ScrollManager />
            <RouteWipe />
            <Suspense fallback={<div className="min-h-screen bg-[#09080f]" />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/about" element={<About />} />
                <Route path="/pricing" element={<PricingPage />} />
                <Route path="/download" element={<Download />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/modes/ai" element={<ModePage mode="ai" />} />
                <Route path="/modes/grammar" element={<ModePage mode="grammar" />} />
                <Route path="/modes/notes" element={<ModePage mode="notes" />} />
          <Route path="/modes/meetings" element={<ModePage mode="meetings" />} />
                <Route path="/modes/rewrite" element={<ModePage mode="rewrite" />} />

                {/* Auth + billing (web). The desktop OAuth hand-off lives at the
                    static /auth/callback/ page and is intentionally not a SPA route. */}
                <Route path="/login" element={<Login />} />
                <Route path="/auth/web-callback" element={<AuthCallback />} />
                <Route path="/account" element={<Account />} />

                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
