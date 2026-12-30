// cspell:word инфографику
import { Bilingual, type Locale } from "@snappy/intl";

const examples = {
  "avatar": [
    `Turn my photo into a square avatar with soft lighting and a solid background. Preserve my features.`,
    `Сделай из моего фото квадратный аватар с мягким светом и однотонным фоном. Сохрани черты лица.`,
  ],
  "document": [
    `Transcribe this document photo into editable text, keeping headings and paragraph structure.`,
    `Перенеси текст с фото документа в редактируемый вид. Сохрани заголовки и структуру абзацев.`,
  ],
  "flight-day": [`Draw a paper plane flying over mountains`, `Нарисуй бумажный самолётик над горами`],
  "flight-dusk": [`Keep the plane and add a sunset`, `Оставь самолётик, добавь закат`],
  "flight-night": [`Now show the mountains in moonlight`, `А теперь покажи горы при свете луны`],
  "greeting": [
    `Make a birthday card featuring wildflowers in a paper collage style.`,
    `Нарисуй открытку ко дню рождения с полевыми цветами в технике бумажной аппликации.`,
  ],
  "icons": [
    `Design four matching icons for a notes app. Include search, a folder, a pencil and a bookmark.`,
    `Нарисуй в едином стиле четыре иконки для приложения заметок. Нужны поиск, папка, карандаш и закладка.`,
  ],
  "improve": [
    `Edit my text, preserving my voice. Remove repetition and suggest two headlines.`,
    `Отредактируй мой текст. Сохрани интонацию, убери повторы и предложи два заголовка.`,
  ],
  "infographic": [
    `Make an infographic from my table. Highlight three key changes and label the units.`,
    `Подготовь инфографику по моей таблице. Покажи три ключевых изменения и подпиши единицы измерения.`,
  ],
  "interior": [
    `Suggest a new furniture layout using my room photo. Preserve windows, doors and room dimensions.`,
    `Предложи новую расстановку мебели по фото комнаты. Сохрани окна, двери и размеры помещения.`,
  ],
  "logo": [
    `Design three logo concepts for a seaside coffee shop. Show one in two colors on a light background.`,
    `Придумай три концепции логотипа для небольшой кофейни на берегу моря. Покажи одну из них в двух цветах на светлом фоне.`,
  ],
  "meeting": [
    `Summarize this meeting recording. List decisions, owners and deadlines.`,
    `Составь краткий протокол встречи по записи. Выдели решения, ответственных и сроки.`,
  ],
  "receipt": [
    `Read my receipt. Put items, quantities and prices in a table and check the total.`,
    `Прочитай чек на фото. Выпиши товары, количество и цены в таблицу и проверь итоговую сумму.`,
  ],
  "removeBg": [
    `Remove the background from my photo and keep the subject on a transparent PNG.`,
    `Удали фон с приложенного фото и сохрани объект с прозрачностью в PNG.`,
  ],
  "restore": [
    `Restore this old photo. Remove creases and scratches, preserving the original colors and faces.`,
    `Восстанови старое фото. Убери заломы и царапины, сохрани оригинальные цвета и лица.`,
  ],
  "resume": [
    `Tailor my resume to the job and write a short cover letter using only facts from my resume.`,
    `Адаптируй резюме под вакансию и напиши короткое сопроводительное письмо. Используй только факты из резюме.`,
  ],
} satisfies Record<string, Bilingual>;

export type WorkspaceExampleId = keyof typeof examples;

const valid = (id: null | string): id is WorkspaceExampleId => id !== null && Object.hasOwn(examples, id);
const label = (id: WorkspaceExampleId, locale: Locale) => Bilingual.pick(locale, examples[id]);

const get = (id: null | string, locale: Locale) => {
  if (!valid(id)) {
    return undefined;
  }

  const prompt = label(id, locale);

  return id === `flight-dusk` || id === `flight-night` ? `${label(`flight-day`, locale)}. ${prompt}` : prompt;
};

export const WorkspaceExamples = { get, label, valid };
