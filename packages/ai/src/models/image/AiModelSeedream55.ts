// cspell:disable
import { AiConstants } from "../../AiConstants";
import { ModelImage } from "../../core-model";

export const AiModelSeedream55 = ModelImage({
  capabilities: { input: [`text`, `image`], output: [`image`] },
  cost: `medium`,
  imageAspectRatios: AiConstants.imageConfigPreset.gemini.aspectRatios,
  imageConfigKind: `gemini`,
  imageResolutions: [`1K`, `2K`],
  imageSizes: AiConstants.imageSizePreset.gemini,
  name: `seedream-5-5`,
});
