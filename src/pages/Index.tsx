import { Helmet } from "react-helmet-async";
import { lazy, Suspense } from "react";
import Navbar from "@/components/Navbar";
import HomeHero from "@/components/home/HomeHero";
import { Benefits } from "@/components/home/Benefits";
import CorrectionScroll from "@/components/home/CorrectionScroll";
import { Blend } from "@/components/home/shared";
import { FAQS } from "@/components/faqData";
import { SiteFooter } from "@/components/home/CtaFooter";
import { organizationJsonLd } from "@/lib/structuredData";

// Everything under the first screen loads as its own chunk so the first paint stays light.
const BelowFold = lazy(() => import("@/components/home/BelowFold"));

const SITE_TITLE = "Juskoe 1.0.1: Just voice. Nothing else. | Voice for Windows and macOS";
const SITE_DESCRIPTION =
  "Hold Win + Alt and speak. Juskoe writes, fixes, rewrites and answers right where your cursor is, takes voice notes and records meetings with a live transcript, summary and action items. Free plan included. Windows and macOS.";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    organizationJsonLd(),
    {
      "@type": "WebSite",
      "@id": "https://juskoe.com/#website",
      url: "https://juskoe.com",
      name: "Juskoe",
      publisher: { "@id": "https://juskoe.com/#organization" },
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://juskoe.com/#software",
      name: "Juskoe",
      softwareVersion: "1.0.1",
      applicationCategory: "ProductivityApplication",
      operatingSystem: "Windows 10 and later, macOS (Apple Silicon)",
      description:
        "Universal voice for your desktop. Hold Win + Alt to write anywhere with correct punctuation, lists and paragraphs. AI mode routes between dictation, grammar fix, rewrite, questions and writing. Alt + N voice notes, Alt + M meetings with live transcript, summary, decisions and action items, Ask Juskoe over your own notes and meetings, export to PDF, Word, Markdown or text, and Pro cloud sync.",
      url: "https://juskoe.com",
      image: "https://juskoe.com/juskoe-logo.png",
      downloadUrl: "https://github.com/juskoeapp/juskoe.app/releases/latest",
      author: { "@id": "https://juskoe.com/#organization" },
      offers: [
        {
          "@type": "Offer",
          name: "Free",
          price: "0",
          priceCurrency: "USD",
          description: "10 AI uses per day, 15 Grammar uses per day, meeting notes up to 1 hour per week.",
        },
        {
          "@type": "Offer",
          name: "Pro",
          price: "10",
          priceCurrency: "USD",
          description: "Unlimited voice, meeting notes up to 2 hours per day, and cloud sync. $10 per month, or $8 per month billed annually.",
        },
      ],
    },
    {
      "@type": "WebPage",
      "@id": "https://juskoe.com/#webpage",
      name: SITE_TITLE,
      description: SITE_DESCRIPTION,
      isPartOf: { "@id": "https://juskoe.com/#website" },
      about: { "@id": "https://juskoe.com/#software" },
    },
    {
      "@type": "FAQPage",
      "@id": "https://juskoe.com/#faq",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

const Index = () => (
  <>
    <Helmet>
      <title>{SITE_TITLE}</title>
      <meta name="description" content={SITE_DESCRIPTION} />
      <meta
        name="keywords"
        content="Juskoe, voice typing, voice to text, dictation, AI dictation, meeting notes, meeting transcript, voice notes, Windows voice typing, macOS dictation, Win Alt shortcut, Ask Juskoe"
      />
      <meta name="author" content="Juskoe" />
      <meta name="robots" content="index, follow" />

      <meta property="og:title" content={SITE_TITLE} />
      <meta property="og:description" content="Hold Win + Alt and talk. Juskoe writes, fixes, rewrites and answers where your cursor is, and takes your notes and meetings. Free plan included." />
      <meta property="og:url" content="https://juskoe.com" />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Juskoe" />
      <meta property="og:image" content="https://juskoe.com/juskoe-logo.png" />
      <meta property="og:image:width" content="512" />
      <meta property="og:image:height" content="512" />
      <meta property="og:image:alt" content="Juskoe app icon" />
      <meta property="og:locale" content="en_US" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={SITE_TITLE} />
      <meta name="twitter:description" content="Voice for Windows and macOS. Just voice. Nothing else." />
      <meta name="twitter:image" content="https://juskoe.com/juskoe-logo.png" />

      <link rel="canonical" href="https://juskoe.com" />
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </Helmet>

    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <HomeHero />
        <Blend from="#4b35e6" via={["#9a86ff"]} to="#ffffff" h={150} />
        <CorrectionScroll />
        <Benefits />
        <Blend from="#ffffff" via={["#d9d0ff"]} to="#6a3df0" h={200} />
        <Suspense fallback={<div className="min-h-[100svh]" style={{ background: "#121214" }} aria-hidden="true" />}>
          <BelowFold />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  </>
);

export default Index;


