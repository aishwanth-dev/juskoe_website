import { Helmet } from "react-helmet-async";
import PageShell from "@/components/PageShell";
import { LegalSection } from "@/components/pages/PageBits";

const Terms = () => {
  const sections = [
    {
      title: "1. Acceptance of Terms",
      content: `By downloading, installing, or using Juskoe ("the Software"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, do not use the Software.

These Terms constitute a legally binding agreement between you and Juskoe ("Company", "we", "us") regarding your use of the Juskoe application.`,
    },
    {
      title: "2. Description of Service",
      content: `Juskoe is a desktop voice-to-text application that:

• Converts speech to text with AI-powered accuracy
• Provides intelligent text formatting and context-aware output
• Offers grammar correction, note-taking, and text snippet management
• Works system-wide across all applications on Windows and macOS
• Supports multiple languages for speech recognition`,
    },
    {
      title: "3. Free and Pro Plans",
      content: `Free Plan:
• 10 AI uses per day and 15 Grammar uses per day
• Meeting notes up to 1 hour per week
• Voice in any app, voice notes, meetings and Ask Juskoe within those limits

Pro Plan:
• Unlimited voice
• Meeting notes up to 2 hours per day
• Cloud sync of notes, meetings and memories

Pro subscriptions are billed monthly or annually, as you choose at checkout. You may cancel your subscription at any time. Cancellation takes effect at the end of the current billing period. No refunds are provided for partial billing periods.`,
    },
    {
      title: "4. User Conduct",
      content: `You agree NOT to use Juskoe to:

• Generate harmful, abusive, or illegal content
• Attempt to reverse-engineer, decompile, or modify the Software
• Circumvent usage limits or payment mechanisms
• Distribute or resell the Software without authorization
• Record a meeting without telling the other people, or against the rules where you live
• Use the Software for any purpose that violates applicable laws

We reserve the right to terminate accounts that violate these terms.`,
    },
    {
      title: "5. Intellectual Property",
      content: `The Juskoe application, including its design, code, branding, and documentation, is the intellectual property of Juskoe. All rights are reserved.

You are granted a non-exclusive, non-transferable license to use the Software for personal or commercial productivity purposes. This license does not transfer any ownership rights.`,
    },
    {
      title: "6. Privacy & Data",
      content: `Your use of Juskoe is also governed by our Privacy Policy. Key points:

• Voice data is processed securely and not permanently stored
• Account and sync data is stored with enterprise-grade encryption
• You can delete your data at any time

For full details, please review our Privacy Policy.`,
    },
    {
      title: "7. Disclaimers",
      content: `THE SOFTWARE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED. WE DO NOT GUARANTEE:

• Uninterrupted or error-free operation
• Accuracy of speech-to-text transcription
• Accuracy of AI-generated content
• Compatibility with all applications or operating systems

You are solely responsible for reviewing AI-generated output before use. Juskoe is a productivity tool - not a replacement for professional editing, legal, or medical advice.`,
    },
    {
      title: "8. Limitation of Liability",
      content: `TO THE MAXIMUM EXTENT PERMITTED BY LAW, JUSKOE SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES ARISING FROM YOUR USE OF THE SOFTWARE.

Our total liability shall not exceed the amount you paid for the Software in the 12 months preceding the claim.`,
    },
    {
      title: "9. Modifications to Terms",
      content: `We reserve the right to modify these Terms at any time. Changes will be communicated through the application or our website. Continued use of the Software after changes constitutes acceptance of the updated Terms.`,
    },
    {
      title: "10. Governing Law",
      content: `These Terms shall be governed by and construed in accordance with the laws of India. Any disputes arising from these Terms shall be resolved in the courts of Tamil Nadu, India.`,
    },
    {
      title: "11. Contact",
      content: `For questions about these Terms, contact us:

• Email: support@juskoe.com
• Phone: +91 8884543690`,
    },
  ];

  return (
    <>
      <Helmet>
        <title>Terms of Service | Juskoe</title>
        <meta name="description" content="The terms governing your use of Juskoe's voice dictation software, Free and Pro plans, and account responsibilities." />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Terms of Service | Juskoe" />
        <meta property="og:description" content="Terms governing your use of Juskoe's voice dictation software." />
        <meta property="og:url" content="https://juskoe.com/terms" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Juskoe" />
        <meta property="og:image" content="https://juskoe.com/juskoe-logo.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Terms of Service | Juskoe" />
        <meta name="twitter:image" content="https://juskoe.com/juskoe-logo.png" />
        <link rel="canonical" href="https://juskoe.com/terms" />
      </Helmet>
      <PageShell eyebrow="Legal" title={["Terms of service"]} lead="Last updated: November 12, 2026">
        <div className="mx-auto max-w-3xl px-5 py-16 md:py-24">
          <p className="mb-12 text-[16px] leading-[1.8] text-[#3d3950]">
            Please read these Terms of Service carefully before using the Juskoe application.
          </p>
          {sections.map((section, i) => (
            <LegalSection key={section.title} title={section.title} text={section.content} index={i} />
          ))}
        </div>
      </PageShell>
    </>
  );
};

export default Terms;

