/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/no-base-to-string, @typescript-eslint/prefer-nullish-coalescing, functional/immutable-data, functional/no-expression-statements, functional/no-loop-statements, functional/no-promise-reject, functional/prefer-tacit, unicorn/filename-case, unicorn/prefer-add-event-listener */
import type { StudioAttachment } from "./types";

const MAX_TEXT = 60_000;

const readDataUrl = async (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Не удалось прочитать файл`));
    reader.addEventListener(`load`, () => resolve(String(reader.result)));
    reader.readAsDataURL(file);
  });

const loadImageElement = async (dataUrl: string) =>
  new Promise<HTMLImageElement | undefined>(resolve => {
    const image = new Image();
    image.onerror = () => resolve(undefined);
    image.addEventListener(`load`, () => resolve(image));
    image.src = dataUrl;
  });

const measureImage = async (dataUrl: string) => {
  const image = await loadImageElement(dataUrl);

  return image === undefined ? undefined : { height: image.naturalHeight, width: image.naturalWidth };
};

export const imageToPngDataUrl = async (dataUrl: string) => {
  if (/^data:image\/png[,;]/u.test(dataUrl)) {
    return dataUrl;
  }
  const image = await loadImageElement(dataUrl);
  if (image === undefined) {
    return dataUrl;
  }
  const canvas = document.createElement(`canvas`);
  canvas.width = image.naturalWidth || image.width || 1;
  canvas.height = image.naturalHeight || image.height || 1;
  const context = canvas.getContext(`2d`);
  if (context === null) {
    return dataUrl;
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL(`image/png`);
};

export const fileToAttachment = async (file: File): Promise<StudioAttachment> => {
  const id = `file-${crypto.randomUUID()}`;
  const mime = file.type || `application/octet-stream`;
  if (mime.startsWith(`image/`)) {
    const dataUrl = await readDataUrl(file);
    const size = await measureImage(dataUrl);

    return {
      // Image previews use the original bytes; persistence converts them to PNG.
      dataUrl,
      id,
      kind: `image`,
      mime,
      name: file.name || `image.png`,
      size: file.size,
      ...(size === undefined ? {} : size),
    };
  }
  const raw = await file.text();
  const text = raw.slice(0, MAX_TEXT);

  return { dataUrl: ``, id, kind: `data`, mime: `text/plain`, name: file.name || `data.csv`, size: file.size, text };
};

export const filesToAttachments = async (files: readonly File[]) => {
  const result: StudioAttachment[] = [];
  for (const file of files) {
    // Sequential reading keeps order stable for multi-select uploads.
    // eslint-disable-next-line no-await-in-loop
    result.push(await fileToAttachment(file));
  }

  return result;
};

export const fileToImageDataUrl = async (file: File) => readDataUrl(file);
