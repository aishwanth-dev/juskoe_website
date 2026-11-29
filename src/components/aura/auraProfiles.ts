/**
 * Visual profiles for the website aura blob.
 *
 * The values are taken from the desktop app (src/renderer/components/AuraBlob/AuraConfig.ts)
 * so the website blob looks and moves like the real one. Only the four states the
 * website shows are included.
 */
export type AuraDemoState = "idle" | "listening" | "processing" | "success";

export interface AuraParams {
  speed: number;
  stagger: number;
  radius: number;
  density: number;
  warp: number;
  warpScale: number;
  gain: number;
  exposure: number;
  contrast: number;
  hueDrift: number;
  pulse: number;
  pulseRate: number;
  opacity: number;
  audioReactivity: number;
}

export interface AuraProfile {
  tintA: string;
  tintB: string;
  tintC: string;
  params: AuraParams;
  /** Short label used by the demo status pill. */
  label: string;
}

export const AURA_PROFILES: Record<AuraDemoState, AuraProfile> = {
  idle: {
    label: "Ready",
    tintA: "#D8B4FE",
    tintB: "#A855F7",
    tintC: "#4338CA",
    params: {
      speed: 0.45, stagger: 2.3, radius: 4.0, density: 0.9, warp: 0.25, warpScale: 1.8,
      gain: 2.6, exposure: 130, contrast: 1.0, hueDrift: 0.9, pulse: 0.12, pulseRate: 0.5,
      opacity: 0.92, audioReactivity: 0.3,
    },
  },
  listening: {
    label: "Listening",
    tintA: "#FFFFFF",
    tintB: "#9333EA",
    tintC: "#2A1B6B",
    params: {
      speed: 0.58, stagger: 2.3, radius: 4.05, density: 0.88, warp: 0.28, warpScale: 1.85,
      gain: 2.75, exposure: 135, contrast: 1.04, hueDrift: 0.85, pulse: 0.18, pulseRate: 0.65,
      opacity: 1, audioReactivity: 1.0,
    },
  },
  processing: {
    label: "Processing",
    tintA: "#FEF08A",
    tintB: "#FACC15",
    tintC: "#CA8A04",
    params: {
      speed: 0.9, stagger: 2.5, radius: 3.95, density: 0.92, warp: 0.35, warpScale: 2.1,
      gain: 2.65, exposure: 130, contrast: 1.02, hueDrift: 1.5, pulse: 0.22, pulseRate: 1.2,
      opacity: 0.98, audioReactivity: 0.2,
    },
  },
  success: {
    label: "Pasted",
    tintA: "#A7F3D0",
    tintB: "#22C55E",
    tintC: "#065F46",
    params: {
      speed: 0.45, stagger: 2.3, radius: 4.0, density: 0.9, warp: 0.22, warpScale: 1.8,
      gain: 2.6, exposure: 130, contrast: 1.0, hueDrift: 0.6, pulse: 0.2, pulseRate: 0.6,
      opacity: 1, audioReactivity: 0.1,
    },
  },
};

export const AURA_STATES = Object.keys(AURA_PROFILES) as AuraDemoState[];
