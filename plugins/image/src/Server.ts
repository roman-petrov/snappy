/* cspell:word обложк юстрац картинк открытк иконк */
/* eslint-disable @typescript-eslint/no-magic-numbers */
/* eslint-disable functional/no-expression-statements */
import { defineServerPlugin } from "@snappy/sdk/server";

import { imageSources } from "./ImageSources";
import { manifest } from "./Manifest";

const imageIntent =
  /^(?:пожалуйста[ ,]+|please )?(?:нарисуй|нарисовать|изобрази|убери фон|(?:обработай|улучши|отретушируй|измени) фото|(?:создай|сделай|сгенерируй) (?:[\p{L}-]+ ){0,2}(?:фото|обложк|аватар|ил{2}юстрац|изображен|картинк|логотип|открытк|постер|иконк)|(?:draw|illustrate|paint)\b|(?:create|generate|make) (?:an? )?(?:avatar|icon|illustration|image|logo|poster)\b)/iu;

const firstLine = (value: string) => {
  const [first] = value.trim().split(/\r?\n/u, 1);
  const line = first?.trim() ?? `Изображение`;

  return line.length > 40 ? `${line.slice(0, 39)}…` : line;
};

export default defineServerPlugin({
  acceptsDelegation: `specialist`,
  handlesImages: true,
  manifest,
  match: input => (imageIntent.test(input.goal.trim()) ? 10 : 0),
  run: async context => {
    const task = await context.getTask();
    if (task === undefined) {
      return;
    }
    const message = task.messages.findLast(item => item.role === `user`);
    const content = message?.content.trim();
    const goal = content === undefined || content === `` ? task.goal : content;
    const sourceUrls = imageSources(task.artifacts, message?.attachments ?? []);
    const askStyle = task.autonomy === `manual` && sourceUrls.length === 0;

    const choice = askStyle
      ? await context.askHuman(`Как оформить изображение?`, [
          `По описанию`,
          `Фотография`,
          `Бумажная аппликация`,
          `Линейный рисунок`,
        ])
      : undefined;

    const answer: unknown = choice === undefined || choice === `` ? undefined : JSON.parse(choice);
    if (answer instanceof Object && `cancelled` in answer && answer.cancelled === true) {
      return;
    }
    const style =
      answer instanceof Object && `answer` in answer && typeof answer.answer === `string` ? answer.answer : undefined;

    const prompt = style !== undefined && style !== `` && style !== `По описанию` ? `${goal}\nСтиль: ${style}` : goal;
    await context.setView({
      detail: prompt,
      kind: `progress`,
      title: sourceUrls.length > 0 ? `Редактирую изображение` : `Создаю изображение`,
    });
    const { url } = await context.generateImage({ prompt, sourceUrls, title: firstLine(prompt) });
    const latest = await context.getTask();
    if (latest?.status === `cancelled` || latest?.status === `paused`) {
      return;
    }
    await context.addMessage(`assistant`, `Изображение готово.`);
    await context.setView({ kind: `image`, text: prompt, title: `Изображение`, url });
  },
});
