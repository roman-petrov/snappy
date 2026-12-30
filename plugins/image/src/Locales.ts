import { createTranslator } from "@snappy/sdk/locales";

const en = {
  imageBrief: `Image brief`,
  imageComposition: `Composition and background`,
  imageFormat: `Format and text to include`,
  imageMood: `Style and palette`,
  imageSubject: `Subject or requested edit`,
  jpegPngWebp: `Choose a JPEG, PNG, or WebP image.`,
  sourceUnavailable: `The source version is unavailable. Choose another image.`,
};

const ru = {
  imageBrief: `Бриф для изображения`,
  imageComposition: `Композиция и фон`,
  imageFormat: `Формат и надпись`,
  imageMood: `Стиль и палитра`,
  imageSubject: `Что изобразить или изменить?`,
  jpegPngWebp: `Выберите изображение JPEG, PNG или WebP.`,
  sourceUnavailable: `Исходная версия недоступна. Выберите другое изображение.`,
};

export const tUi = createTranslator({ en, ru });
