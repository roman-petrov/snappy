import type { PluginBoardProps } from "@snappy/sdk/contract";

import { heroImageOf } from "@snappy/sdk";
import { Code2 } from "lucide-react";

import styles from "./Client.module.scss";
import { tUi } from "./Locales";

export const CodingBoardView = ({ task }: PluginBoardProps) => {
  const hero = heroImageOf(task);
  const title = task.view.title ?? ``;
  const text = task.view.text ?? ``;

  return (
    <div className={styles.pluginCodingPreview} data-board-cover="">
      {hero === undefined ? (
        <>
          <div className={styles.pluginCodingSteps}>
            <Code2 aria-hidden size={18} />
            <span className={styles.pluginCodingLabel}>{[``, `Готово`].includes(title) ? tUi(`project`) : title}</span>
            {task.steps.length > 0 ? (
              <span className={styles.pluginCodingStep}>
                {task.steps.filter(step => step.status === `done`).length}/{task.steps.length}
              </span>
            ) : undefined}
          </div>
          <span className={styles.pluginCodingText}>
            {[``, `Готово.`].includes(text) ? task.title : text.replaceAll(`**`, ``).replaceAll(`\u0060`, ``)}
          </span>
        </>
      ) : (
        <img alt="" src={hero.url} />
      )}
    </div>
  );
};
