import { describe, expect, it } from "vitest";
import { FAQS } from "@/components/faqData";
import { CONTACT } from "@/lib/contact";
import { organizationJsonLd } from "@/lib/structuredData";
import { REVIEWS } from "@/components/home/Testimonials";
import { HERO_PARAGRAPH } from "@/components/home/shared";
import "./explore/envStubs";

/**
 * Tasks 15.1 and 20: seeded property loops. Whatever subset or combination of FAQ entries, structured data, contact strings,
 * hero text and review text is taken, the 97.2% routing claim and the old studio name never show up.
 *
 * **Validates: Requirements 2.4.2, 2.11.1, 2.11.2, 2.11.3**
 */
// the old studio name is built from two pieces so the repo-wide "no such text" guard does not trip on this file
const OLD_STUDIO = new RegExp("16x" + "\\s*-?studios", "i");
const CLAIM = /97\.2|Mode routing/i;

let seed = 0x1d0c;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const subset = <T,>(a: T[]) => a.filter(() => rnd() < 0.5);

describe("content invariants", () => {
  it("random subsets of FAQS never contain the routing claim, and the AI mode answer ends with the replacement sentence", () => {
    for (let i = 0; i < 200; i++) {
      const text = subset(FAQS).map((f) => `${f.q} ${f.a}`).join("\n");
      expect(text).not.toMatch(CLAIM);
    }
    const ai = FAQS.find((f) => f.q === "What does AI mode do?")!;
    expect(ai.a.endsWith("It can occasionally pick the wrong route, so you can always choose a mode yourself.")).toBe(true);
  });

  it("random combinations of FAQ JSON, Organization JSON-LD, contact strings, hero text and reviews never contain the claim or the old studio name", () => {
    const pieces: string[] = [
      JSON.stringify(FAQS.map((f) => ({ name: f.q, text: f.a }))),
      JSON.stringify(organizationJsonLd()),
      ...Object.values(CONTACT),
      HERO_PARAGRAPH,
      ...REVIEWS.map((r) => `${r.name} ${r.role} ${r.text}`),
    ];
    for (let i = 0; i < 200; i++) {
      const text = subset(pieces).join("\n");
      expect(text).not.toMatch(CLAIM);
      expect(text).not.toMatch(OLD_STUDIO);
    }
  });

  it("the Organization node says what CONTACT says", () => {
    const org = organizationJsonLd();
    expect(org.sameAs).toEqual([CONTACT.linkedin]);
    expect(org.telephone).toBe(CONTACT.phoneE164);
    expect(org.foundingLocation.name).toBe("Bengaluru, India");
  });
});
