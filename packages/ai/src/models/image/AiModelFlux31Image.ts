// cspell:disable
import { AiConstants } from "../../AiConstants";
import { ModelImage } from "../../core-model";

export const AiModelFlux31Image = ModelImage({
  capabilities: { input: [`text`, `image`], output: [`image`] },
  cost: `medium`,
  imageAspectRatios: AiConstants.imageConfigPreset.gemini.aspectRatios,
  imageConfigKind: `gemini`,
  imageResolutions: AiConstants.imageConfigPreset.gemini.resolutions,
  imageSizes: AiConstants.imageSizePreset.gemini,
  name: `flux-3-1-image`,
});
