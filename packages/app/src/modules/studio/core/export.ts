/* eslint-disable @typescript-eslint/no-magic-numbers, functional/immutable-data, functional/no-expression-statements, functional/no-promise-reject, unicorn/filename-case, unicorn/prefer-add-event-listener */
export type RasterFormat = `jpeg` | `png` | `webp`;

export type RasterizeOptions = {
  background?: string;
  format: RasterFormat;
  height?: number;
  quality?: number;
  width?: number;
};

export type RasterSource = { src?: string; svg?: string };

const sourceUrl = (source: RasterSource) => {
  if (source.svg !== undefined && source.svg.trim() !== ``) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source.svg)}`;
  }

  return source.src ?? ``;
};

const mimeOf = (format: RasterFormat) =>
  format === `jpeg` ? `image/jpeg` : format === `webp` ? `image/webp` : `image/png`;

const loadImage = async (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = `async`;
    image.onerror = () => reject(new Error(`Не удалось загрузить изображение для экспорта`));
    image.addEventListener(`load`, () => resolve(image));
    image.src = url;
  });

const canvasToBlob = async (canvas: HTMLCanvasElement, mime: string, quality: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (blob === null) {
          reject(new Error(`Браузер не смог подготовить файл`));

          return;
        }
        resolve(blob);
      },
      mime,
      quality,
    );
  });

export const rasterizeAsset = async (source: RasterSource, options: RasterizeOptions): Promise<Blob> => {
  const url = sourceUrl(source);
  if (url === ``) {
    throw new Error(`Нет изображения для экспорта`);
  }
  const image = await loadImage(url);
  const naturalWidth = image.naturalWidth || image.width || 1024;
  const naturalHeight = image.naturalHeight || image.height || 1024;

  const targetWidth = Math.max(
    1,
    Math.round(
      options.width ??
        (options.height === undefined || naturalHeight === 0
          ? naturalWidth
          : naturalWidth * (options.height / naturalHeight)),
    ),
  );

  const targetHeight = Math.max(
    1,
    Math.round(
      options.height ?? (options.width === undefined ? naturalHeight : naturalHeight * (targetWidth / naturalWidth)),
    ),
  );

  const canvas = document.createElement(`canvas`);
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const context = canvas.getContext(`2d`);
  if (context === null) {
    throw new Error(`Canvas недоступен в этом браузере`);
  }
  const background =
    options.background === `transparent` || options.background === undefined
      ? options.format === `jpeg`
        ? `#ffffff`
        : undefined
      : options.background;
  if (background !== undefined) {
    context.fillStyle = background;
    context.fillRect(0, 0, targetWidth, targetHeight);
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = `high`;
  context.drawImage(image, 0, 0, targetWidth, targetHeight);

  return canvasToBlob(canvas, mimeOf(options.format), options.quality ?? 0.92);
};

export const downloadBlob = (name: string, blob: Blob) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement(`a`);
  anchor.href = url;
  anchor.download = name;
  anchor.rel = `noopener`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const csvBlob = (content: string) => new Blob([content], { type: `text/csv;charset=utf-8` });

export const htmlBlob = (content: string) => new Blob([content], { type: `text/html;charset=utf-8` });
