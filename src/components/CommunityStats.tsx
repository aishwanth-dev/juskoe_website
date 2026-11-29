import { motion, useReducedMotion } from "framer-motion";
import { Crown, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchPublicStats, type PublicStats } from "@/lib/stats";
import CountUp from "./motion/CountUp";

/**
 * Live, aggregate-only counts straight from the public Supabase RPCs
 * (see src/lib/stats.ts). These are the only numbers shown on the site.
 * Each card is dropped when its RPC does not answer, and the whole block is
 * hidden when neither does.
 */
const CommunityStats = () => {
  const reduce = useReducedMotion();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchPublicStats().then((s) => {
      if (cancelled) return;
      setStats(s);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loaded && !stats) return null;

  const cards = [
    { key: "members", icon: Users, label: "Members", sub: "Signed up with Google or email", value: stats?.members ?? null },
    { key: "pro", icon: Crown, label: "Pro members", sub: "On a paid Pro plan", value: stats?.proMembers ?? null },
  ].filter((c) => !loaded || c.value !== null);

  if (cards.length === 0) return null;

  return (
    <div className="mt-16" aria-label="Live community numbers">
      <p className="text-center text-sm font-semibold uppercase tracking-[0.18em] text-violet-300">
        <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-400 align-middle motion-reduce:animate-none" aria-hidden="true" />
        Live from our servers
      </p>
      <div className="mx-auto mt-6 grid max-w-3xl gap-4 sm:grid-cols-2">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <motion.div
              key={c.key}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12, duration: 0.6 }}
              className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition-colors duration-200 hover:bg-white/[0.07]"
            >
              <Icon className="h-5 w-5 text-violet-300" aria-hidden="true" />
              <p className="display mt-4 text-6xl text-white">
                {loaded && c.value !== null ? <CountUp to={c.value} /> : <span className="opacity-30">0</span>}
              </p>
              <p className="mt-2 text-base font-semibold text-white">{c.label}</p>
              <p className="text-sm text-[#b4b0c2]">{c.sub}</p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default CommunityStats;
