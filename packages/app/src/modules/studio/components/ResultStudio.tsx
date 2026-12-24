/* eslint-disable @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unnecessary-condition, functional/immutable-data, functional/no-expression-statements, functional/no-loop-statements, functional/no-try-statements, no-await-in-loop, no-void, regexp/no-super-linear-move, unicorn/try-complexity */
import { _ } from "@snappy/core";
import { Button, Chip, Icon, Spinner } from "@snappy/ui";
import { Download, FileArchive } from "lucide-react";
import { useMemo, useState } from "react";

import type { StudioAsset } from "../core/types";

import { downloadBlob, rasterizeAsset } from "../core/export";
import { zipBlob } from "../core/zip";
import styles from "./ResultStudio.module.scss";

export type ResultStudioProps = { asset: StudioAsset };

type ExportFormat = `jpeg` | `png` | `svg` | `webp`;

const formatOptions: readonly { id: ExportFormat; label: string }[] = [
  { id: `png`, label: `PNG` },
  { id: `jpeg`, label: `JPG` },
  { id: `webp`, label: `WebP` },
];

const backgroundOptions: readonly { color: string; label: string; transparent?: boolean }[] = [
  { color: `transparent`, label: `Прозрачный`, transparent: true },
  { color: `#ffffff`, label: `Белый` },
  { color: `#f5efe6`, label: `Тёплый` },
  { color: `#0f172a`, label: `Тёмный` },
];

const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const fileBase = (asset: StudioAsset) => {
  const raw = `${asset.label}-${asset.id}`
    .toLocaleLowerCase(`ru-RU`)
    .replaceAll(/[^\p{L}\p{N}]+/gu, `-`)
    .replaceAll(/^-+|-+$/gu, ``);

  return raw === `` ? `snappy-asset` : raw.slice(0, 48);
};

const extOf = (format: ExportFormat) => (format === `jpeg` ? `jpg` : format);
const bytesOf = (text: string) => new TextEncoder().encode(text);

const uniqueNumbers = (values: readonly (number | undefined)[]) => [
  ...new Set(values.filter((value): value is number => value !== undefined && Number.isFinite(value) && value >= 16)),
];

export const ResultStudio = ({ asset }: ResultStudioProps) => {
  const hasSvg = asset.svg !== undefined && asset.svg.trim() !== ``;
  const [format, setFormat] = useState<ExportFormat>(`png`);
  const [width, setWidth] = useState<number | undefined>(undefined);
  const [background, setBackground] = useState<string>(asset.kind === `svg` ? `transparent` : `transparent`);
  const [busy, setBusy] = useState<`one` | `package` | undefined>(undefined);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  const sizes = useMemo(() => {
    const base = asset.width ?? 1024;
    const presets = base <= 512 ? [64, 128, 256, 512, 1024] : [512, 1024, 2048, 4096];

    return uniqueNumbers([undefined, ...presets, base]);
  }, [asset.width]);

  const previewSrc = hasSvg && asset.svg !== undefined ? svgUrl(asset.svg) : (asset.src ?? ``);
  const effectiveBackground = format === `jpeg` && background === `transparent` ? `#ffffff` : background;
  const effectiveRasterBackground = effectiveBackground === `transparent` ? undefined : effectiveBackground;
  const isSvg = format === `svg`;

  const chooseFormat = (next: ExportFormat) => {
    setFormat(next);
    setError(undefined);
    if (next === `jpeg` && background === `transparent`) {
      setBackground(`#ffffff`);
    }
    if (next === `svg`) {
      setBackground(`transparent`);
    }
  };

  const downloadOne = async () => {
    if (busy !== undefined) {
      return;
    }
    setBusy(`one`);
    setError(undefined);
    setStatus(undefined);
    try {
      const base = fileBase(asset);
      if (format === `svg`) {
        if (asset.svg === undefined) {
          throw new Error(`SVG недоступен для этого изображения`);
        }
        downloadBlob(`${base}.svg`, new Blob([asset.svg], { type: `image/svg+xml` }));
      } else {
        const blob = await rasterizeAsset(
          { src: asset.src, svg: asset.svg },
          {
            ...(effectiveRasterBackground === undefined
              ? { background: format === `jpeg` ? `#ffffff` : `transparent` }
              : { background: effectiveRasterBackground }),
            format,
            quality: 0.92,
            ...(width === undefined ? {} : { width }),
          },
        );
        downloadBlob(`${base}.${extOf(format)}`, blob);
      }
      setStatus(`Файл ${base}.${extOf(format)} скачан`);
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : `Не удалось подготовить файл`);
    } finally {
      setBusy(undefined);
    }
  };

  const downloadPackage = async () => {
    if (busy !== undefined) {
      return;
    }
    setBusy(`package`);
    setError(undefined);
    setStatus(undefined);
    try {
      const base = fileBase(asset);
      const files: { data: Uint8Array; name: string }[] = [];
      if (asset.svg !== undefined) {
        files.push({ data: bytesOf(asset.svg), name: `${base}.svg` });
      }
      const source = { src: asset.src, svg: asset.svg };
      for (const packageWidth of uniqueNumbers([1024, 512])) {
        // Sequential export keeps memory low and gives a predictable archive order.
        const png = await rasterizeAsset(source, {
          ...(effectiveRasterBackground === undefined ? {} : { background: effectiveRasterBackground }),
          format: `png`,
          width: packageWidth,
        });
        files.push({ data: new Uint8Array(await png.arrayBuffer()), name: `${base}-${packageWidth}.png` });
      }
      const jpeg = await rasterizeAsset(source, {
        background: effectiveRasterBackground ?? `#ffffff`,
        format: `jpeg`,
        quality: 0.9,
        width: 1024,
      });
      files.push({ data: new Uint8Array(await jpeg.arrayBuffer()), name: `${base}-1024.jpg` });
      const webp = await rasterizeAsset(source, {
        ...(effectiveRasterBackground === undefined ? {} : { background: effectiveRasterBackground }),
        format: `webp`,
        quality: 0.9,
        width: 1024,
      });
      files.push({ data: new Uint8Array(await webp.arrayBuffer()), name: `${base}-1024.webp` });
      downloadBlob(`${base}-package.zip`, zipBlob(files));
      setStatus(`Пакет ${base}-package.zip скачан: SVG, PNG 512/1024, JPG и WebP`);
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : `Не удалось собрать пакет`);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <section className={styles.root}>
      <div className={styles.header}>
        <div>
          <div className={styles.eyebrow}>Result Studio</div>
          <div className={styles.title}>Экспорт результата</div>
        </div>
        <span className={styles.meta}>{asset.label}</span>
      </div>

      <div className={styles.body}>
        <div className={_.cn(styles.preview, background === `transparent` && styles.previewChecker)}>
          {previewSrc === `` ? (
            <span className={styles.previewEmpty}>Нет превью</span>
          ) : (
            <img
              alt={asset.label}
              className={styles.previewImage}
              src={previewSrc}
              style={{ background: format === `jpeg` ? effectiveBackground : undefined }}
            />
          )}
        </div>

        <div className={styles.controls}>
          <div className={styles.group}>
            <span className={styles.label}>Формат</span>
            <div className={styles.chips}>
              {hasSvg && (
                <Chip
                  color={format === `svg` ? `accent` : `soft`}
                  onClick={() => chooseFormat(`svg`)}
                  text="SVG"
                  tip="Векторный оригинал"
                />
              )}
              {formatOptions.map(option => (
                <Chip
                  color={format === option.id ? `accent` : `soft`}
                  key={option.id}
                  onClick={() => chooseFormat(option.id)}
                  text={option.label}
                  tip={`Скачать в ${option.label}`}
                />
              ))}
            </div>
          </div>

          {!isSvg && (
            <div className={styles.group}>
              <span className={styles.label}>Размер</span>
              <div className={styles.chips}>
                {sizes.map(size => (
                  <Chip
                    color={width === size ? `accent` : `soft`}
                    key={size === undefined ? `auto` : String(size)}
                    onClick={() => setWidth(size)}
                    text={
                      size === undefined
                        ? `Оригинал${asset.width === undefined ? `` : ` · ${asset.width}px`}`
                        : `${size} px`
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {!isSvg && (
            <div className={styles.group}>
              <span className={styles.label}>Фон</span>
              <div className={styles.chips}>
                {backgroundOptions.map(option => {
                  const disabled = format === `jpeg` && option.transparent === true;

                  return (
                    <Chip
                      color={background === option.color ? `accent` : `soft`}
                      disabled={disabled}
                      key={option.color}
                      left={
                        <span
                          className={_.cn(styles.swatch, option.transparent === true && styles.swatchChecker)}
                          style={option.transparent === true ? undefined : { background: option.color }}
                        />
                      }
                      onClick={() => {
                        if (!disabled) {
                          setBackground(option.color);
                        }
                      }}
                      text={option.label}
                      tip={disabled ? `JPG не поддерживает прозрачность` : undefined}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <div className={styles.actions}>
            <Button
              disabled={busy !== undefined}
              icon={Download}
              onClick={() => void downloadOne()}
              text={busy === `one` ? `Готовлю…` : `Скачать ${extOf(format).toUpperCase()}`}
              type="primary"
            />
            <Button
              disabled={busy !== undefined}
              icon={FileArchive}
              onClick={() => void downloadPackage()}
              text={busy === `package` ? `Собираю пакет…` : `Скачать пакет`}
            />
          </div>
          {busy !== undefined && (
            <div className={styles.busy}>
              <Spinner size="sm" />
              <span>Рендерю форматы в браузере…</span>
            </div>
          )}
          {status !== undefined && <div className={styles.status}>{status}</div>}
          {error !== undefined && (
            <div className={styles.error}>
              <Icon icon={Download} size="sm" />
              <span>{error}</span>
            </div>
          )}
          <div className={styles.hint}>
            Пакет содержит SVG (если есть), PNG 512/1024, JPG и WebP. Всё считается локально в браузере.
          </div>
        </div>
      </div>
    </section>
  );
};
