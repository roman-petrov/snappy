import { t } from "../../../../core";
import { SettingsModelsBase } from "../../components";

export const SettingsModelsSpeech = () => (
  <SettingsModelsBase purpose="speechRecognition" title={t(`settings.models.speech.title`)} />
);
