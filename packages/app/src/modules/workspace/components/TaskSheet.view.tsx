import { Tap } from "@snappy/ui";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

import type { useTaskSheetState } from "./TaskSheet.state";

import { tUi } from "../../../locales/WorkspaceLocale";
import styles from "../pages/TaskPage.module.scss";

export type TaskSheetViewProps = ReturnType<typeof useTaskSheetState>;

export const TaskSheetView = ({ children, closeRef, label, modal, onClose, onKeyDown }: TaskSheetViewProps) => {
  const content = (
    <>
      <div className={styles.sheetHead}>
        <span className={styles.sheetTitle}>{label}</span>
        <Tap
          ariaLabel={tUi(`closeLabel`, { title: label })}
          buttonRef={closeRef}
          cn={styles.sheetClose}
          onClick={onClose}
        >
          <X aria-hidden size={16} />
        </Tap>
      </div>
      <div className={styles.sheetBody}>{children}</div>
    </>
  );

  return modal ? (
    createPortal(
      <div className={styles.sheetLayer}>
        <Tap ariaHidden cn={styles.sheetScrim} onClick={onClose} tabIndex={-1}>
          {undefined}
        </Tap>
        <dialog aria-label={label} aria-modal="true" className={styles.sheet} onKeyDown={onKeyDown} open>
          {content}
        </dialog>
      </div>,
      document.body,
    )
  ) : (
    <aside aria-label={label} className={styles.sheet}>
      {content}
    </aside>
  );
};
