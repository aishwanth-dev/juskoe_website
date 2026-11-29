import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import AuraBlob from "../aura/AuraBlob";
import type { AuraDemoState } from "../aura/auraProfiles";

/**
 * The real Juskoe orb: the aura of the desktop overlay (the same shader, see ../aura/AuraCanvas). While listening, a made-up
 * voice level drives the organic wobble, the way the microphone does in the app. The orb never moves; only its state changes.
 */
export type OrbState = "listening" | "processing" | "done";

const AURA: Record<OrbState, AuraDemoState> = { listening: "listening", processing: "processing", done: "success" };

const JuskoeOrb = ({ state, size = 72, className = "" }: { state: OrbState; size?: number; className?: string }) => {
  const reduce = !!useReducedMotion();
  const level = useRef(0);
  useEffect(() => {
    if (state !== "listening" || reduce) { level.current = 0; return; }
    const id = window.setInterval(() => { level.current = 0.25 + Math.random() * 0.55; }, 110);
    return () => { window.clearInterval(id); level.current = 0; };
  }, [state, reduce]);
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} data-orb={state} data-orb-engine="aura" aria-hidden="true">
      <AuraBlob state={AURA[state]} levelRef={level} />
    </div>
  );
};

export default JuskoeOrb;
