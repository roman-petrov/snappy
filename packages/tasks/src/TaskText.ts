import type { AiChatMessage, AiContentPart } from "@snappy/ai";

import type { TaskAttachment } from "./Types";

const firstLineMax = 72;
const bytesPerKb = 1024;
const iso = (value: Date | string) => (value instanceof Date ? value.toISOString() : value);

const firstLine = (value: string, max = firstLineMax) => {
  const line = value.trim().split(/\r?\n/u, 1)[0]?.trim() ?? `Задача`;

  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
};

const isAttachment = (item: unknown): item is TaskAttachment => {
  if (!(item instanceof Object)) {
    return false;
  }

  return `name` in item && typeof item.name === `string` && `mime` in item && typeof item.mime === `string`;
};

const isImageAttachment = (attachment: TaskAttachment) =>
  attachment.mime.startsWith(`image/`) && attachment.dataUrl !== undefined;

const isAudioAttachment = (attachment: TaskAttachment) => attachment.mime.startsWith(`audio/`);
const asAttachments = (value: unknown): TaskAttachment[] => (Array.isArray(value) ? value.filter(isAttachment) : []);

const attachmentText = (attachments: readonly TaskAttachment[], includeImages: boolean) =>
  attachments
    .map(attachment => {
      if (attachment.text !== undefined && attachment.text !== ``) {
        return `[Вложение: ${attachment.name}]\n${attachment.text}`;
      }
      if (isImageAttachment(attachment)) {
        if (includeImages) {
          return ``;
        }
        if (attachment.analysis !== undefined && attachment.analysis !== ``) {
          return `[Изображение: ${attachment.name}]\n${attachment.analysis}`;
        }

        return `[Изображение: ${attachment.name} — выбранная модель не принимает изображения]`;
      }
      if (isAudioAttachment(attachment)) {
        return `[Аудио: ${attachment.name} — расшифровка прикреплённого аудио недоступна]`;
      }

      return `[Вложение: ${attachment.name} (${attachment.mime}, ${Math.max(1, Math.round(attachment.size / bytesPerKb))} КБ)]`;
    })
    .filter(part => part !== ``)
    .join(`\n\n`);

const messageText = (message: { attachments: unknown[]; content: string }, includeImages = false) => {
  const extra = attachmentText(asAttachments(message.attachments), includeImages);

  return extra === `` ? message.content : `${message.content}\n\n${extra}`;
};

const agentMessage = (
  message: { attachments: unknown[]; content: string; role: string },
  supportsImages: boolean,
): AiChatMessage => {
  if (message.role === `assistant`) {
    return { content: message.content, role: `assistant` };
  }
  const attachments = asAttachments(message.attachments);
  const images = supportsImages ? attachments.filter(isImageAttachment) : [];
  if (images.length === 0) {
    return { content: messageText(message, supportsImages), role: `user` };
  }
  const content: AiContentPart[] = [
    { text: messageText(message, true), type: `text` },
    ...images.flatMap(attachment =>
      attachment.dataUrl === undefined ? [] : [{ type: `image` as const, url: attachment.dataUrl }],
    ),
  ];

  return { content, role: `user` };
};

const textOfLastAssistant = (messages: readonly { content: unknown; role: string }[]) => {
  const assistant = messages.findLast(message => message.role === `assistant` && typeof message.content === `string`);
  if (assistant === undefined || typeof assistant.content !== `string`) {
    return ``;
  }

  return assistant.content.trim();
};

const answerText = (answer: Record<string, unknown>) => {
  const value = answer[`answer`] ?? answer[`text`] ?? answer[`value`];

  return typeof value === `string` && value.trim() !== `` ? value.trim() : JSON.stringify(answer);
};

const imageMime = (bytes: Uint8Array) => {
  const signatureBytes = 12;
  const signature = Buffer.from(bytes.subarray(0, signatureBytes));
  if (signature.toString(`hex`).startsWith(`ffd8ff`)) {
    return `image/jpeg`;
  }
  if (signature.toString(`ascii`, 8) === `WEBP`) {
    return `image/webp`;
  }

  return `image/png`;
};

const sourceImage = (url: string, index: number) => {
  const prefix = /^data:image\/(?:jpeg|png|webp);base64,/u.exec(url)?.[0];
  if (prefix === undefined) {
    throw new Error(`Для редактирования нужен файл PNG, JPEG или WebP`);
  }
  const bytes = Uint8Array.fromBase64(url.slice(prefix.length));
  const type = imageMime(bytes);

  return new File([bytes], `source-${index}.${type.slice(`image/`.length)}`, { type });
};

const imageDataUrl = (bytes: Uint8Array, mime: string) =>
  `data:${mime};base64,${Buffer.from(bytes).toString(`base64`)}`;

export const TaskText = {
  agentMessage,
  answerText,
  firstLine,
  imageDataUrl,
  imageMime,
  isAudioAttachment,
  isImageAttachment,
  iso,
  sourceImage,
  textOfLastAssistant,
};
