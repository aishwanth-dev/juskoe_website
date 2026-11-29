import { useRef, useState } from "react";
import AuraCanvas from "./AuraCanvas";
import type { AuraDemoState } from "./auraProfiles";

/**
 * The Juskoe aura blob: the same shader the desktop overlay renders, drawn by AuraCanvas (raw WebGL, no three.js).
 * It fills its parent. Without WebGL it falls back to a soft violet sphere. `levelRef` (0..1) is an optional voice level.
 */
const AuraBlob = ({ state, levelRef, className = "" }: { state: AuraDemoState; levelRef?: React.MutableRefObject<number>; className?: string }) => {
  const [failed, setFailed] = useState(false);
  const own = useRef(0);
  return (
    <div className={`relative h-full w-full ${className}`}>
      {failed ? (
        <span className="absolute inset-[12%] rounded-full" style={{ background: "radial-gradient(circle at 36% 30%, #ffffff 0%, #ead9ff 20%, #a855f7 56%, #3b1d8f 100%)" }} />
      ) : (
        <AuraCanvas state={state} levelRef={levelRef ?? own} onFallback={() => setFailed(true)} />
      )}
    </div>
  );
};

export default AuraBlob;
