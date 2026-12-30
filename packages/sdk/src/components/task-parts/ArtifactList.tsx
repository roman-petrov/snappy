import type { TaskArtifact } from "@snappy/tasks";

import { tUi } from "../../Locales";
import { PaperImage } from "../PaperImage";
import { PaperVideo } from "../PaperVideo";
import { artifactKind, safeMediaUrl } from "../TaskViews.helpers";
import styles from "../TaskViews.module.scss";
import { MediaLinks } from "./MediaLinks";

const artifactCard = (artifact: TaskArtifact) => {
  const url = safeMediaUrl(artifact.url === `` ? undefined : artifact.url);
  const kind = artifactKind(artifact);
  const title = artifact.title === `` ? tUi(`artifact`) : artifact.title;

  return (
    <li className={styles.artifact} key={artifact.id}>
      <span className={styles.artifactTitle}>{title}</span>
      {kind === `image` && url !== undefined ? (
        <PaperImage cn={styles.artifactPreview} title={title} url={url} />
      ) : undefined}
      {kind === `video` && url !== undefined ? (
        <PaperVideo cn={styles.artifactPreview} src={url} title={title} />
      ) : undefined}
      {kind === `text` && artifact.text.trim() !== `` ? <p className={styles.plain}>{artifact.text}</p> : undefined}
      {url === undefined && artifact.url.trim() !== `` ? (
        <span className={styles.fallback}>{tUi(`linkUnavailable`)}</span>
      ) : undefined}
      {kind === `image` || url === undefined ? undefined : <MediaLinks title={artifact.title} url={url} />}
    </li>
  );
};

export const ArtifactList = ({ artifacts }: { artifacts: TaskArtifact[] }) =>
  artifacts.length === 0 ? undefined : (
    <section className={styles.block}>
      <h2 className={styles.blockTitle}>{tUi(`artifacts`)}</h2>
      <ul className={styles.artifactList}>{artifacts.map(artifactCard)}</ul>
    </section>
  );
