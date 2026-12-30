import type { TaskArtifact } from "@snappy/tasks";

import { ChatArtifact } from "./ChatArtifact";
import styles from "./TaskChat.module.scss";

export type ChatArtifactListProps = { artifacts: TaskArtifact[]; title?: string };

export const ChatArtifactList = ({ artifacts, title }: ChatArtifactListProps) =>
  artifacts.length === 0 ? undefined : (
    <div className={styles.artifacts}>
      {title === undefined ? undefined : <span className={styles.artifactsTitle}>{title}</span>}
      <ul className={styles.artifactList}>
        {artifacts.map(artifact => (
          <ChatArtifact artifact={artifact} key={artifact.id} />
        ))}
      </ul>
    </div>
  );
