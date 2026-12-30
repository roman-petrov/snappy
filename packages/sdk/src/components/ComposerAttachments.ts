/* eslint-disable @typescript-eslint/no-magic-numbers */
/* eslint-disable functional/no-expression-statements */
import type { TaskAttachment } from "@snappy/tasks";

import { tUi } from "../Locales";

export const maxFiles = 5;
const maxMediaBytes = 4 * 1024 * 1024;
const maxTextBytes = 512 * 1024;
const maxTextChars = 24_000;

const textExtensions =
  /\.(?:bash|bat|c|cfg|cmd|conf|cpp|cs|css|csv|dockerfile|env|go|graphql|h|html?|ini|java|js|json|jsx|kt|kts|less|markdown|md|mjs|php|ps1|py|rb|rs|scss|sh|sql|svelte|swift|toml|ts|tsx|txt|vue|xml|ya?ml|zsh)$/iu;

const isTextFile = (file: File) =>
  file.type.startsWith(`text/`) ||
  [`application/javascript`, `application/json`, `application/xml`].includes(file.type) ||
  textExtensions.test(file.name);

const audioExtensions = /\.(?:aac|flac|m4a|mp3|oga|ogg|opus|wav|webm)$/iu;

const isAudioFile = (file: File) =>
  file.type.startsWith(`audio/`) || (file.type === `` && audioExtensions.test(file.name));

export const formatSize = (bytes: number) => {
  if (bytes < 1024) {
    return tUi(`fileBytes`, { count: bytes });
  }
  if (bytes < 1024 * 1024) {
    return tUi(`fileKb`, { count: Math.max(1, Math.round(bytes / 1024)) });
  }

  return tUi(`fileMb`, { count: (bytes / (1024 * 1024)).toFixed(1) });
};

export const readAttachment = async (file: File): Promise<{ attachment?: TaskAttachment; error?: string }> =>
  new Promise<{ attachment?: TaskAttachment; error?: string }>(resolve => {
    const failed = () => resolve({ error: tUi(`fileReadFailed`, { title: file.name }) });
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const mime = file.type || `application/octet-stream`;
    const audio = isAudioFile(file);
    if (file.type.startsWith(`image/`) || audio) {
      if (file.size > maxMediaBytes) {
        resolve({ error: tUi(`mediaTooLarge`, { title: file.name }) });

        return;
      }
      const reader = new FileReader();
      reader.addEventListener(`load`, () => {
        resolve({
          attachment: {
            dataUrl: typeof reader.result === `string` ? reader.result : undefined,
            id,
            mime: audio && file.type === `` ? `audio/${file.name.split(`.`).at(-1)?.toLowerCase() ?? `unknown`}` : mime,
            name: file.name,
            size: file.size,
          },
        });
      });
      reader.addEventListener(`error`, failed);
      reader.addEventListener(`abort`, failed);
      reader.readAsDataURL(file);

      return;
    }
    if (isTextFile(file)) {
      if (file.size > maxTextBytes) {
        resolve({ error: tUi(`textTooLarge`, { title: file.name }) });

        return;
      }
      void Promise.resolve()
        .then(async () => file.text())
        .then(text => {
          resolve({
            attachment: {
              id,
              mime,
              name: file.name,
              size: file.size,
              text: text.length > maxTextChars ? `${text.slice(0, maxTextChars)}\n…` : text,
            },
          });

          return undefined;
        })
        .catch(failed);

      return;
    }
    resolve({ attachment: { id, mime, name: file.name, size: file.size } });
  }).catch(() => ({ error: tUi(`fileReadFailed`, { title: file.name }) }));
