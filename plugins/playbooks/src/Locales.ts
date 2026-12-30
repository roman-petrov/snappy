import { createTranslator } from "@snappy/sdk/locales";

const en = {
  audience: `Who is it for?`,
  avoid: `Anything to avoid?`,
  constraints: `Budget or constraints`,
  createPlan: `Make a plan with a checklist`,
  createShortlist: `Create a shortlist`,
  createStudy: `Prepare a lesson and a short quiz`,
  destination: `Destination or goal`,
  duration: `Dates or available time`,
  focus: `What would you like to practice?`,
  level: `Current level`,
  relatedWork: `Related work`,
  topic: `Topic`,
  whatToPick: `What are you choosing?`,
};

const ru: Record<keyof typeof en, string> = {
  audience: `Для кого?`,
  avoid: `Что исключить?`,
  constraints: `Бюджет или ограничения`,
  createPlan: `Составь план и чек-лист`,
  createShortlist: `Подбери варианты`,
  createStudy: `Подготовь урок и вопросы для самопроверки`,
  destination: `Куда или для какой цели?`,
  duration: `Даты или сколько есть времени?`,
  focus: `Что хотите потренировать?`,
  level: `Текущий уровень`,
  relatedWork: `Связанные работы`,
  topic: `Тема`,
  whatToPick: `Что нужно подобрать?`,
};

export const tUi = createTranslator({ en, ru });
