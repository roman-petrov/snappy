import { Capabilities } from "./Capabilities";
import { Concept } from "./Concept";
import { CtaBlock } from "./CtaBlock";
import { Hero } from "./Hero";
import { PaperShowcase } from "./PaperShowcase";
import { Presets } from "./Presets";
import { Pricing } from "./Pricing";
import { Ticker } from "./Ticker";

export const Landing = () => (
  <>
    <Hero />
    <Ticker />
    <Concept />
    <PaperShowcase />
    <Capabilities />
    <Presets />
    <Pricing />
    <CtaBlock />
  </>
);
