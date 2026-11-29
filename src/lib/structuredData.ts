import { CONTACT } from "./contact";

/**
 * The Organization node of the schema.org graph, in one place. The home page and About both emit it, so the LinkedIn
 * address, phone number and founding location can never drift apart. Contact details come from `CONTACT`.
 */
export function organizationJsonLd() {
  return {
    "@type": "Organization",
    "@id": "https://juskoe.com/#organization",
    name: "Juskoe",
    url: "https://juskoe.com",
    description:
      "Juskoe is a voice layer for Windows and macOS. Speak and the text appears at your cursor, with voice notes, meeting notes and an assistant that answers from your own notes and meetings.",
    slogan: "Just voice. Nothing else.",
    foundingDate: "2025",
    founder: [
      {
        "@type": "Person",
        name: "Aishwanth M S",
        jobTitle: "Founder & CTO",
        email: "aishwanth@juskoe.com",
        url: "https://www.linkedin.com/in/aishwanth/",
      },
      {
        "@type": "Person",
        name: "Vishwajeeth Rao B",
        jobTitle: "Co-Founder & CEO",
        email: "vishwajeeth@juskoe.com",
        url: "https://www.linkedin.com/in/vishwajeeth-rao-b-7a1764381/",
      },
      {
        "@type": "Person",
        name: "Govind D S",
        jobTitle: "Co-Founder & CMO",
        email: "govind@juskoe.com",
        url: "https://www.linkedin.com/in/govind-ds-162801355/",
      },
    ],
    sameAs: [CONTACT.linkedin],
    logo: "https://juskoe.com/juskoe-logo.png",
    telephone: CONTACT.phoneE164,
    email: CONTACT.email,
    foundingLocation: { "@type": "Place", name: CONTACT.location },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: CONTACT.email,
      telephone: CONTACT.phoneE164,
      areaServed: "IN",
      availableLanguage: ["English"],
    },
  };
}
