/* eslint-disable @typescript-eslint/no-magic-numbers */
import { Tap } from "@snappy/ui";
import { ChevronsLeftRight, Columns2, Download, Pencil } from "lucide-react";

import type { TaskDetailViewProps } from "./TaskViews";

import { tUi } from "../Locales";
import { useComparison } from "./Comparison.state";
import { PaperImage } from "./PaperImage";
import { PaperVideo } from "./PaperVideo";
import { ArtifactList, MediaLinks } from "./task-parts";
import { artifactKind, displayArtifacts, heroImageOf, imageDownload, safeMediaUrl } from "./TaskViews.helpers";
import styles from "./TaskViews.module.scss";

const Album = ({ onUseArtifact, task, title, url }: TaskDetailViewProps & { title: string; url: string }) => {
  const comparison = useComparison();
  const artifacts = displayArtifacts(task, url);
  const versions = artifacts.filter(file => artifactKind(file) === `image` && safeMediaUrl(file.url) !== undefined);
  const others = artifacts.filter(file => !versions.includes(file));
  const current = versions.find(file => file.id === comparison.selected);
  const before = current ?? versions.at(-1);
  const comparing = comparison.compare ? before : undefined;
  const visible = current?.url ?? url;
  const name = current?.title === undefined || current.title === `` ? title : current.title;
  const source = current ?? task.artifacts.find(file => file.url === url);
  const caption = current?.text ?? (task.view.text === task.title ? undefined : task.view.text);
  const divider = `${comparison.position}%`;

  return (
    <>
      {versions.length > 0 ? (
        <fieldset aria-label={tUi(`imageVersions`)} className={styles.versions}>
          <Tap ariaPressed={current === undefined && comparing === undefined} onClick={comparison.latest}>
            <img alt="" src={url} />
            {tUi(`latest`)}
          </Tap>
          {versions.map((file, index) => (
            <Tap ariaPressed={file === (comparing ?? current)} key={file.id} onClick={() => comparison.select(file.id)}>
              <img alt="" src={file.url} />
              {tUi(`imageVersion`, { number: index + 1 })}
            </Tap>
          ))}
        </fieldset>
      ) : undefined}
      <div className={styles.imageWrap}>
        {comparing === undefined ? (
          <PaperImage cn={styles.detailImage} key={visible.slice(-64)} title={name} url={visible} />
        ) : (
          <div className={styles.compare}>
            <input
              aria-label={tUi(`compareWithLatest`)}
              max={100}
              min={0}
              onChange={event => comparison.setPosition(event.currentTarget.valueAsNumber)}
              onKeyDown={comparison.key}
              type="range"
              value={comparison.position}
            />
            <img alt={tUi(`latestVersion`)} draggable={false} src={url} />
            <img
              alt={comparing.title === `` ? tUi(`previousVersion`) : comparing.title}
              draggable={false}
              src={comparing.url}
              style={{ clipPath: `inset(0 calc(100% - ${divider}) 0 0)` }}
            />
            <span style={{ left: divider }}>
              <ChevronsLeftRight size={21} />
            </span>
            <small>{tUi(`imageVersion`, { number: versions.indexOf(comparing) + 1 })}</small>
            <small>{tUi(`latest`)}</small>
          </div>
        )}
      </div>
      <div className={styles.artifactActions}>
        {comparing === undefined ? (
          <a className={styles.action} {...imageDownload(name, visible)}>
            <Download size={16} />
            {tUi(`download`)}
          </a>
        ) : undefined}
        {before === undefined ? undefined : (
          <Tap ariaPressed={comparing !== undefined} cn={styles.action} onClick={comparison.toggle}>
            <Columns2 size={16} />
            {comparing === undefined ? tUi(`compare`) : tUi(`endComparison`)}
          </Tap>
        )}
        {source !== undefined && onUseArtifact !== undefined && comparing === undefined ? (
          <Tap cn={styles.action} onClick={() => onUseArtifact(source.id)}>
            <Pencil size={15} />
            {tUi(`editVersion`)}
          </Tap>
        ) : undefined}
      </div>
      {comparing === undefined && caption !== undefined && caption !== `` ? (
        <p className={styles.caption}>{caption}</p>
      ) : undefined}
      <ArtifactList artifacts={others} />
    </>
  );
};

export const TaskMediaView = ({ kind, onUseArtifact, task }: TaskDetailViewProps & { kind: `image` | `video` }) => {
  const { view } = task;
  const url = kind === `image` ? heroImageOf(task)?.url : safeMediaUrl(view.url);
  const title = view.title ?? (kind === `image` ? tUi(`image`) : tUi(`video`));

  return (
    <>
      {url === undefined ? (
        <p className={styles.fallback}>
          {view.url === undefined || view.url.trim() === `` ? tUi(`noFile`) : tUi(`linkUnavailable`)}
        </p>
      ) : kind === `image` ? (
        <Album key={url.slice(-64)} onUseArtifact={onUseArtifact} task={task} title={title} url={url} />
      ) : (
        <>
          <div className={styles.imageWrap}>
            <PaperVideo cn={styles.detailImage} src={url} title={title} />
          </div>
          <MediaLinks title={title} url={url} />
        </>
      )}
      {kind === `image` ||
      view.text === undefined ||
      view.text.trim() === `` ||
      view.text.trim() === task.title.trim() ? undefined : (
        <p className={styles.caption}>{view.text}</p>
      )}
      {kind === `image` && url !== undefined ? undefined : <ArtifactList artifacts={displayArtifacts(task, url)} />}
    </>
  );
};
