import { Helmet } from "react-helmet-async";
import { useState } from "react";
import { Check, Linkedin, Mail, Phone, Send } from "lucide-react";
import PageShell from "@/components/PageShell";
import { CARD, FIELD_INPUT, FIELD_LABEL, Reveal } from "@/components/pages/PageBits";
import { CONTACT } from "@/lib/contact";

const contactInfo = [
  { icon: Mail, label: "Email", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
  { icon: Phone, label: "Phone", value: CONTACT.phone, href: CONTACT.phoneHref },
  { icon: Linkedin, label: "LinkedIn", value: "Juskoe on LinkedIn", href: CONTACT.linkedin },
];

const TEXTAREA = `${FIELD_INPUT} !h-auto min-h-[140px] resize-y py-3.5 leading-relaxed`;

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mailto = `mailto:${CONTACT.email}?subject=${encodeURIComponent(
      formData.subject || "Juskoe Inquiry"
    )}&body=${encodeURIComponent(
      `Name: ${formData.name}\nEmail: ${formData.email}\n\n${formData.message}`
    )}`;
    window.open(mailto, "_blank");
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <>
      <Helmet>
        <title>Contact Us | Juskoe</title>
        <meta name="description" content="Get in touch with the Juskoe team for support, billing questions, or feedback on our AI voice dictation app for Windows and macOS." />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Contact Us | Juskoe" />
        <meta property="og:description" content="Get in touch with the Juskoe team for support or feedback." />
        <meta property="og:url" content="https://juskoe.com/contact" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Juskoe" />
        <meta property="og:image" content="https://juskoe.com/juskoe-logo.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Contact Us | Juskoe" />
        <meta name="twitter:image" content="https://juskoe.com/juskoe-logo.png" />
        <link rel="canonical" href="https://juskoe.com/contact" />
      </Helmet>

      <PageShell eyebrow="Get in touch" title={["Contact us"]} lead="Have a question, feedback, or partnership inquiry? We'd love to hear from you.">
        <div className="mx-auto grid w-full max-w-[1000px] gap-10 px-5 py-16 md:py-24 lg:grid-cols-[1fr_1.3fr] lg:gap-14">
          {/* Left: contact details */}
          <Reveal className="min-w-0">
            <h2 className="text-2xl font-bold text-[#17151d]">Let's talk</h2>
            <p className="mt-2 text-[16px] leading-[1.7] text-[#3d3950]">
              Reach out via email, phone, or the contact form. We typically respond within 24 hours.
            </p>

            <ul className="mt-8 space-y-5">
              {contactInfo.map((info) => (
                <li key={info.label} className="flex min-w-0 items-center gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-white text-[#3a22d8] shadow-[0_8px_20px_-12px_rgba(60,40,180,0.5)]">
                    <info.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-medium text-[#6b6780]">{info.label}</span>
                    {info.href ? (
                      <a
                        href={info.href}
                        {...(info.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="cursor-pointer break-words text-[16px] font-semibold text-[#17151d] transition-colors duration-200 hover:text-[#3320c9]"
                      >
                        {info.value}
                      </a>
                    ) : (
                      <span className="block break-words text-[16px] font-semibold text-[#17151d]">{info.value}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>

          {/* Right: contact form */}
          <Reveal delay={0.1} className="min-w-0">
            <form onSubmit={handleSubmit} className={`${CARD} p-6 sm:p-9`}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label htmlFor="contact-name" className={FIELD_LABEL}>Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={FIELD_INPUT}
                    placeholder="Your name"
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="contact-email" className={FIELD_LABEL}>Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={FIELD_INPUT}
                    placeholder="your@email.com"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="contact-subject" className={FIELD_LABEL}>Subject</label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className={FIELD_INPUT}
                  placeholder="What's this about?"
                />
              </div>

              <div className="mt-4">
                <label htmlFor="contact-message" className={FIELD_LABEL}>Message</label>
                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className={TEXTAREA}
                  placeholder="Tell us more..."
                />
              </div>

              <button type="submit" className="btn btn-purple mt-6 w-full">
                {submitted ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Opening email client...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Send Message
                  </>
                )}
              </button>
            </form>
          </Reveal>
        </div>
      </PageShell>
    </>
  );
};

export default Contact;
