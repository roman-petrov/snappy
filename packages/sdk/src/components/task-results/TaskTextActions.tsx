import { Tap } from "@snappy/ui";
import { Copy, Download } from "lucide-react";
import { useState } from "react";

import { tUi } from "../../Locales";
import { safeFileName } from "../TaskViews.helpers";
import styles from "../TaskViews.module.scss";

export const TaskTextActions = ({ text, title }: { text: string; title: string }) => {
  const [feedback, setFeedback] = useState<`copied` | `copy` | `copyManually`>(`copy`);

  const copy = async () =>
    Promise.resolve()
      .then(async () => navigator.clipboard.writeText(text))
      .then(
        () => setFeedback(`copied`),
        () => setFeedback(`copyManually`),
      );

  return (
    <div className={styles.artifactActions}>
      <Tap cn={styles.action} onClick={copy}>
        <Copy aria-hidden size={15} />
        {tUi(feedback)}
      </Tap>
      <a
        className={styles.action}
        download={`${safeFileName(title)}.txt`}
        href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}
      >
        <Download aria-hidden size={15} />
        {tUi(`downloadText`)}
      </a>
    </div>
  );
};
