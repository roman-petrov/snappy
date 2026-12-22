import { memo, type ReactElement } from "react";

import type { AnnotatedBody, AnnotatedLeaf, AnnotatedList, AnnotatedTable, AnnotatedTopPiece, Theme } from "../core";

import styles from "./AiStreamer.module.scss";
import { StreamHtml } from "./StreamHtml";

export type StreamTopProps = {
  index: number;
  onCodeBusyChange?: (key: string, busy: boolean) => void;
  piece: AnnotatedTopPiece;
  theme: Theme;
};

const StreamTopView = ({ index, onCodeBusyChange, piece, theme }: StreamTopProps) => {
  const { Code, List, ListItemBody, Table, TableCellBody } = theme.components;

  const slot = (leaf: AnnotatedLeaf, key: string): ReactElement => {
    if (leaf.kind === `code`) {
      const onBusyChange = onCodeBusyChange === undefined ? undefined : (busy: boolean) => onCodeBusyChange(key, busy);

      return (
        <Code
          key={key}
          onBusyChange={onBusyChange}
          piece={{ closed: leaf.closed, html: leaf.html, lang: leaf.lang, source: leaf.source, type: `code` }}
        />
      );
    }

    return <StreamHtml cn={styles.chunk} html={leaf.html} key={key} />;
  };

  const body = (pieces: AnnotatedBody, prefix: string): ReactElement[] =>
    pieces.map((leaf, leafIndex) => slot(leaf, `${prefix}:${leafIndex}`));

  const list = (node: AnnotatedList, prefix: string): ReactElement | undefined => {
    const Tag = node.kind === `ordered` ? `ol` : `ul`;

    const items = node.items.flatMap((item, itemIndex) => {
      const content = body(item.body, `${prefix}:b${itemIndex}`);
      const nested = item.children === undefined ? undefined : list(item.children, `${prefix}:n${itemIndex}`);

      if (content.length === 0 && nested === undefined) {
        return [];
      }

      const key = `${prefix}:${itemIndex}`;

      return [
        <li key={key}>
          {content.length === 0 ? undefined : <ListItemBody>{content}</ListItemBody>}
          {nested}
        </li>,
      ];
    });

    return items.length === 0 ? undefined : <Tag>{items}</Tag>;
  };

  const table = (node: AnnotatedTable, prefix: string): ReactElement | undefined => {
    const width = Math.max(0, ...node.rows.map(row => row.length));

    const rows = node.rows.flatMap((row, rowIndex) => {
      const Cell = rowIndex === 0 ? `th` : `td`;

      const filled = row.map((cell, cellIndex) => {
        const content = body(cell.body, `${prefix}:r${rowIndex}:c${cellIndex}`);

        return content.length === 0 ? undefined : content;
      });

      if (filled.every(content => content === undefined)) {
        return [];
      }

      const cells = Array.from({ length: width }, (_unused, cellIndex) => {
        const content = filled[cellIndex];
        const key = `${prefix}:r${rowIndex}:c${cellIndex}`;

        return content === undefined ? (
          <Cell aria-hidden key={`${key}:pad`} />
        ) : (
          <Cell key={key}>
            <TableCellBody>{content}</TableCellBody>
          </Cell>
        );
      });

      const rowKey = `${prefix}:r${rowIndex}`;

      return [<tr key={rowKey}>{cells}</tr>];
    });

    return rows.length === 0 ? undefined : <Table key={prefix} rows={rows} />;
  };

  if (`type` in piece) {
    if (piece.type === `list`) {
      const tree = list(piece.list, `list-${index}`);

      return tree === undefined ? undefined : <List>{tree}</List>;
    }

    return table(piece.table, `table-${index}`);
  }

  return slot(piece, `top-${index}`);
};

export const StreamTop = memo(StreamTopView);
