import { usePaperVideoState } from "./PaperVideo.state";
import { PaperVideoView } from "./PaperVideo.view";

export type PaperVideoProps = { cn?: string; src: string; title?: string };

export const PaperVideo = (props: PaperVideoProps) => <PaperVideoView {...usePaperVideoState(props)} />;
