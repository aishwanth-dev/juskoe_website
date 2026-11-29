import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Bug condition exploration (task 6): docs/RELEASE_READINESS.md must exist and record a pass/fail line for each Electron app check.
 * Expected to FAIL on unfixed code (file missing).
 *
 * **Validates: Requirements 1.13.1, 1.13.2 (expected behaviour 2.13.1, 2.13.2)**
 */
const DOC = resolve(__dirname, "../../../../docs/RELEASE_READINESS.md");

describe("docs/RELEASE_READINESS.md", () => {
  it("exists", () => {
    expect(existsSync(DOC), DOC).toBe(true);
  });

  for (const [label, re] of [
    ["typecheck", /typecheck/i],
    ["unit tests", /unit tests?/i],
    ["ui-smoke", /ui-smoke/i],
    ["build", /\bbuild\b/i],
    ["installer", /installer/i],
  ] as const) {
    it(`lists ${label} with a pass or fail result`, () => {
      const lines = existsSync(DOC) ? readFileSync(DOC, "utf8").split(/\r?\n/) : [];
      const hit = lines.find((l) => re.test(l) && /\b(pass(ed)?|fail(ed)?)\b/i.test(l));
      expect(hit, `no line mentions ${label} together with pass/fail`).toBeDefined();
    });
  }

  it("has a list of blockers", () => {
    const text = existsSync(DOC) ? readFileSync(DOC, "utf8") : "";
    expect(text).toMatch(/blocker/i);
  });
});
