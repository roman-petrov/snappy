import type { z } from "zod";

import { Checkbox } from "@snappy/ui";
import { ListChecks } from "lucide-react";

import type { checklist } from "./Results";

import { useChecklistState } from "./Checklist.state";
import { tUi } from "./Locales";
import { ResultHeader } from "./ResultHeader";
import styles from "./ResultLayout.module.scss";
import { ResultProgress } from "./ResultProgress";

export const ChecklistView = ({
  groups,
  nested,
  summary,
  taskId,
  title,
}: z.infer<typeof checklist> & { nested?: boolean; taskId: string }) => {
  const { selected, toggle } = useChecklistState(taskId);

  const stages = groups.map((group, groupIndex) => {
    const firstGroup = groups.findIndex(item => item.title === group.title) === groupIndex;
    const groupId = firstGroup ? [group.title] : [group.title, groupIndex];

    const items = group.items.map((text, itemIndex) => {
      const firstItem = group.items.indexOf(text) === itemIndex;
      const key = JSON.stringify(firstItem ? [...groupId, text] : [...groupId, text, itemIndex]);

      return { checked: selected.includes(key), key, text };
    });

    return { done: items.filter(item => item.checked).length, items, key: JSON.stringify(groupId), title: group.title };
  });

  const total = stages.reduce((sum, stage) => sum + stage.items.length, 0);
  const done = stages.reduce((sum, stage) => sum + stage.done, 0);

  return (
    <section className={styles.result} data-result="plan">
      <ResultHeader
        icon={ListChecks}
        meta={tUi(`stages`, { count: groups.length })}
        nested={nested}
        summary={summary}
        title={title}
      />
      <div className={styles.plan}>
        <ResultProgress label={tUi(`completed`, { done, total })} total={total} value={done} />
        <ol className={styles.stages}>
          {stages.map(stage => (
            <li className={styles.stage} key={stage.key}>
              <div className={styles.stageHeading}>
                <h3>{stage.title}</h3>
                <span
                  aria-label={tUi(`completed`, { done: stage.done, total: stage.items.length })}
                  data-done={stage.done === stage.items.length}
                >
                  {stage.done}/{stage.items.length}
                </span>
              </div>
              <ul className={styles.checks}>
                {stage.items.map(({ checked, key, text }) => (
                  <li data-done={checked} key={key}>
                    <Checkbox checked={checked} onChange={value => toggle(key, value)}>
                      {text}
                    </Checkbox>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};
