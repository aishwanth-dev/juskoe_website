import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Preservation (task 11): no new dependencies (website and app).
 * The lists below are the dependency NAMES recorded from the two package.json files on the UNFIXED code
 * (website: 55 dependencies, 20 devDependencies; app: 17 dependencies, 16 devDependencies).
 * Versions are not compared, so a patch bump is allowed. Adding or removing a package makes this test fail.
 *
 * **Validates: Requirements 3.12, 3.7, 3.11**
 */
const RECORDED = {
  website: {
    dependencies: [
    "@fontsource-variable/lexend",
    "@hookform/resolvers",
    "@radix-ui/react-accordion",
    "@radix-ui/react-alert-dialog",
    "@radix-ui/react-aspect-ratio",
    "@radix-ui/react-avatar",
    "@radix-ui/react-checkbox",
    "@radix-ui/react-collapsible",
    "@radix-ui/react-context-menu",
    "@radix-ui/react-dialog",
    "@radix-ui/react-dropdown-menu",
    "@radix-ui/react-hover-card",
    "@radix-ui/react-label",
    "@radix-ui/react-menubar",
    "@radix-ui/react-navigation-menu",
    "@radix-ui/react-popover",
    "@radix-ui/react-progress",
    "@radix-ui/react-radio-group",
    "@radix-ui/react-scroll-area",
    "@radix-ui/react-select",
    "@radix-ui/react-separator",
    "@radix-ui/react-slider",
    "@radix-ui/react-slot",
    "@radix-ui/react-switch",
    "@radix-ui/react-tabs",
    "@radix-ui/react-toast",
    "@radix-ui/react-toggle",
    "@radix-ui/react-toggle-group",
    "@radix-ui/react-tooltip",
    "@supabase/supabase-js",
    "@tanstack/react-query",
    "class-variance-authority",
    "clsx",
    "cmdk",
    "date-fns",
    "embla-carousel-react",
    "framer-motion",
    "gsap",
    "input-otp",
    "lenis",
    "lucide-react",
    "next-themes",
    "react",
    "react-day-picker",
    "react-dom",
    "react-helmet-async",
    "react-hook-form",
    "react-resizable-panels",
    "react-router-dom",
    "recharts",
    "sonner",
    "tailwind-merge",
    "tailwindcss-animate",
    "vaul",
    "zod",
  ],
    devDependencies: [
    "@eslint/js",
    "@tailwindcss/typography",
    "@testing-library/jest-dom",
    "@testing-library/react",
    "@types/node",
    "@types/react",
    "@types/react-dom",
    "@vitejs/plugin-react-swc",
    "autoprefixer",
    "eslint",
    "eslint-plugin-react-hooks",
    "eslint-plugin-react-refresh",
    "globals",
    "jsdom",
    "postcss",
    "tailwindcss",
    "typescript",
    "typescript-eslint",
    "vite",
    "vitest",
  ],
  },
  app: {
    dependencies: [
    "@fontsource-variable/inter",
    "@fontsource-variable/lexend",
    "@supabase/supabase-js",
    "@types/three",
    "@types/ws",
    "active-win",
    "better-sqlite3",
    "electron-updater",
    "fflate",
    "ffmpeg-static",
    "lucide-react",
    "razorpay",
    "react",
    "react-dom",
    "react-router-dom",
    "three",
    "ws",
  ],
    devDependencies: [
    "@electron/rebuild",
    "@types/better-sqlite3",
    "@types/node",
    "@types/react",
    "@types/react-dom",
    "@vitejs/plugin-react",
    "concurrently",
    "electron",
    "electron-builder",
    "fast-check",
    "node-addon-api",
    "node-gyp",
    "pg",
    "typescript",
    "vite",
    "vitest",
  ],
  },
} as const;

const read = (rel: string) => JSON.parse(readFileSync(resolve(__dirname, rel), "utf8")) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
const names = (o?: Record<string, string>) => Object.keys(o ?? {}).sort();

describe("dependency lists are unchanged", () => {
  const web = read("../../package.json");
  const app = read("../../../package.json");

  it("website dependencies", () => expect(names(web.dependencies)).toEqual([...RECORDED.website.dependencies]));
  it("website devDependencies", () => expect(names(web.devDependencies)).toEqual([...RECORDED.website.devDependencies]));
  it("app dependencies", () => expect(names(app.dependencies)).toEqual([...RECORDED.app.dependencies]));
  it("app devDependencies", () => expect(names(app.devDependencies)).toEqual([...RECORDED.app.devDependencies]));
});
