import { defineClientPlugin } from "@snappy/sdk/contract";
import { Code2 } from "lucide-react";

import { CodingBoardView } from "./CodingBoardView";
import { CodingDetailView } from "./CodingDetailView";
import { manifest } from "./Manifest";
import { ProjectComposerControls } from "./ProjectComposerControls";

const codingPlugin = defineClientPlugin({
  boardView: CodingBoardView,
  composer: ProjectComposerControls,
  detailView: CodingDetailView,
  icon: Code2,
  manifest,
  shortName: { en: `Code`, ru: `Код` },
});

export default codingPlugin;
