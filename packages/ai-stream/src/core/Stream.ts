/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
import type { CodePiece, HtmlPiece, ListItem, ListPiece, Piece, TablePiece } from "./Types";

export type AnnotatedBody = readonly AnnotatedLeaf[];

export type AnnotatedCodeLeaf = {
  closed: boolean;
  html: string;
  kind: `code`;
  lang: string | undefined;
  source: string;
};

export type AnnotatedDocument = readonly AnnotatedTopPiece[];

export type AnnotatedHtmlLeaf = { html: string; kind: `html` };

export type AnnotatedLeaf = AnnotatedCodeLeaf | AnnotatedHtmlLeaf;

export type AnnotatedList = { items: readonly AnnotatedListItem[]; kind: `ordered` | `unordered` };

export type AnnotatedListItem = { body: AnnotatedBody; children?: AnnotatedList };

export type AnnotatedTable = { rows: readonly AnnotatedTableRow[] };

export type AnnotatedTableCell = { body: AnnotatedBody };

export type AnnotatedTableRow = readonly AnnotatedTableCell[];

export type AnnotatedTopPiece =
  | AnnotatedCodeLeaf
  | AnnotatedHtmlLeaf
  | { list: AnnotatedList; type: `list` }
  | { table: AnnotatedTable; type: `table` };

type NonHtmlPiece = Exclude<Piece, HtmlPiece>;

const codeLeaf = (piece: CodePiece): AnnotatedCodeLeaf => ({
  closed: piece.closed,
  html: piece.html,
  kind: `code`,
  lang: piece.lang,
  source: piece.source,
});

const scanHtml = <TLeaf extends AnnotatedHtmlLeaf>(
  list: readonly Piece[],
  sink: (leaf: TLeaf) => void,
  leaf: (html: string) => TLeaf,
  onOther: (piece: NonHtmlPiece, flush: () => void) => void,
) => {
  let htmlRun = ``;

  const flush = () => {
    if (htmlRun !== ``) {
      sink(leaf(htmlRun));
      htmlRun = ``;
    }
  };

  for (const piece of list) {
    if (piece.type === `html`) {
      htmlRun += piece.html;
    } else {
      onOther(piece, flush);
    }
  }

  flush();
};

const documentBody = (list: readonly Piece[]): AnnotatedBody => {
  const leaves: AnnotatedLeaf[] = [];

  scanHtml(
    list,
    (entry: AnnotatedLeaf) => leaves.push(entry),
    html => ({ html, kind: `html` }),
    (piece, flush) => {
      if (piece.type === `code`) {
        flush();
        leaves.push(codeLeaf(piece));
      }
    },
  );

  return leaves;
};

const documentList = (piece: ListPiece): AnnotatedList => {
  const item = (entry: ListItem): AnnotatedListItem => {
    const children = entry.children === undefined ? undefined : documentList(entry.children);

    return children === undefined ? { body: documentBody(entry.body) } : { body: documentBody(entry.body), children };
  };

  return { items: piece.items.map(item), kind: piece.kind };
};

const documentTable = (piece: TablePiece): AnnotatedTable => ({
  rows: piece.rows.map(row => row.map(cell => ({ body: documentBody(cell) }))),
});

const documentTop = (list: readonly Piece[]): AnnotatedDocument => {
  const topPieces: AnnotatedTopPiece[] = [];

  scanHtml(
    list,
    (entry: AnnotatedTopPiece) => topPieces.push(entry),
    html => ({ html, kind: `html` }),
    (piece, flush) => {
      flush();

      switch (piece.type) {
        case `code`: {
          topPieces.push(codeLeaf(piece));
          break;
        }
        case `list`: {
          topPieces.push({ list: documentList(piece), type: `list` });
          break;
        }
        case `table`: {
          topPieces.push({ table: documentTable(piece), type: `table` });
          break;
        }
        // No default
      }
    },
  );

  return topPieces;
};

const doc = documentTop;
const fenceMinTicks = 3;
const fenceIndent = /^ {0,3}/u;

const fenceLine = (line: string) => {
  const indent = fenceIndent.exec(line)?.[0]?.length ?? 0;
  const body = line.slice(indent);
  const tick = body.startsWith(`\``) ? `\`` : body.startsWith(`~`) ? `~` : undefined;

  if (tick === undefined) {
    return undefined;
  }

  let length = 0;

  while (body[length] === tick) {
    length += 1;
  }

  return length < fenceMinTicks ? undefined : { info: body.slice(length).trim(), length, tick };
};

type FenceState = { length: number; tick: string };

const nextFenceState = (open: FenceState | undefined, line: string): FenceState | undefined => {
  const fence = fenceLine(line);

  if (fence === undefined) {
    return open;
  }

  if (open === undefined) {
    return { length: fence.length, tick: fence.tick };
  }

  return fence.tick === open.tick && fence.length >= open.length && fence.info === `` ? undefined : open;
};

const fenceOpen = (source: string) => {
  const scan = (lines: readonly string[], index: number, open: FenceState | undefined): boolean =>
    index >= lines.length ? open !== undefined : scan(lines, index + 1, nextFenceState(open, lines[index] ?? ``));

  return scan(source.split(`\n`), 0, undefined);
};

const apply = (pieces: readonly Piece[], openLastCode = true): Piece[] => {
  let lastCode = -1;

  for (let index = pieces.length - 1; index >= 0; index -= 1) {
    if (pieces[index]?.type === `code`) {
      lastCode = index;
      break;
    }
  }

  return lastCode === -1
    ? [...pieces]
    : pieces.map((piece, index) =>
        index === lastCode && piece.type === `code` && openLastCode ? { ...piece, closed: false } : piece,
      );
};

export const Stream = { apply, doc, fenceOpen };
