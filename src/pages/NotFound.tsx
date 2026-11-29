import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import PageShell from "@/components/PageShell";
import { AuthCard } from "@/components/pages/PageBits";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <PageShell layout="bare">
      <AuthCard title="Page not found">
        <p className="cond mb-2 text-[clamp(4rem,16vw,6.5rem)] text-[#3320c9]" aria-hidden="true">404</p>
        <p className="mb-7 text-[15px] leading-relaxed text-[#4b4760]">This page does not exist, or it has moved.</p>
        <Link to="/" className="btn btn-purple">
          Return to Home
        </Link>
      </AuthCard>
    </PageShell>
  );
};

export default NotFound;
