/* eslint-disable @typescript-eslint/no-magic-numbers */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
import {
  createProjectTools,
  defineServerPlugin,
  formatChecks,
  type StructuredPrompt,
  type TaskAutonomy,
  Workspace,
  type WorkspaceCheckSummary,
} from "@snappy/sdk/server";
import { stat } from "node:fs/promises";

import { manifest } from "./Manifest";
import { codingResult, parseReview } from "./Report";

const fail = (message: string): never => {
  throw new Error(message);
};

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
    `coding`,
    `Ты работаешь с локальным проектом через инструменты. Сначала изучи структуру, затем внеси минимальные изменения, проверь их и верни краткий отчёт: что изменено, что проверено, какие остались риски. Не выдумывай результаты команд. Если для результата нужна иллюстрация или другой отдельный визуальный результат, делегируй его субагенту через project_delegate и укажи pluginId, например image.`,
  ],
  [`final`, `Заверши ответ кратким понятным сообщением на языке пользователя.`],
];

export default defineServerPlugin({
  manifest,
  match: input => (input.projectId === undefined || input.projectId === `` ? 0 : 100),
  run: async context => {
    const task = await context.getTask();
    if (task === undefined) {
      return;
    }
    await context.setStep(`plan`, `running`);
    const project = context.project ?? fail(`Проект не найден`);
    const { root: rawRoot } = project;
    const root = rawRoot.trim();
    if (
      root === `` ||
      !(await stat(root).then(
        info => info.isDirectory(),
        () => false,
      ))
    ) {
      fail(`Локальная папка проекта недоступна: ${root || `путь не указан`}`);
    }
    const changedFiles = new Set<string>();
    const checks: WorkspaceCheckSummary[] = [];

    const tools = createProjectTools(
      context,
      root,
      path => {
        changedFiles.add(path);
      },
      summary => {
        checks.push(summary);
      },
    );

    await context.setStep(`plan`, `done`);
    await context.setStep(`work`, `running`);
    const result = await context.runAgent({
      maxRounds: 20,
      systemPrompt: buildPrompt(task.autonomy),
      tools: () => ({ project: tools }),
    });
    if (result.stopped) {
      return;
    }
    const running = await context.getTask();
    if (running?.status === `cancelled` || running?.status === `paused`) {
      return;
    }
    const { answer } = result;
    await context.setStep(`work`, `done`);
    await context.setStep(`review`, `running`);
    await context.setView({ kind: `progress`, title: `Ревьюер проверяет изменения` });

    const files = [...changedFiles];
    const reviewFiles = files.slice(0, 12);

    const reviewInput = (
      await Promise.all(
        reviewFiles.map(async file => {
          const content = await Workspace.read(root, file).catch(() => undefined);

          return `--- ${file} ---\n${content === undefined ? `[файл недоступен]` : content.slice(0, 6000)}`;
        }),
      )
    ).join(`\n\n`);

    let reviewText = ``;

    if (reviewFiles.length > 0) {
      const reviewSession = (await context.chatModel()).completions({
        messages: [
          {
            content: `Ты независимый ревьюер изменений в локальном проекте. Проверь риск регрессий, ошибки логики, безопасность и соответствие цели. Не переписывай код полностью. Первая строка строго «Вердикт: принято» или «Вердикт: замечания». Дальше коротко, что проверено и какие риски. Если проверить нельзя — верни пустой ответ.`,
            role: `system`,
          },
          {
            content: `Цель задачи: ${task.goal}\n\nИзменённые файлы:\n${reviewInput}\n\nОтчёт исполнителя:\n${answer}`,
            role: `user`,
          },
        ],
        reasoningEffort: `low`,
      });

      const reviewed = await reviewSession.assistant();
      await context.recordCost(await reviewSession.cost());
      reviewText = reviewed.content.trim();
    }
    const latest = await context.getTask();
    if (latest?.status === `cancelled` || latest?.status === `paused`) {
      return;
    }
    const reviewedAll = files.length === reviewFiles.length;
    const parsed = parseReview(reviewText, files);

    const built = codingResult({
      answer,
      checks: formatChecks(checks),
      files,
      review: reviewedAll || parsed.reviewState !== `pass` ? reviewText : ``,
    });
    await context.addArtifact(built.artifact);
    await context.addMessage(`assistant`, built.notice);
    await context.setStep(`review`, reviewFiles.length === 0 ? `skipped` : `done`);
    await context.setStep(`done`, `done`);
    await context.setView(built.view);
  },
});
