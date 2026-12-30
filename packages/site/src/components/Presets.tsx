import {
  AudioLines,
  ChartColumn,
  FileText,
  PartyPopper,
  ReceiptText,
  ScanLine,
  Scissors,
  Shapes,
  Sofa,
  Sparkles,
  SpellCheck,
  UserRound,
  Wand2,
} from "lucide-react";

import { t } from "../locales";
import { Pills } from "./Pills";
import { Section } from "./Section";

export const Presets = () => (
  <Section id="tasks" lead={t(`presets.lead`)} title={t(`presets.title`)}>
    <Pills
      items={[
        { example: `logo`, icon: Sparkles, label: t(`presets.logo`) },
        { example: `icons`, icon: Shapes, label: t(`presets.icons`) },
        { example: `avatar`, icon: UserRound, label: t(`presets.avatar`) },
        { example: `removeBg`, icon: Scissors, label: t(`presets.removeBg`) },
        { example: `restore`, icon: Wand2, label: t(`presets.restore`) },
        { example: `interior`, icon: Sofa, label: t(`presets.interior`) },
        { example: `greeting`, icon: PartyPopper, label: t(`presets.greeting`) },
        { example: `receipt`, icon: ReceiptText, label: t(`presets.receipt`) },
        { example: `document`, icon: ScanLine, label: t(`presets.document`) },
        { example: `meeting`, icon: AudioLines, label: t(`presets.meeting`) },
        { example: `infographic`, icon: ChartColumn, label: t(`presets.infographic`) },
        { example: `resume`, icon: FileText, label: t(`presets.resume`) },
        { example: `improve`, icon: SpellCheck, label: t(`presets.improve`) },
      ]}
    />
  </Section>
);
