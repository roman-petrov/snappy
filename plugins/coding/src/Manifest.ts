import { defineManifest } from "@snappy/sdk/contract";

export const manifest = defineManifest({
  description: `Работа с локальными проектами: изменения, проверки и независимое ревью`,
  examples: [`Помоги разобраться с проектом`, `Внеси изменение и проверь сборку`],
  id: `coding`,
  locales: {
    en: {
      description: `Local projects, file changes, checks, and independent review`,
      examples: [`Help me understand this project`, `Make a change and verify the build`],
      name: `Projects and code`,
      placeholder: `Describe a change for the project…`,
    },
  },
  name: `Проекты и код`,
  placeholder: `Опишите изменение в проекте…`,
  steps: [
    { id: `plan`, title: `План` },
    { id: `work`, title: `Разработка` },
    { id: `review`, title: `Проверка` },
    { id: `done`, title: `Готово` },
  ],
});
