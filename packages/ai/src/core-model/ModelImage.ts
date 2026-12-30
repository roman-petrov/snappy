import type {
  AiImageAspectRatio,
  AiImageBytesResult,
  AiImageConfigKind,
  AiImageEditInput,
  AiImageGenerateInput,
  AiImageResolution,
  AiImageSize,
  AiModelCapabilities,
  AiModelCost,
} from "../Types";
import type { AiModelEntry } from "./Entry";

import { AiConstants } from "../AiConstants";
import { ModelEntry } from "./ModelEntry";

export type AiImageModel = CatalogImage & {
  edit: (input: AiImageEditInput) => Promise<AiImageBytesResult>;
  generate: (input: AiImageGenerateInput) => Promise<AiImageBytesResult>;
};

export type CatalogImage = AiModelEntry & {
  defaultImageSize: AiImageSize;
  imageAspectRatios: readonly AiImageAspectRatio[];
  imageConfigKind: AiImageConfigKind;
  imageResolutions: readonly AiImageResolution[];
  imageSizes: readonly AiImageSize[];
  type: `image`;
};

export const ModelImage = (props: {
  capabilities: AiModelCapabilities;
  cost: AiModelCost;
  imageAspectRatios?: readonly AiImageAspectRatio[];
  imageConfigKind?: AiImageConfigKind;
  imageResolutions?: readonly AiImageResolution[];
  imageSizes: readonly AiImageSize[];
  name: string;
}): CatalogImage => ({
  ...ModelEntry.catalog(`image`, props),
  defaultImageSize: props.imageSizes[0] ?? AiConstants.defaults.imageSize,
  imageAspectRatios: props.imageAspectRatios ?? [],
  imageConfigKind: props.imageConfigKind ?? `gpt`,
  imageResolutions: props.imageResolutions ?? [],
  imageSizes: props.imageSizes,
});
