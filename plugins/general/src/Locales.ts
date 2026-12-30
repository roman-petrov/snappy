import { createTranslator } from "@snappy/sdk/locales";

const en = { latestVersion: `Latest version` };
const ru = { latestVersion: `Последняя версия` };

export const tUi = createTranslator({ en, ru });
