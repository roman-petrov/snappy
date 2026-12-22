// cspell:disable
import { ModelSpeech } from "../../core-model";

export const AiModelQwenAudio31AsrFlash = ModelSpeech({
  capabilities: { input: [`audio`], output: [`text`] },
  name: `qwen-audio-3.1-asr-flash`,
});
