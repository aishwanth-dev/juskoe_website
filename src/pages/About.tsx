import { Helmet } from "react-helmet-async";
import { motion, useReducedMotion } from "framer-motion";
import { Gauge, Linkedin, Lock, Mail, Scale } from "lucide-react";
import PageShell from "@/components/PageShell";
import { organizationJsonLd } from "@/lib/structuredData";

const values = [
  {
    icon: Gauge,
    title: "Fast and simple",
    desc: "Hold a shortcut, speak, and your text appears where your cursor is. No separate chat window to switch to.",
  },
  {
    icon: Lock,
    title: "Private by design",
    desc: "Audio is not kept. Usage counts never include what you said or wrote, and you can delete all your data from Settings.",
  },
  {
    icon: Scale,
    title: "Honest about limits",
    desc: "We publish what Juskoe cannot do yet, and we label early features such as the macOS build as beta.",
  },
];

const founders = [
  {
    name: "Aishwanth M S",
    role: "Founder & CTO",
    email: "aishwanth@juskoe.com",
    linkedin: "https://www.linkedin.com/in/aishwanth/",
    bio: "Aishwanth is Founder & CTO of Juskoe, the technical architect who built the product from the ground up. He leads the engineering and technical architecture — the AI/ML pipeline, speech-to-text inference, system-level integrations, and cloud infrastructure — delivering fast, accurate voice recognition across Windows and macOS.",
  },
  {
    name: "Vishwajeeth Rao B",
    role: "Co-Founder & CEO",
    email: "vishwajeeth@juskoe.com",
    linkedin: "https://www.linkedin.com/in/vishwajeeth-rao-b-7a1764381/",
    bio: "Vishwajeeth is Co-Founder & CEO of Juskoe, setting the product vision and the mission to make voice the universal input layer for every desktop application. He leads strategy, partnerships, and the overall roadmap — ensuring every feature we ship genuinely improves how people work and communicate.",
  },
  {
    name: "Govind D S",
    role: "Co-Founder & CMO",
    email: "govind@juskoe.com",
    linkedin: "https://www.linkedin.com/in/govind-ds-162801355/",
    bio: "Govind is Co-Founder & CMO of Juskoe, leading marketing and growth. He shapes how Juskoe reaches and connects with its users — brand, positioning, and go-to-market — helping grow the community across Windows and macOS.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    organizationJsonLd(),
    {
      "@type": "WebPage",
      "@id": "https://juskoe.com/about",
      name: "About Juskoe: the founders and the product",
      description: "Meet the three founders of Juskoe: Aishwanth M S (Founder & CTO), Vishwajeeth Rao B (Co-Founder & CEO) and Govind D S (Co-Founder & CMO).",
      isPartOf: { "@id": "https://juskoe.com/#website" },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://juskoe.com" },
          { "@type": "ListItem", position: 2, name: "About", item: "https://juskoe.com/about" },
        ],
      },
    },
  ],
};

const About = () => {
  const reduce = useReducedMotion();
  const rise = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 36 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: "-60px" },
          transition: { duration: 0.65, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <>
      <Helmet>
        <title>Juskoe</title>
        <meta name="description" content="Meet Aishwanth M S (CEO & Founder) and Vishwajeeth Rao B (Co-Founder), the two people building Juskoe in Bengaluru, India." />
        <meta name="keywords" content="Juskoe, about, founders, Aishwanth, Vishwajeeth, Bengaluru, voice typing, voice layer" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Juskoe" />
        <meta property="og:description" content="Juskoe is built by three founders: Aishwanth, Vishwajeeth and Govind." />
        <meta property="og:url" content="https://juskoe.com/about" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Juskoe" />
        <meta property="og:image" content="https://juskoe.com/juskoe-logo.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="About Juskoe | Two founders, one voice layer" />
        <meta name="twitter:image" content="https://juskoe.com/juskoe-logo.png" />
        <link rel="canonical" href="https://juskoe.com/about" />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <PageShell
        eyebrow="About us"
        title={["A voice layer", "for your desktop."]}
        accent={["desktop."]}
        lead="Juskoe is a voice layer for your desktop, built in Bengaluru, India by two founders who wanted everyday computing to be faster and more natural."
      >
        <section className="mx-auto max-w-3xl px-5 py-20 md:py-24">
          <h2 className="display text-3xl text-[#17151d] md:text-4xl">Our story</h2>
          <div className="mt-6 space-y-5 text-[17px] leading-relaxed text-[#3d3950]">
            <p>Juskoe began with a simple annoyance. We spend hours typing emails, messages, notes and documents, and we wanted to say them instead.</p>
            <p>
              Voice tools either lived in one app, or gave you raw text you still had to clean up. So we built Juskoe as a layer on your computer. You hold a shortcut, speak, and
              the text lands where your cursor is, with punctuation, lists and paragraphs sorted out.
            </p>
            <p>Version 1.0.1 adds voice notes, meetings with a live transcript, summary, decisions and action items, and Ask Juskoe, a chat over your own notes and meetings.</p>
          </div>
        </section>

        <section className="bg-[#f3eeff] px-5 py-20 md:py-24">
          <div className="mx-auto max-w-5xl">
            <h2 className="display text-center text-3xl text-[#17151d] md:text-4xl">What we care about</h2>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {values.map((v, i) => (
                <motion.div key={v.title} {...rise(i)} className="rounded-3xl border border-[#17151d]/10 bg-white p-7">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ede4ff]">
                    <v.icon className="h-6 w-6 text-[#5424df]" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-xl font-bold text-[#17151d]">{v.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#3d3950]">{v.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 py-20 md:py-24">
          <h2 className="display text-center text-3xl text-[#17151d] md:text-4xl">Meet the founders</h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-[17px] text-[#3d3950]">Two people, one product.</p>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {founders.map((f, i) => (
              <motion.article key={f.name} {...rise(i)} className="flex flex-col rounded-3xl border border-[#17151d]/10 bg-white p-8 shadow-[0_20px_60px_-30px_rgba(84,36,223,0.3)]">
                <h3 className="text-2xl font-bold text-[#17151d]">{f.name}</h3>
                <p className="mt-1 text-[15px] font-semibold text-[#5424df]">{f.role}</p>
                <p className="mt-4 flex-1 text-[16px] leading-relaxed text-[#3d3950]">{f.bio}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={f.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${f.name} on LinkedIn`}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#f3eeff] px-4 text-sm font-semibold text-[#3b1fa8] transition-colors duration-200 hover:bg-[#e4d9ff]"
                  >
                    <Linkedin className="h-4 w-4" aria-hidden="true" />
                    LinkedIn
                  </a>
                  <a
                    href={`mailto:${f.email}`}
                    aria-label={`Email ${f.name}`}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#f3eeff] px-4 text-sm font-semibold text-[#3b1fa8] transition-colors duration-200 hover:bg-[#e4d9ff]"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    {f.email}
                  </a>
                </div>
              </motion.article>
            ))}
          </div>
        </section>
      </PageShell>
    </>
  );
};

export default About;
