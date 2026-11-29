import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Bug condition exploration (task 3): `.btn-purple`, `.btn-black`, `.btn-white` must have exactly ONE rule set,
 * hover and active must never declare `background`, and the reduced-motion block must cover the ghost variants.
 * Expected to FAIL on unfixed code (three stacked rule sets, hover rules that set background).
 *
 * **Validates: Requirements 1.3.1, 1.3.2, 1.3.4, 1.3.5 (expected behaviour 2.3.1, 2.3.4, 2.3.5)**
 */
const raw = readFileSync(resolve(__dirname, "../../index.css"), "utf8");

interface Rule { selector: string; body: string; line: number; media: string | null }

/** Flattens `index.css` into rules (one level of @media is enough here). Comments are blanked out but keep their newlines so line numbers stay right. */
function parse(src: string): Rule[] {
  const text = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const rules: Rule[] = [];
  const lineAt = (i: number) => text.slice(0, i).split("\n").length;
  const walk = (from: number, to: number, media: string | null) => {
    let i = from;
    while (i < to) {
      const open = text.indexOf("{", i);
      if (open < 0 || open >= to) return;
      const prelude = text.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < to && depth) { if (text[j] === "{") depth++; else if (text[j] === "}") depth--; j++; }
      const body = text.slice(open + 1, j - 1);
      if (/^@(media|supports|layer)/.test(prelude)) walk(open + 1, j - 1, /^@media/.test(prelude) ? prelude : media);
      else if (!prelude.startsWith("@")) rules.push({ selector: prelude.replace(/\s+/g, " "), body, line: lineAt(open - prelude.length + prelude.search(/\S|$/)), media });
      i = j;
    }
  };
  walk(0, text.length, null);
  return rules;
}

const rules = parse(raw);
const declaresBackground = (r: Rule) => /(^|[;\s])background(-image|-color)?\s*:/.test(r.body);
const selectors = (r: Rule) => r.selector.split(",").map((s) => s.trim());
const normal = (r: Rule) => !r.media || !/prefers-reduced-motion/.test(r.media);
/** selector targets the class itself (not a descendant, not a pseudo-state) */
const baseOf = (cls: string) => (r: Rule) => normal(r) && selectors(r).some((s) => new RegExp(`^(\\.btn)?\\.${cls}$`).test(s));
const stateOf = (cls: string) => (r: Rule) => normal(r) && selectors(r).some((s) => new RegExp(`^(\\.btn)?\\.${cls}:(hover|active|focus-visible)$`).test(s));
const where = (rs: Rule[]) => rs.map((r) => `line ${r.line} "${r.selector.slice(0, 40)}"`).join("; ");

describe("one rule set per hero button variant", () => {
  for (const cls of ["btn-purple", "btn-black", "btn-white"]) {
    it(`.${cls} declares its background in exactly one rule`, () => {
      const hits = rules.filter(baseOf(cls)).filter(declaresBackground);
      expect(hits.length, `rule sets for .${cls}: ${where(hits)}`).toBe(1);
    });

    it(`no :hover or :active rule of .${cls} declares a background`, () => {
      const hits = rules.filter(stateOf(cls)).filter(declaresBackground);
      expect(hits.length, `state rules that set background for .${cls}: ${where(hits)}`).toBe(0);
    });
  }

  it("the reduced-motion block covers the ghost variants (or every .btn)", () => {
    const rm = rules.filter((r) => r.media && /prefers-reduced-motion/.test(r.media));
    const covers = (v: string) => rm.some((r) => selectors(r).some((s) => s.includes(v) || /^\.btn(:hover|:active)?$/.test(s)));
    const missing = ["btn-ghost-dark", "btn-ghost-light"].filter((v) => !covers(v));
    expect(missing, `reduced-motion rules mentioning buttons: ${where(rm.filter((r) => /\.btn/.test(r.selector)))}`).toEqual([]);
  });
});
