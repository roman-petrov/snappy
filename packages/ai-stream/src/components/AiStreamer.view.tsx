import { _ } from "@snappy/core";

import type { useAiStreamerState } from "./AiStreamer.state";

import styles from "./AiStreamer.module.scss";
import { StreamDoc } from "./StreamDoc";

export type AiStreamerViewProps = ReturnType<typeof useAiStreamerState>;

export const AiStreamerView = ({ doc, onCodeBusyChange, theme }: AiStreamerViewProps) => (
  <div className={_.cn(theme.cn, styles.root)}>
    <StreamDoc doc={doc} onCodeBusyChange={onCodeBusyChange} theme={theme} />
  </div>
);
