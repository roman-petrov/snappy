// cspell:disable
import { AiConstants } from "../../AiConstants";
import { ModelImage } from "../../core-model";

export const AiModelGeminiNanoBanana3 = ModelImage({
  capabilities: { input: [`text`, `image`], output: [`text`, `image`] },
  cost: `high`,
  imageAspectRatios: AiConstants.imageConfigPreset.geminiFlash.aspectRatios,
  imageConfigKind: `gemini`,
  imageResolutions: AiConstants.imageConfigPreset.gemini.resolutions,
  imageSizes: AiConstants.imageSizePreset.gemini,
  name: `gemini-nano-banana-3`,
});
