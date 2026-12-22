// cspell:disable
import { AiConstants } from "../../AiConstants";
import { ModelImage } from "../../core-model";

export const AiModelFlux3ImageKlein = ModelImage({
  capabilities: { input: [`text`, `image`], output: [`image`] },
  cost: `low`,
  imageAspectRatios: AiConstants.imageConfigPreset.gemini.aspectRatios,
  imageConfigKind: `gemini`,
  imageResolutions: AiConstants.imageConfigPreset.gemini.resolutions,
  imageSizes: AiConstants.imageSizePreset.gemini,
  name: `flux-3-image-klein`,
});
