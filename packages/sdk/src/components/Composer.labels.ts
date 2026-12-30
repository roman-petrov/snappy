import { tUi } from "../Locales";
import { maxFiles } from "./ComposerAttachments";

export const composerLabels = () => ({
  cannotSend: tUi(`cannotSend`),
  clarify: tUi(`clarify`),
  clarifyEnter: tUi(`clarifyEnter`),
  clarifyOrStop: tUi(`clarifyOrStop`),
  confirmQuestion: tUi(`confirmQuestion`),
  describeFirst: tUi(`describeFirst`),
  describeTask: tUi(`describeTask`),
  filesMax: tUi(`filesMax`, { count: maxFiles }),
  listening: tUi(`listening`),
  sendEnter: tUi(`sendEnter`),
  sendFailed: tUi(`sendFailed`),
  sending: tUi(`sending`),
  sendTask: tUi(`sendTask`),
  stopRecording: tUi(`stopRecording`),
  stopVoice: tUi(`stopVoice`),
  voice: tUi(`voice`),
  voiceUnavailable: tUi(`voiceUnavailable`),
});
