import { defineManifest } from "@snappy/sdk/contract";

export const picks = defineManifest({
  description: `Сравнивает варианты по вашим критериям и объясняет, кому подойдёт каждый.`,
  examples: [`Подбери три фильма на вечер для любителей научной фантастики`],
  id: `picks`,
  locales: {
    en: {
      description: `Compares options against your criteria and explains who each one suits.`,
      examples: [`Find three films for a science fiction movie night`],
      name: `Shortlists`,
      placeholder: `What would you like to choose?`,
    },
  },
  name: `Подборки`,
  placeholder: `Что хотите подобрать?`,
});

export const study = defineManifest({
  description: `Объясняет тему и помогает проверить себя с помощью короткого теста.`,
  examples: [`Объясни вероятность новичку и проверь меня небольшим тестом`],
  id: `study`,
  locales: {
    en: {
      description: `Explains a topic and lets you check your understanding with a short quiz.`,
      examples: [`Teach me the basics of probability and finish with a short quiz`],
      name: `Study`,
      placeholder: `What would you like to learn?`,
    },
  },
  name: `Обучение`,
  placeholder: `Какую тему хотите освоить?`,
});

export const plan = defineManifest({
  description: `Собирает план по этапам, добавляет чек-лист и делегирует отдельные подборки.`,
  examples: [`Составь план поездки в Казань на выходные и список вещей`],
  id: `plan`,
  locales: {
    en: {
      description: `Builds a plan with stages and checklists and delegates separate shortlists.`,
      examples: [`Plan a weekend in Edinburgh and make a packing list`],
      name: `Plans`,
      placeholder: `What do you need to plan?`,
    },
  },
  name: `Планы`,
  placeholder: `Что нужно спланировать?`,
});
