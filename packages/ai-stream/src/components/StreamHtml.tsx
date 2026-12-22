import { useStreamHtmlState } from "./StreamHtml.state";
import { StreamHtmlView } from "./StreamHtml.view";

export type StreamHtmlProps = { cn?: string; html: string };

export const StreamHtml = (props: StreamHtmlProps) => <StreamHtmlView {...useStreamHtmlState(props)} />;
