import type { TaskView } from "@snappy/tasks";

import { tUi } from "../../Locales";
import styles from "../TaskViews.module.scss";

const genericTitles = new Set([
  `Changes`,
  `Done`,
  `Files`,
  `Image`,
  `Preview`,
  `Result`,
  `Terminal`,
  `Video`,
  `Видео`,
  `Готово`,
  `Изменения`,
  `Изображение`,
  `Превью`,
  `Результат`,
  `Терминал`,
  `Файлы`,
]);

export const ViewHeader = ({ view }: { view: TaskView }) => {
  const title = view.title ?? tUi(`result`);
  if (genericTitles.has(title)) {
    return undefined;
  }

  return (
    <div className={styles.header}>
      <span className={styles.title}>{title}</span>
    </div>
  );
};
