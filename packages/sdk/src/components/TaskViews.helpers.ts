/* eslint-disable @typescript-eslint/no-magic-numbers */
import type { TaskArtifact, TaskNode } from "@snappy/tasks";

import { tUi } from "../Locales";

const stateKeys = {
  cancelled: `taskCancelled`,
  done: `done`,
  failed: `taskFailed`,
  paused: `paused`,
  queued: `waitingToStart`,
  running: `snappyWorking`,
  waiting_human: `taskWaiting`,
} as const;

export const taskStateLabel = (status: TaskNode[`status`]) => tUi(stateKeys[status]);

export const taskText = ({ status, view }: TaskNode) =>
  status === `failed` && view.text?.startsWith(`ETIMEDOUT:`) === true ? tUi(`connectionTimeout`) : view.text;

type ReportModel = {
  artifacts: TaskArtifact[];
  checks: string;
  done: string;
  features?: string;
  files: string[];
  previewUrl?: string;
  review?: string;
  reviewState: ReviewState;
  risks?: string;
  title: string;
};

type ReviewState = `notes` | `pass` | `skipped` | `unverified`;

const reviewMarker = `\n\n**Ревью:**`;
const rasterData = /^data:(?:image\/(?:gif|jpeg|png|webp)|video\/(?:mp4|webm));base64,[+/0-9A-Za-z]+={0,2}$/u;
const taskImage = /^\/api\/task-image\/[\w-]+\/[\w-]+\.(?<extension>gif|jpeg|png|webp)$/u;
const httpUrl = /^https?:\/\/\S+$/iu;

export const optionalText = (value: unknown): string | undefined =>
  typeof value === `string` && value.trim() !== `` ? value.trim() : undefined;

export const stringList = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return [
    ...new Set(
      value
        .filter((item): item is string => typeof item === `string`)
        .map(item => item.trim())
        .filter(item => item !== ``),
    ),
  ];
};

export const safeMediaUrl = (value: string | undefined): string | undefined => {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed === ``) {
    return undefined;
  }
  if (taskImage.test(trimmed) || rasterData.test(trimmed) || httpUrl.test(trimmed)) {
    return trimmed;
  }

  return undefined;
};

export const safeFileName = (value: string): string => {
  const name = value.replaceAll(/[^\p{L}\p{N} ()\-.]+/gu, `_`).slice(0, 80);

  return name === `` ? `file` : name;
};

export const imageDownload = (title: string, url: string) => {
  // Older tasks stored JPEG bytes under a PNG data URL.
  const href = url.startsWith(`data:image/png;base64,/9j/`) ? url.replace(`image/png`, `image/jpeg`) : url;

  const extension =
    taskImage.exec(href)?.groups?.[`extension`] ??
    /^data:image\/(?<extension>gif|jpeg|png|webp);/u.exec(href)?.groups?.[`extension`];

  const name = safeFileName(title);

  return {
    download: extension === undefined || /\.(?:gif|jpe?g|png|webp)$/iu.test(name) ? name : `${name}.${extension}`,
    href,
  };
};

const stripReviewSuffix = (text: string, review: string): string => {
  const trimmed = text.trim();
  if (review.trim() !== ``) {
    const suffix = `${reviewMarker} ${review.trim()}`;
    if (trimmed.endsWith(suffix)) {
      return trimmed.slice(0, -suffix.length).trim();
    }
  }
  const index = trimmed.lastIndexOf(reviewMarker);

  return index === -1 ? trimmed : trimmed.slice(0, index).trim();
};

const reviewStateOf = (input: { files: string[]; review: string; status?: string }): ReviewState => {
  const review = input.review.trim();
  const status = input.status?.trim();
  if (status === `skipped` || (input.files.length === 0 && review === `` && status !== `unverified`)) {
    return `skipped`;
  }
  if (review === `` || status === `unverified`) {
    return `unverified`;
  }
  if (status === `pass`) {
    return `pass`;
  }

  return `notes`;
};

export const reviewLabel = (state: ReviewState): string =>
  tUi(
    ({ notes: `reviewNotes`, pass: `reviewPass`, skipped: `reviewSkipped`, unverified: `reviewUnverified` } as const)[
      state
    ],
  );

const reviewArtifactOf = (task: TaskNode) => task.artifacts.find(artifact => artifact.kind === `review`);

export const isReportTask = (task: TaskNode): boolean => {
  if (task.view.kind === `report`) {
    return true;
  }

  return reviewArtifactOf(task) !== undefined || optionalText(task.view.data?.[`review`]) !== undefined;
};

const uniqueArtifacts = (artifacts: TaskArtifact[]): TaskArtifact[] =>
  artifacts.filter((artifact, index) => artifacts.findIndex(item => item.id === artifact.id) === index);

export const displayArtifacts = (task: TaskNode, shownUrl?: string): TaskArtifact[] => {
  const done = optionalText(task.view.text) ?? ``;
  const safeShown = safeMediaUrl(shownUrl);

  return uniqueArtifacts(task.artifacts).filter(artifact => {
    if (artifact.kind === `review`) {
      return false;
    }
    const url = safeMediaUrl(artifact.url === `` ? undefined : artifact.url);
    if (safeShown !== undefined && url === safeShown) {
      return false;
    }
    if (url === undefined && artifact.text.trim() !== `` && artifact.text.trim() === done) {
      return false;
    }

    return true;
  });
};

export const reportFromTask = (task: TaskNode): ReportModel => {
  const data = task.view.data ?? {};
  const reviewArtifact = reviewArtifactOf(task);
  const dataFiles = stringList(data[`files`]);
  const files = dataFiles.length > 0 ? dataFiles : stringList(reviewArtifact?.metadata[`files`]);
  const review = optionalText(data[`review`]) ?? optionalText(reviewArtifact?.text);
  const status = optionalText(data[`reviewStatus`]) ?? optionalText(reviewArtifact?.metadata[`status`]);
  const reviewState = reviewStateOf({ files, review: review ?? ``, status });
  const done = stripReviewSuffix(optionalText(task.view.text) ?? ``, review ?? ``);
  const previewUrl = safeMediaUrl(optionalText(data[`previewUrl`]) ?? task.view.url);
  const listedChecks = optionalText(data[`checks`]);

  return {
    artifacts: displayArtifacts(task, previewUrl),
    checks: listedChecks ?? tUi(`noCheckResults`),
    done,
    features: optionalText(data[`features`]) ?? optionalText(data[`newFeatures`]),
    files,
    previewUrl,
    review: reviewState === `pass` || reviewState === `notes` ? review : undefined,
    reviewState,
    risks: optionalText(data[`risks`]),
    title: optionalText(task.view.title) ?? tUi(`done`),
  };
};

export const artifactKind = (artifact: TaskArtifact): `file` | `image` | `text` | `video` => {
  if (artifact.mime.startsWith(`image/`) || artifact.kind === `image`) {
    return `image`;
  }
  if (artifact.mime.startsWith(`video/`) || artifact.kind === `video`) {
    return `video`;
  }
  if (artifact.url.trim() !== ``) {
    return `file`;
  }

  return `text`;
};

export const heroImageOf = (task: TaskNode): undefined | { title: string; url: string } => {
  const viewUrl = task.view.kind === `image` ? safeMediaUrl(task.view.url) : undefined;
  if (viewUrl !== undefined) {
    return { title: optionalText(task.view.title) ?? tUi(`image`), url: viewUrl };
  }
  const image = uniqueArtifacts(task.artifacts).find(
    artifact =>
      artifactKind(artifact) === `image` && safeMediaUrl(artifact.url === `` ? undefined : artifact.url) !== undefined,
  );
  if (image === undefined) {
    return undefined;
  }
  const url = safeMediaUrl(image.url === `` ? undefined : image.url);
  if (url === undefined) {
    return undefined;
  }

  return { title: image.title.trim() === `` ? tUi(`image`) : image.title, url };
};
