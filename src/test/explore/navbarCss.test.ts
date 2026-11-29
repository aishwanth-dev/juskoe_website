import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Bug condition exploration (task 2): the scrolled navbar parts must share ONE duration token.
 * Expected to FAIL on unfixed code (hypothesis 2: mixed durations 650/500/400/300ms).
 *
 * **Validates: Requirements 2.2.1, 2.2.2**
 */
const css = readFileSync(resolve(__dirname, "../../index.css"), "utf8");
const navbar = readFileSync(resolve(__dirname, "../../components/Navbar.tsx"), "utf8");

/** Returns the declaration block text of every rule whose selector list mentions `selector` (simple scan, no nesting needed here). */
function rulesFor(selector: string): string[] {
  const out: string[] = [];
  const re = new RegExp(`([^{}]*${selector.replace(/[.[\]"=]/g, "\\$&")}[^{}]*)\\{([^{}]*)\\}`, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(css))) out.push(`${m[1].trim()} { ${m[2].trim()} }`);
  return out;
}

describe("navbar uses one shared duration token", () => {
  it("defines --nav-dur", () => {
    expect(css).toMatch(/--nav-dur\s*:/);
  });

  it("nav-shell width, nav-bg opacity and nav-fold all transition with var(--nav-dur)", () => {
    const shell = rulesFor(".nav-shell").find((r) => /transition/.test(r)) ?? "";
    const bg = rulesFor(".nav-bg").find((r) => /transition/.test(r)) ?? "";
    const fold = rulesFor(".nav-fold").find((r) => /transition/.test(r)) ?? "";
    for (const [name, rule] of [["nav-shell", shell], ["nav-bg", bg], ["nav-fold", fold]] as const) {
      expect(rule, `${name} rule has a transition`).toMatch(/transition/);
      expect(rule, `${name} uses var(--nav-dur)`).toMatch(/var\(--nav-dur\)/);
    }
  });

  it("every literal transition duration in the nav rules is the same value", () => {
    const rules = [".nav-shell", ".nav-bg", ".nav-fold"].flatMap((s) => rulesFor(s)).filter((r) => /transition/.test(r));
    const durations = new Set<string>();
    for (const r of rules) for (const d of r.match(/\b\d+ms\b/g) ?? []) durations.add(d);
    // counterexample on unfixed code: {650ms, 500ms, 400ms}
    expect([...durations], `durations found: ${[...durations].join(", ")}`).toHaveLength(Math.min(1, durations.size));
  });

  it("Navbar.tsx group, flat, link and padding classes use the shared token instead of duration-500 / duration-300", () => {
    const literal = navbar.match(/duration-(300|500)\b/g) ?? [];
    expect(literal, `Navbar.tsx still has literal utilities: ${[...new Set(literal)].join(", ")}`).toHaveLength(0);
    expect(navbar).toMatch(/var\(--nav-dur\)/);
  });
});
