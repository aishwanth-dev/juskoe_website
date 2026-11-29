import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { HomePricing, HomeFAQ } from "@/components/home/PricingFaq";
import { Blend } from "@/components/home/shared";

const PricingPage = () => (
  <>
    <Helmet>
      <title>Juskoe pricing: Free and Pro</title>
      <meta
        name="description"
        content="Free: 10 AI uses and 15 Grammar uses per day, meeting notes up to 1 hour per week. Pro: unlimited voice, meeting notes up to 2 hours per day, and cloud sync."
      />
      <meta name="robots" content="index, follow" />
      <meta property="og:title" content="Juskoe pricing: Free and Pro" />
      <meta property="og:description" content="Start free. Go Pro for unlimited voice, longer meeting notes and cloud sync." />
      <meta property="og:url" content="https://juskoe.com/pricing" />
      <meta property="og:type" content="website" />
      <meta property="og:image" content="https://juskoe.com/juskoe-logo.png" />
      <link rel="canonical" href="https://juskoe.com/pricing" />
    </Helmet>
    <div className="min-h-screen bg-[#09080f]">
      <Navbar />
      <main className="bg-white pt-24">
        <HomePricing />
        <Blend from="#ffffff" via={["#c7bcff", "#4a2fc9"]} to="#121214" h={240} />
        <HomeFAQ />
      </main>
      <Footer />
    </div>
  </>
);

export default PricingPage;
