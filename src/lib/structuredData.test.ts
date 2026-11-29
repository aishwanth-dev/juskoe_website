import { describe, expect, it } from "vitest";
import { CONTACT } from "./contact";
import { organizationJsonLd } from "./structuredData";

describe("organizationJsonLd", () => {
  const org = organizationJsonLd();

  it("uses the LinkedIn address from CONTACT in sameAs", () => {
    expect(org.sameAs).toEqual([CONTACT.linkedin]);
    expect(CONTACT.linkedin).toBe("https://www.linkedin.com/company/146660763/");
  });

  it("carries the phone number in E.164 form", () => {
    expect(org.telephone).toBe(CONTACT.phoneE164);
    expect(CONTACT.phoneE164).toBe("+918884543690");
    expect(CONTACT.phone.replace(/\D/g, "")).toBe("918884543690");
  });

  it("founds the company in Bengaluru, India", () => {
    expect(org.foundingLocation).toEqual({ "@type": "Place", name: "Bengaluru, India" });
    expect(org).not.toHaveProperty("address");
  });

  it("is a plain Organization node that keeps the founders, slogan and logo", () => {
    expect(org["@type"]).toBe("Organization");
    expect(org.founder).toHaveLength(3);
    expect(org.slogan).toBe("Just voice. Nothing else.");
    expect(org.logo).toBe("https://juskoe.com/juskoe-logo.png");
    // (the old studio name is built from two pieces, so the repo-wide "no such text" guard does not trip on this file)
    expect(JSON.stringify(org)).not.toMatch(new RegExp("16x" + "studios", "i"));
  });
});
