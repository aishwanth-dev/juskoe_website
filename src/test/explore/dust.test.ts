import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Bug condition exploration (task 6): the pixel dust tile must have only 1x1 rects and low layer opacity.
 * Expected to FAIL on unfixed code (about a dozen 2x2 rects; opacity 0.2 and 0.3).
 * The z-index / isolation side of the dust bug is measured in a real browser by `layout-check.cjs --checks=dust`.
 *
 * **Validates: Requirements 1.12.1, 1.12.2 (expected behaviour 2.12.2)**
 */
const css = readFileSync(resolve(__dirname, "../../index.css"), "utf8");

function dustTile(): { rects: { w: number; h: number }[]; svg: string } {
  const m = css.match(/url\("data:image\/svg\+xml,([^"]+)"\)/);
  expect(m, "dust SVG data URI in index.css").not.toBeNull();
  const svg = decodeURIComponent(m![1]);
  const rects = [...svg.matchAll(/<rect\b[^>]*>/g)].map((r) => ({
    w: Number(/width='([\d.]+)'/.exec(r[0])?.[1]),
    h: Number(/height='([\d.]+)'/.exec(r[0])?.[1]),
  }));
  return { rects, svg };
}

const opacityOf = (selectorStart: string) => {
  const re = new RegExp(`(^|\\n)${selectorStart.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`);
  const body = re.exec(css)?.[2] ?? "";
  return Number(/(?:^|[;\s])opacity:\s*([\d.]+)/.exec(body)?.[1]);
};

describe("pixel dust tile", () => {
  it("has no rect larger than 1x1", () => {
    const { rects } = dustTile();
    expect(rects.length).toBeGreaterThan(10);
    const big = rects.filter((r) => r.w > 1 || r.h > 1);
    expect(big.length, `${big.length} of ${rects.length} rects are larger than 1x1 (sizes: ${[...new Set(big.map((r) => `${r.w}x${r.h}`))].join(", ")})`).toBe(0);
  });

  it("section::before has opacity 0.14", () => {
    expect(opacityOf("section::before, footer::before, .dust::before")).toBe(0.14);
  });

  it(".dust::before has opacity 0.2", () => {
    expect(opacityOf(".dust::before")).toBe(0.2);
  });
});
