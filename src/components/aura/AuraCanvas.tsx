import { useEffect, useRef } from "react";
import { AURA_PROFILES, type AuraDemoState, type AuraParams } from "./auraProfiles";

/**
 * Raw WebGL port of the desktop app's aura blob (no three.js).
 * The fragment shader is the same raymarched-shell shader the app renders.
 *
 * Performance rules:
 *  - one render loop, paused when off screen or when the tab is hidden
 *  - backing store is capped (device pixel ratio <= 1.5, width <= 760)
 *  - state changes interpolate uniforms in JS, no React renders per frame
 *  - audio level comes from a ref, so the host never re-renders for it
 */

const VERT = `
attribute vec2 aPos;
varying vec2 vPlane;
void main() {
  vPlane = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const buildFrag = (layers: number) => `
precision highp float;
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
  for (int i = 0; i < ${layers}; i++) {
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

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

interface Dyn {
  params: AuraParams;
  a: [number, number, number];
  b: [number, number, number];
  c: [number, number, number];
}

const profileToDyn = (state: AuraDemoState): Dyn => {
  const p = AURA_PROFILES[state];
  return { params: { ...p.params }, a: hexToRgb(p.tintA), b: hexToRgb(p.tintB), c: hexToRgb(p.tintC) };
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface AuraCanvasProps {
  state: AuraDemoState;
  /** 0..1 microphone level. Read every frame, never causes a React render. */
  levelRef?: React.MutableRefObject<number>;
  /** Called once the first frame has been drawn. */
  onReady?: () => void;
  /** Called when WebGL cannot start or the context is lost. */
  onFallback?: () => void;
  layers?: number;
}

const AuraCanvas = ({ state, levelRef, onReady, onFallback, layers = 10 }: AuraCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<AuraDemoState>(state);
  const cbRef = useRef({ onReady, onFallback });

  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  useEffect(() => {
    cbRef.current = { onReady, onFallback };
  }, [onReady, onFallback]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = (canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    }) || null) as WebGLRenderingContext | null;
    if (!gl) {
      cbRef.current.onFallback?.();
      return;
    }

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, buildFrag(layers));
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      cbRef.current.onFallback?.();
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      cbRef.current.onFallback?.();
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      canvas: U("uCanvas"), clock: U("uClock"), stagger: U("uStagger"), radius: U("uRadius"),
      density: U("uDensity"), warp: U("uWarp"), warpScale: U("uWarpScale"), gain: U("uGain"),
      exposure: U("uExposure"), contrast: U("uContrast"), hueDrift: U("uHueDrift"), pulse: U("uPulse"),
      pulseRate: U("uPulseRate"), tintA: U("uTintA"), tintB: U("uTintB"), tintC: U("uTintC"),
      opacity: U("uOpacity"), tilt: U("uTilt"),
    };

    const dyn = profileToDyn(stateRef.current);
    let clock = 0;
    let lastState = stateRef.current;
    let smoothLevel = 0;
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    let raf = 0;
    let last = 0;
    let visible = true;
    let tabVisible = !document.hidden;
    let drewOnce = false;
    let disposed = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(2, Math.min(760, Math.round(canvas.clientWidth * dpr)));
      const h = Math.max(2, Math.min(760, Math.round(canvas.clientHeight * dpr)));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();


    const frame = (now: number) => {
      raf = 0;
      if (disposed || !visible || !tabVisible) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;

      const target = AURA_PROFILES[stateRef.current];
      if (lastState !== stateRef.current) lastState = stateRef.current;
      // Exponential smoothing: about 0.6 s to settle after a state change.
      const k = 1 - Math.exp(-dt * 5.5);
      const tp = target.params;
      const cp = dyn.params;
      (Object.keys(tp) as (keyof AuraParams)[]).forEach((key) => {
        cp[key] = lerp(cp[key], tp[key], k);
      });
      const ta = hexToRgb(target.tintA), tb = hexToRgb(target.tintB), tc = hexToRgb(target.tintC);
      for (let i = 0; i < 3; i++) {
        dyn.a[i] = lerp(dyn.a[i], ta[i], k);
        dyn.b[i] = lerp(dyn.b[i], tb[i], k);
        dyn.c[i] = lerp(dyn.c[i], tc[i], k);
      }

      const rawLevel = levelRef ? levelRef.current : 0;
      smoothLevel = lerp(smoothLevel, rawLevel, 1 - Math.exp(-dt * 12));
      const react = cp.audioReactivity * smoothLevel;

      clock += dt * cp.speed;
      tilt.x = lerp(tilt.x, tilt.tx, 1 - Math.exp(-dt * 3));
      tilt.y = lerp(tilt.y, tilt.ty, 1 - Math.exp(-dt * 3));

      gl.uniform2f(u.canvas, canvas.width, canvas.height);
      gl.uniform1f(u.clock, clock);
      gl.uniform1f(u.stagger, cp.stagger);
      gl.uniform1f(u.radius, cp.radius * (1 + react * 0.07));
      gl.uniform1f(u.density, cp.density);
      gl.uniform1f(u.warp, cp.warp + react * 0.14);
      gl.uniform1f(u.warpScale, cp.warpScale);
      gl.uniform1f(u.gain, cp.gain + react * 0.6);
      gl.uniform1f(u.exposure, cp.exposure);
      gl.uniform1f(u.contrast, cp.contrast);
      gl.uniform1f(u.hueDrift, cp.hueDrift);
      gl.uniform1f(u.pulse, cp.pulse);
      gl.uniform1f(u.pulseRate, cp.pulseRate);
      gl.uniform3f(u.tintA, dyn.a[0], dyn.a[1], dyn.a[2]);
      gl.uniform3f(u.tintB, dyn.b[0], dyn.b[1], dyn.b[2]);
      gl.uniform3f(u.tintC, dyn.c[0], dyn.c[1], dyn.c[2]);
      gl.uniform1f(u.opacity, cp.opacity);
      gl.uniform2f(u.tilt, tilt.x * 0.6, -tilt.y * 0.4);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!drewOnce) {
        drewOnce = true;
        cbRef.current.onReady?.();
      }
      raf = requestAnimationFrame(frame);
    };

    const kick = () => {
      if (!raf && visible && tabVisible && !disposed) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) kick();
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const onVis = () => {
      tabVisible = !document.hidden;
      if (tabVisible) kick();
    };
    document.addEventListener("visibilitychange", onVis);

    const onLost = (e: Event) => {
      e.preventDefault();
      cbRef.current.onFallback?.();
    };
    canvas.addEventListener("webglcontextlost", onLost);

    kick();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
        document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [layers, levelRef]);

  return <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />;
};

export default AuraCanvas;

