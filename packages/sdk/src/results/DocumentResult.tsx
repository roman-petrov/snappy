import type { ReactElement } from "react";
import type { z } from "zod";

import { Layers3 } from "lucide-react";

import type { PluginBoardProps, PluginDetailProps } from "../Contract";

import { ChecklistView } from "./ChecklistView";
import { tUi } from "./Locales";
import { ResultHeader } from "./ResultHeader";
import styles from "./ResultLayout.module.scss";
import { ResultPreview } from "./ResultPreview";
import { documentResult } from "./Results";
import { ShortlistView } from "./ShortlistView";
import { StudyView } from "./StudyView";

type Block = z.infer<typeof documentResult>[`blocks`][number];

const blockTitle = (block: Block) => (`result` in block ? block.result.title : block.title);

const Table = ({ columns, rows, title }: Extract<Block, { kind: `table` }>) => (
  <div className={styles.resultTable}>
    <table>
      <caption>{title}</caption>
      <thead>
        <tr>
          {columns.map(column => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(row => (
          <tr key={JSON.stringify(row)}>
            {row.map((cell, index) =>
              index === 0 ? (
                <th key={columns[index]} scope="row">
                  {cell}
                </th>
              ) : (
                <td key={columns[index]}>{cell}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const DocumentBlock = ({ block, id }: { block: Block; id: string }) => {
  switch (block.kind) {
    case `cards`: {
      return <ShortlistView {...block.result} nested />;
    }
    case `checklist`: {
      return <ChecklistView {...block.result} key={id} nested taskId={id} />;
    }
    case `lesson`: {
      return <StudyView {...block.result} key={JSON.stringify(block.result.questions)} nested />;
    }
    case `table`: {
      return <Table {...block} />;
    }
    case `text`: {
      return (
        <section className={styles.documentText}>
          <h3>{block.title}</h3>
          {block.paragraphs.map(paragraph => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
      );
    }
    default: {
      return undefined;
    }
  }
};

export const DocumentResult = ({ fallback, task }: PluginDetailProps & { fallback: ReactElement }) => {
  const result = task.view.kind === `document` ? documentResult.safeParse(task.view.data).data : undefined;
  if (result === undefined) {
    return fallback;
  }

  return (
    <section className={styles.result}>
      <ResultHeader
        icon={Layers3}
        meta={tUi(`sections`, { count: result.blocks.length })}
        summary={result.summary}
        title={result.title}
      />
      {result.blocks.map((block, index) => {
        const title = blockTitle(block);
        const first = result.blocks.findIndex(item => item.kind === block.kind && blockTitle(item) === title);
        const key = [block.kind, title, ...(index === first ? [] : [index])].join(`:`);

        return <DocumentBlock block={block} id={[task.id, key].join(`:`)} key={key} />;
      })}
    </section>
  );
};

export const DocumentResultPreview = ({ fallback, task, variant }: PluginBoardProps & { fallback: ReactElement }) => {
  const result = task.view.kind === `document` ? documentResult.safeParse(task.view.data).data : undefined;

  return result === undefined ? (
    fallback
  ) : (
    <ResultPreview
      entries={result.blocks.flatMap(block =>
        block.kind === `cards` ? block.result.items.map(item => item.title) : [blockTitle(block)],
      )}
      icon={Layers3}
      kind={task.view.kind}
      label={tUi(`sections`, { count: result.blocks.length })}
      title={result.title}
      variant={variant}
    />
  );
};
