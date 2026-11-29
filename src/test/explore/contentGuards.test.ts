import { createElement } from "react";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { FAQS } from "@/components/faqData";
import { CONTACT } from "@/lib/contact";
import "./envStubs";

/**
 * Bug condition exploration (task 4): hero text, 97.2% claim, JSON-LD, brand, mode label.
 * Expected to FAIL on unfixed code except the `16xstudios` walk (expected to PASS already).
 *
 * **Validates: Requirements 1.4.1, 1.4.2, 1.4.3, 1.9.5, 1.11.1, 1.11.2**
 */
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ session: null, profile: null, isPro: false }) }));

const SRC = resolve(__dirname, "../..");
const SITE = resolve(SRC, "..");
const read = (rel: string) => readFileSync(join(SRC, rel), "utf8");
const load = (rel: string) => import(/* @vite-ignore */ join(SRC, rel).replace(/\\/g, "/"));

const HERO_TEXT =
  "JUSKOE is the AI voice layer for your desktop - bringing intelligent writing, dictation, contextual AI assistance, meeting intelligence, and persistent memory into one seamless experience.";

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === "node_modules" || name === "dist") continue;
    statSync(p).isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}

describe("hero paragraph (2.4.1)", () => {
  it("HERO_PARAGRAPH is exported from home/shared and equals the required text character for character", async () => {
    const shared = (await load("components/home/shared.tsx")) as Record<string, unknown>;
    expect(shared.HERO_PARAGRAPH, "HERO_PARAGRAPH export").toBe(HERO_TEXT);
  });

  it("HomeHero renders the required paragraph as one <p>", async () => {
    const { default: HomeHero } = await import("@/components/home/HomeHero");
    const { container } = render(createElement(MemoryRouter, null, createElement(HomeHero)));
    const paragraphs = [...container.querySelectorAll("section#top > div > p")].map((p) => p.textContent?.trim());
    expect(paragraphs, `hero <p> texts found: ${JSON.stringify(paragraphs.map((t) => t?.slice(0, 70)))}`).toContain(HERO_TEXT);
  });
});

describe("no 97.2% routing claim (2.4.2)", () => {
  it("no FAQS entry contains 97.2 or 'Mode routing'", () => {
    const bad = FAQS.filter((f) => /97\.2|Mode routing/i.test(`${f.q} ${f.a}`)).map((f) => f.q);
    expect(bad, `FAQ entries with the claim: ${JSON.stringify(bad)}`).toEqual([]);
  });

  it("no source, public or index.html text contains the 97.2% claim", () => {
    const files = [...walk(SRC), ...walk(join(SITE, "public")), join(SITE, "index.html")].filter((f) => /\.(tsx?|css|html|json|txt|xml|md)$/.test(f) && !/[\\/]test[\\/]/.test(f));
    const hits = files.filter((f) => /97\.2\s*%|Mode routing scored/.test(readFileSync(f, "utf8"))).map((f) => f.replace(SITE, ""));
    expect(hits).toEqual([]);
  });
});

describe("Organization JSON-LD from one definition (2.11.2, 2.11.3)", () => {
  it("CONTACT has phoneE164 and the right LinkedIn and location", () => {
    expect((CONTACT as Record<string, unknown>).phoneE164).toBe("+918884543690");
    expect(CONTACT.linkedin).toBe("https://www.linkedin.com/company/146660763/");
    expect(CONTACT.location).toBe("Bengaluru, India");
  });

  it("organizationJsonLd() exists with sameAs, telephone and foundingLocation from CONTACT", async () => {
    const mod = (await load("lib/structuredData.ts")) as { organizationJsonLd: () => Record<string, any> };
    const org = mod.organizationJsonLd();
    expect(org.sameAs).toEqual([CONTACT.linkedin]);
    expect(org.telephone).toBe((CONTACT as Record<string, unknown>).phoneE164);
    expect(org.foundingLocation.name).toBe("Bengaluru, India");
  });

  for (const file of ["pages/Index.tsx", "pages/About.tsx"]) {
    it(`${file} has no inline Organization literal and no stale sameAs or location`, () => {
      const src = read(file);
      const stale = [/company\/Juskoe["']/.test(src) && 'sameAs ".../company/Juskoe"', /foundingLocation:\s*\{[^}]*name:\s*"India"/.test(src) && 'foundingLocation name "India"', /"@type":\s*"Organization"/.test(src) && "inline Organization node"].filter(Boolean);
      expect(stale, `stale in ${file}`).toEqual([]);
      expect(src).toMatch(/organizationJsonLd\(\)/);
    });
  }
});

describe("brand (2.11.1)", () => {
  it("no file name or text under website/src, website/public or website/index.html contains 16xstudios", () => {
    const all = [...walk(SRC), ...walk(join(SITE, "public")), join(SITE, "index.html")].filter((f) => !f.endsWith("contentGuards.test.ts")); // this file names the string it hunts for
    const textExt = new Set([".ts", ".tsx", ".css", ".html", ".json", ".txt", ".xml", ".svg", ".md", ".webmanifest", ".js", ".cjs"]);
    const hits = all.filter((f) => /16x\s*-?studios/i.test(f) || (textExt.has(extname(f)) && /16x\s*-?studios/i.test(readFileSync(f, "utf8"))));
    expect(hits.map((f) => f.replace(SITE, ""))).toEqual([]);
  });
});

describe("mode label (2.9.5)", () => {
  it("the Key Features intro sentence does not start with the label 'Dictate'", () => {
    const src = read("components/home/KeyFeatures.tsx");
    expect(src, "stale intro sentence").not.toMatch(/Dictate, ask, take notes or record a meeting/);
    expect(existsSync(join(SRC, "components/home/KeyFeatures.tsx"))).toBe(true);
  });

  it("no UI string uses 'Dictate' as a mode label (quoted or as element text)", () => {
    const files = walk(SRC).filter((f) => /\.tsx?$/.test(f) && !/[\\/]test[\\/]/.test(f) && !/\.test\./.test(f));
    const hits = files.filter((f) => /(["'`>])Dictate(["'`<])/.test(readFileSync(f, "utf8"))).map((f) => f.replace(SRC, ""));
    expect(hits).toEqual([]);
  });
});
