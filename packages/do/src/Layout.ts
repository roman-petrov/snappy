/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable regexp/letter-case */
/* eslint-disable unicorn/escape-case */
/* eslint-disable unicorn/prefer-string-repeat */
// cspell:word grapheme
import { Unicode } from "@snappy/core";

const esc = Unicode.escape;
const reset = `${esc}[0m`;
const panelMargin = `  `;
const panelPadding = 2;
const panelBodyChrome = panelPadding * 2 + 2;
const panelTopChrome = 8;
const minPanelDashes = 4;
const minPanelWidth = 68;
const maxPanelWidth = 96;
const emojiVariationSelectorCode = 0xfe_0f;
const emojiVariationSelector = String.fromCodePoint(emojiVariationSelectorCode);
const segmenter = new Intl.Segmenter(undefined, { granularity: `grapheme` });
const zeroWidth = /^[\p{Cf}\p{Mark}]+$/u;

const wide =
  /[\p{Emoji_Presentation}\u{1100}-\u{115f}\u{2e80}-\u{a4cf}\u{ac00}-\u{d7a3}\u{f900}-\u{faff}\u{fe30}-\u{fe6b}\u{ff00}-\u{ff60}\u{ffe0}-\u{ffe6}]/u;

const ansiSplit = new RegExp(`(${Unicode.ansi.source})`, `gu`);

type PanelOptions = {
  clock: string;
  description: string;
  maxWidth: number;
  rows: readonly string[];
  styles: PanelStyles;
  summary: string;
  title: string;
};

type PanelStyles = { border: TextStyle; clock: TextStyle; description: TextStyle; title: TextStyle };

type TextStyle = (text: string) => string;

const widthOf = (segment: string) => {
  if (zeroWidth.test(segment)) {
    return 0;
  }
  if (segment.includes(emojiVariationSelector) || wide.test(segment)) {
    return 2;
  }

  return 1;
};

const visibleWidth = (text: string) => {
  let total = 0;
  for (const part of text.split(ansiSplit)) {
    if (!part.startsWith(esc)) {
      for (const { segment } of segmenter.segment(part)) {
        total += widthOf(segment);
      }
    }
  }

  return total;
};

const fit = (text: string, maxWidth: number, ellipsis = `…`) => {
  if (maxWidth <= 0) {
    return ``;
  }
  if (visibleWidth(text) <= maxWidth) {
    return text;
  }

  const budget = Math.max(0, maxWidth - visibleWidth(ellipsis));
  let output = ``;
  let used = 0;
  let clipped = false;
  let sawAnsi = false;
  for (const part of text.split(ansiSplit)) {
    if (part.startsWith(esc)) {
      output += part;
      sawAnsi = true;
    } else {
      for (const { segment } of segmenter.segment(part)) {
        const width = widthOf(segment);
        if (used + width > budget) {
          clipped = true;
          break;
        }
        output += segment;
        used += width;
      }
    }

    if (clipped) {
      break;
    }
  }

  return clipped ? `${output}${ellipsis}${sawAnsi ? reset : ``}` : text;
};

const padEnd = (text: string, width: number) => `${text}${` `.repeat(Math.max(0, width - visibleWidth(text)))}`;

const alignTail = (base: string, tail: string, column: number) =>
  tail === `` ? base : `${base}${` `.repeat(Math.max(1, column - visibleWidth(base)))}${tail}`;

const maxWidthOf = (lines: readonly string[]) => {
  let width = 0;
  for (const line of lines) {
    width = Math.max(width, visibleWidth(line));
  }

  return width;
};

const wrap = (text: string, width: number) => {
  const lines: string[] = [];
  let line = ``;
  for (const word of text.split(` `)) {
    if (line === ``) {
      line = word;
    } else if (visibleWidth(`${line} ${word}`) <= width) {
      line = `${line} ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }

  if (line !== ``) {
    lines.push(line);
  }

  return lines;
};

const treeEnd = `└`;
const treeMiddle = `├`;
const treeStart = `┌`;
const treeBar = `│`;

export type TreeConnector = typeof treeEnd | typeof treeMiddle | typeof treeStart;

const treeConnector = (index: number, total: number): TreeConnector => {
  if (total <= 1 || index === total - 1) {
    return treeEnd;
  }
  if (index === 0) {
    return treeStart;
  }

  return treeMiddle;
};

const treeChildPrefix = (prefix: string, connector: TreeConnector) =>
  `${prefix}${connector === treeEnd ? `   ` : `${treeBar}  `}`;

const panel = ({ clock, description, maxWidth, rows, styles, summary, title }: PanelOptions) => {
  const marginWidth = visibleWidth(panelMargin);
  const available = maxWidth - marginWidth * 2;
  const clockWidth = visibleWidth(clock);
  if (available < clockWidth + panelTopChrome + minPanelDashes + 1) {
    return [];
  }

  const outerMax = Math.min(available, maxPanelWidth);
  let rowWidth = 0;
  for (const row of rows) {
    rowWidth = Math.max(rowWidth, visibleWidth(row));
  }

  const needed = Math.max(
    visibleWidth(title) + clockWidth + panelTopChrome + minPanelDashes,
    visibleWidth(description) + panelBodyChrome,
    visibleWidth(summary) + panelBodyChrome,
    rowWidth + panelBodyChrome,
  );

  const outer = Math.min(outerMax, Math.max(Math.min(minPanelWidth, outerMax), needed));
  const contentWidth = Math.max(1, outer - panelBodyChrome);
  const titleBudget = Math.max(1, outer - clockWidth - panelTopChrome - minPanelDashes);
  const shownTitle = fit(title, titleBudget);
  const dashes = Math.max(1, outer - visibleWidth(shownTitle) - clockWidth - panelTopChrome);
  const top = `${panelMargin}${styles.border(`╭─`)} ${styles.title(shownTitle)} ${styles.border(`─`.repeat(dashes))} ${styles.clock(clock)} ${styles.border(`─╮`)}`;
  const divider = `${panelMargin}${styles.border(`├${`─`.repeat(Math.max(0, outer - 2))}┤`)}`;
  const bottom = `${panelMargin}${styles.border(`╰${`─`.repeat(Math.max(0, outer - 2))}╯`)}`;

  const body = (content: string) => {
    const fitted = fit(content, contentWidth);

    return `${panelMargin}${styles.border(`│`)}${` `.repeat(panelPadding)}${padEnd(fitted, contentWidth)}${` `.repeat(panelPadding)}${styles.border(`│`)}`;
  };

  const descriptionLines =
    description === `` ? [] : wrap(description, contentWidth).map(line => body(styles.description(line)));

  const header = descriptionLines.length === 0 ? [body(summary)] : [...descriptionLines, body(``), body(summary)];

  return [top, ...header, divider, ...rows.map(body), bottom];
};

export const Layout = { alignTail, fit, maxWidth: maxWidthOf, panel, treeChildPrefix, treeConnector, visibleWidth };
