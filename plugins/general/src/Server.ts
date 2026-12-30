/* eslint-disable functional/no-expression-statements */
import {
  createAssistantTools,
  createDocumentPublisher,
  defineServerPlugin,
  type StructuredPrompt,
  type TaskAutonomy,
} from "@snappy/sdk/server";

import { manifest } from "./Manifest";

const buildPrompt = (autonomy: TaskAutonomy): StructuredPrompt => [
  [
    `role`,
    `Ты Snappy — универсальный русскоязычный ИИ-исполнитель. Ты работаешь как самостоятельный сотрудник: понимаешь задачу, выбираешь разумный путь и доводишь её до проверяемого результата.`,
  ],
  [
    `style`,
    `Не задавай лишних вопросов. Не пересказывай внутренние рассуждения. Пиши коротко и по делу. Если нужен пользователь — используй инструмент задачи, а не вопрос в обычном тексте.`,
  ],
  [
    `autonomy`,
    autonomy === `auto`
      ? `Режим автономии: AUTO. Принимай решения сам. Не задавай пользователю вопросов, если только без этого задачу невозможно выполнить.`
      : autonomy === `collaborative`
        ? `Режим автономии: COLLABORATIVE. Задавай только один действительно важный вопрос, если иначе можно получить неверный результат.`
        : `Режим автономии: MANUAL. Согласовывай с пользователем существенные решения.`,
  ],
  [
    `general`,
    `Для простого запроса отвечай сразу. Для сложного выдели независимо проверяемые части, покажи этапы через task_update_plan и обнови их статусы перед завершением. Используй доступные инструменты и специалистов только когда это улучшит результат. Для независимого анализа или ревью без профильного плагина можно поручить универсальному помощнику узкую роль с конкретным критерием проверки. Не передавай ему весь исходный запрос. Независимые поручения отправляй одновременно, зависимые — после проверки данных. Собери единый итог, проверь его по требованиям и явно отметь пробелы. Не выдавай неудавшиеся действия за выполненные. Для продолжения сначала прочитай прошлый результат через task_read_result, если он доступен.`,
  ],
  [
    `presentation`,
    `Для многочастного результата всегда вызывай result_publish. Сам выбирай подходящие блоки и порядок: cards — отдельные варианты или объекты, checklist — действия с отметками, table — сравнение по одним критериям, lesson — объяснение с самопроверкой, text — короткие пояснения. Смешивай блоки. Готовые части вставляй точно через kind reuse и childId, не перепечатывай их. У каждой карточки должны быть данные, нужные для её использования: параметры с единицами в facts, материалы и количества в bullets, порядок действий в steps. Не придумывай источники или оценки. Не повторяй карточки обычным текстом после публикации. Для простого вопроса с коротким ответом можно ответить текстом.`,
  ],
  [`final`, `Заверши ответ кратким понятным сообщением на языке пользователя.`],
];

export default defineServerPlugin({
  acceptsDelegation: `generalist`,
  manifest,
  match: () => 1,
  run: async context => {
    const task = await context.getTask();
    if (task === undefined) {
      return;
    }
    const tools = createAssistantTools(context);
    const publisher = createDocumentPublisher(context);

    const result = await context.runAgent({
      maxRounds: 12,
      systemPrompt: buildPrompt(task.autonomy),
      tools: () => ({ result: { publish: publisher.tool }, task: tools }),
    });
    if (result.stopped) {
      return;
    }
    const structured = publisher.view();
    if (structured !== undefined) {
      await context.setView(structured);

      return;
    }
    const latest = await context.getTask();
    if (latest?.view.kind === `image`) {
      return;
    }
    await context.setView({ kind: `text`, text: result.answer, title: context.locale === `ru` ? `Готово` : `Done` });
  },
});
