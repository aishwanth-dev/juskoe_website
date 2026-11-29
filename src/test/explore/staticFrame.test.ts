import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Bug condition exploration (task 6): the two static hand-off pages must use the redesign tokens
 * (Switzer font-face, #f2eeff background, 32px card radius). Expected to FAIL on unfixed code (Inter, grey grid, 12px card).
 *
 * **Validates: Requirements 1.1.3, 1.1.10 (expected behaviour 2.1.3, 2.1.10)**
 */
const PUBLIC = resolve(__dirname, "../../../public");
const FILES = ["auth/callback/index.html", "checkout/index.html"];

/** Text of every <style> block, lower-cased, with whitespace squeezed so `border-radius: 32px` and `border-radius:32px` both match. */
const styles = (file: string) =>
  [...readFileSync(resolve(PUBLIC, file), "utf8").matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n").toLowerCase().replace(/\s+/g, " ");

describe("static hand-off pages use the redesign tokens", () => {
  for (const f of FILES) {
    it(`${f} declares a Switzer @font-face`, () => {
      expect(styles(f)).toMatch(/@font-face\s*\{[^}]*font-family:\s*['"]?switzer/);
    });
    it(`${f} uses the #f2eeff background`, () => {
      expect(styles(f)).toContain("#f2eeff");
    });
    it(`${f} has a 32px card radius`, () => {
      expect(styles(f)).toMatch(/border-radius:\s*32px/);
    });
  }
});
