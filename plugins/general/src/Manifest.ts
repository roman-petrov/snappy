import { defineManifest } from "@snappy/sdk/contract";

export const manifest = defineManifest({
  description: `Базовый универсальный агент: текст, поиск, изображения и личные задачи`,
  examples: [
    `Придумай поздравление с днём рождения для коллеги`,
    `Сделай открытку к празднику`,
    `Найди фильмы на вечер`,
    `Помоги разобраться с проектом`,
  ],
  id: `general`,
  locales: {
    en: {
      description: `General-purpose agent for text, search, images, and personal tasks`,
      examples: [
        `Write a birthday message for a coworker`,
        `Make a holiday card`,
        `Find movies for tonight`,
        `Help me understand this project`,
      ],
      name: `General assistant`,
      placeholder: `For example, make a card for Mom or find movies for tonight…`,
    },
  },
  name: `Универсальный помощник`,
  placeholder: `Например: сделай открытку маме или найди фильмы на вечер…`,
  required: true,
});
