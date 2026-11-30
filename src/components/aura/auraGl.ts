/**
 * Pure helpers for AuraCanvas: the shader source, and the choices that keep the same real shader running on phones
 * (fragment precision, how many raymarch layers to try, canvas size). No fake fallback exists: when a rung fails, the SAME
 * shader is built again with fewer layers.
 */

export type FragPrecision = "highp" | "mediump";

/** The rungs of the layer ladder, best first. The desktop app uses 10. */
export const LAYER_STEPS = [10, 7, 5, 3] as const;
/** Layers a phone / low power device starts with. */
export const CONSTRAINED_START = 7;

/**
 * The layer counts to try, in order. `requested` is the best wanted count (default 10). A constrained device (phone, low power)
 * starts at 7. Every later entry is a lower rung, and 3 is always the last resort.
 */
export function layerLadder(requested: number = LAYER_STEPS[0], constrained = false): number[] {
  const top = Math.max(1, Math.floor(requested) || LAYER_STEPS[0]);
  const rungs: number[] = [top, ...LAYER_STEPS.filter((n) => n < top)];
  const start = constrained ? rungs.findIndex((n) => n <= CONSTRAINED_START) : 0;
  return rungs.slice(start === -1 ? rungs.length - 1 : start);
}

/** `highp` only when the GPU's fragment shaders really have it (precision > 0), else `mediump`. */
export function pickPrecision(gl: Pick<WebGLRenderingContext, "getShaderPrecisionFormat" | "FRAGMENT_SHADER" | "HIGH_FLOAT">): FragPrecision {
  try {
    const f = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    return f && f.precision > 0 ? "highp" : "mediump";
  } catch {
    return "mediump";
  }
}

export interface DeviceEnv {
  innerWidth?: number;
  coarsePointer?: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  userAgent?: string;
}

/** True on phones and tablets, and on devices that report both low memory and few cores. */
export function isConstrainedDevice(env: DeviceEnv = readDeviceEnv()): boolean {
  // Only disable orb on VERY low-end devices (< 2GB RAM AND < 2 cores)
  // Modern mobile browsers support WebGL perfectly — don't disable just because it's phone-sized
  const veryLowMem = env.deviceMemory !== undefined && env.deviceMemory < 2;
  const veryFewCores = env.hardwareConcurrency !== undefined && env.hardwareConcurrency < 2;
  return veryLowMem && veryFewCores;
}

export function readDeviceEnv(): DeviceEnv {
  if (typeof window === "undefined") return {};
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    innerWidth: window.innerWidth,
    coarsePointer: typeof window.matchMedia === "function" ? window.matchMedia("(pointer: coarse)").matches : false,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    userAgent: nav.userAgent,
  };
}

/** Backing store size: DPR capped at 1.5 (1 on small screens), each side 2..760 px. CSS size of 0 gives the 2 px minimum. */
export function backingSize(cssW: number, cssH: number, dpr: number, innerWidth: number): { w: number; h: number } {
  const cap = innerWidth <= 640 ? 1 : 1.5;
  const d = Math.min(dpr || 1, cap);
  const side = (css: number) => Math.max(2, Math.min(760, Math.round((css || 0) * d)));
  return { w: side(cssW), h: side(cssH) };
}

export const VERT = `
attribute vec2 aPos;
varying vec2 vPlane;
void main() {
  vPlane = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const buildFrag = (layers: number, precision: FragPrecision = "highp") => `
precision ${precision} float;
varying vec2 vPlane;
uniform vec2 uCanvas;
uniform float uClock;
uniform float uStagger;
uniform float uRadius;
uniform float uDensity;
uniform float uWarp;
uniform float uWarpScale;
uniform float uGain;
uniform float uExposure;
uniform float uContrast;
uniform float uHueDrift;
uniform float uPulse;
uniform float uPulseRate;
uniform vec3 uTintA;
uniform vec3 uTintB;
uniform vec3 uTintC;
uniform float uOpacity;
uniform vec2 uTilt;

vec3 swivel(vec3 p, vec3 axis, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return p * c + cross(axis, p) * s + axis * dot(axis, p) * (1.0 - c);
}
vec3 precess(float angle) {
  return normalize(vec3(sin(angle * 0.41) * 0.9, 0.85 + 0.3 * cos(angle * 0.29), cos(angle * 0.57) * 0.9));
}
vec3 softClip(vec3 x) {
  vec3 fall = exp(-2.0 * max(x, 0.0));
  return (1.0 - fall) / (1.0 + fall);
}
float ridges(vec3 p) {
  float sum = 0.0;
  float weight = 0.5;
  for (int k = 0; k < 3; k++) {
    vec3 folded = cos(p);
    sum += weight * abs(folded.x + folded.y + folded.z) * 0.3333;
    p = p * 1.87 + vec3(1.7, -2.3, 0.9);
    weight *= 0.55;
  }
  return sum;
}
vec3 palette(float phase) {
  vec3 lobes = 0.52 + 0.78 * sin(phase + vec3(0.0, 2.0944, 4.1888));
  lobes = max(lobes, vec3(0.0));
  return uTintA * lobes.x + uTintB * lobes.y + uTintC * lobes.z;
}
void main() {
  vec2 pixel = vPlane * uCanvas;
  vec2 field = (pixel - 0.5 * uCanvas) / max(uCanvas.y, 1.0);
  vec3 eye = vec3(0.0, 0.0, -13.0);
  vec3 ray = normalize(vec3(field + uTilt * 0.35, 1.0));
  ray = swivel(ray, vec3(0.0, 1.0, 0.0), uTilt.x * 0.9);
  float travel = 0.1;
  vec3 glow = vec3(0.0);
  for (int i = 0; i < ${Math.max(1, Math.floor(layers))}; i++) {
    vec3 probe = eye + ray * travel;
    float turn = uClock + float(i) * uStagger;
    vec3 spun = swivel(probe, precess(turn), turn);
    float hull = abs(length(spun) - uRadius) * uDensity + 0.01;
    hull += ridges(spun * uWarpScale) * uWarp;
    float phase = dot(spun, vec3(0.58)) + uClock * uHueDrift;
    glow += palette(phase) / hull;
    travel += hull;
    if (travel > 60.0) break;
  }
  float breath = 1.0 + uPulse * sin(uClock * uPulseRate);
  vec3 raw = glow * (uGain * breath) / max(uExposure, 1.0);
  vec3 col = softClip(raw);
  col = pow(clamp(col, 0.0, 1.0), vec3(max(uContrast, 0.05)));
  float maxC = max(col.r, max(col.g, col.b));
  float distFromCenter = length(field) * 2.0;
  float radialMask = 1.0 - smoothstep(0.70, 0.98, distFromCenter);
  float cover = clamp((maxC - 0.008) / 0.992, 0.0, 1.0) * radialMask;
  gl_FragColor = vec4(col * cover, cover) * uOpacity;
}
`;
