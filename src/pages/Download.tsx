import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Platforms from "@/components/Platforms";
import { HomeFAQ } from "@/components/home/PricingFaq";
import { Blend } from "@/components/home/shared";

const Download = () => (
  <>
    <Helmet>
      <title>Download Juskoe 1.0.1 for Windows and macOS</title>
      <meta name="description" content="Download Juskoe 1.0.1. Windows 10 and later, and macOS on Apple Silicon (beta). The free plan needs no card." />
      <meta name="robots" content="index, follow" />
      <meta property="og:title" content="Download Juskoe 1.0.1 for Windows and macOS" />
      <meta property="og:description" content="Windows 10 and later, and macOS on Apple Silicon (beta). Free plan included." />
      <meta property="og:url" content="https://juskoe.com/download" />
      <meta property="og:type" content="website" />
      <meta property="og:image" content="https://juskoe.com/juskoe-logo.png" />
      <link rel="canonical" href="https://juskoe.com/download" />
    </Helmet>
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <Platforms showStats={false} />
        <Blend from="#f2eeff" via={["#c7bcff", "#4a2fc9"]} to="#121214" h={240} />
        <HomeFAQ />
      </main>
      <Footer />
    </div>
  </>
);

export default Download;
