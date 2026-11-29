import { KeyFeatures } from "./KeyFeatures";
import { WordsSection } from "./WordsSection";
import { Meetings, AskJuskoe } from "./MeetingAsk";
import { HomePricing, HomeFAQ } from "./PricingFaq";
import { FinalCta } from "./CtaFooter";
import { Testimonials } from "./Testimonials";
import AppsSection from "./AppsSection";
import { Blend } from "./shared";

/** Everything under the first screens. Each hand-off between a light and a dark section is a gradient, never a hard cut. */
const BelowFold = () => (
  <>
    <KeyFeatures />
    <Blend from="#121214" via={["#2b1d86", "#8e7bff"]} to="#f2eeff" h={260} />
    <WordsSection />
    <Meetings />
    <AskJuskoe />
    <Blend from="#f2eeff" to="#ffffff" h={160} />
    <AppsSection />
    <HomePricing />
    <Blend from="#ffffff" via={["#c7bcff", "#4a2fc9"]} to="#121214" h={260} />
    <HomeFAQ />
    <Testimonials />
    <FinalCta />
  </>
);

export default BelowFold;
