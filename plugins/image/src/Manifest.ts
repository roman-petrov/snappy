import { defineManifest } from "@snappy/sdk/contract";

export const manifest = defineManifest({
  description: `Изображения, открытки, постеры и визуальные материалы`,
  examples: [`Сделай открытку к празднику`, `Нарисуй постер для встречи`],
  id: `image`,
  locales: {
    en: {
      description: `Images, greeting cards, posters, and other visual materials`,
      examples: [`Make a holiday card`, `Design a poster for a meeting`],
      name: `Media and images`,
      placeholder: `Describe an image or card…`,
    },
  },
  name: `Медиа и изображения`,
  placeholder: `Опишите изображение или открытку…`,
});
