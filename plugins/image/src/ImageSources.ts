import type { TaskArtifact } from "@snappy/sdk/contract";

import { tUi } from "./Locales";

const raster = /^data:image\/(?:jpeg|png|webp);base64,/u;

const uploadedImage = (item: object) => {
  if (!(`dataUrl` in item) || typeof item.dataUrl !== `string`) {
    return [];
  }
  if (item.dataUrl.startsWith(`data:image/`) && !raster.test(item.dataUrl)) {
    throw new Error(tUi(`jpegPngWebp`));
  }

  return raster.test(item.dataUrl) ? [item.dataUrl] : [];
};

export const imageSources = (artifacts: readonly TaskArtifact[], attachments: readonly unknown[]) => {
  const images = artifacts.filter(file => file.kind === `image` && raster.test(file.url));

  const sources = attachments.flatMap(item => {
    if (!(item instanceof Object)) {
      return [];
    }
    if (`artifactId` in item && item.artifactId !== undefined) {
      const source = images.find(file => file.id === item.artifactId);
      if (source === undefined) {
        throw new Error(tUi(`sourceUnavailable`));
      }

      return [source.url];
    }

    return uploadedImage(item);
  });

  const latest = images.at(-1);

  return sources.length > 0 || latest === undefined ? sources : [latest.url];
};
