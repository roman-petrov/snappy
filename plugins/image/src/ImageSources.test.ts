import type { TaskArtifact } from "@snappy/sdk/contract";

import { describe, expect, it } from "vitest";

import { imageSources } from "./ImageSources";
import { tUi } from "./Locales";

const image = (id: string): TaskArtifact => ({
  createdAt: ``,
  id,
  kind: `image`,
  metadata: {},
  mime: `image/png`,
  taskId: `t`,
  text: ``,
  title: id,
  url: `data:image/png;base64,${id}`,
});

const first = image(`aaaa`);
const last = image(`bbbb`);
describe(`imageSources`, () => {
  it(`uses the last image by default and respects explicit versions`, () => {
    expect(imageSources([first, last], [])).toStrictEqual([last.url]);
    expect(imageSources([first, last], [{ artifactId: first.id }])).toStrictEqual([first.url]);
    expect(imageSources([last], [{ dataUrl: first.url }])).toStrictEqual([first.url]);
  });

  it(`never silently substitutes the latest image for a missing or unsupported source`, () => {
    expect(() => imageSources([last], [{ artifactId: first.id }])).toThrow(tUi(`sourceUnavailable`));
    expect(() => imageSources([last], [{ dataUrl: `data:image/gif;base64,abcd` }])).toThrow(tUi(`jpegPngWebp`));
  });
});
