import type { TaskArtifact } from "@snappy/tasks";

import { safeMediaUrl } from "@snappy/sdk";
import { PaperImage } from "@snappy/sdk/task-views";

import { tUi } from "../../../locales/WorkspaceLocale";
import styles from "./TaskChat.module.scss";

export type ChatArtifactProps = { artifact: TaskArtifact };

export const ChatArtifact = ({ artifact }: ChatArtifactProps) => {
  const url = safeMediaUrl(artifact.url === `` ? undefined : artifact.url);
  const title = artifact.title === `` ? tUi(`artifact`) : artifact.title;
  const image = url !== undefined && (artifact.mime.startsWith(`image/`) || artifact.kind === `image`);

  return (
    <li className={styles.artifact}>
      {image ? <PaperImage cn={styles.artifactImg} title={title} url={url} /> : undefined}
      {url === undefined || image ? (
        title
      ) : (
        <a className={styles.artifactLink} download={title} href={url} rel="noreferrer">
          {title}
        </a>
      )}
    </li>
  );
};
