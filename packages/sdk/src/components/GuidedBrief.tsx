import { Button, Input } from "@snappy/ui";
import { SlidersHorizontal } from "lucide-react";

import { tUi } from "../Locales";
import styles from "./GuidedBrief.module.scss";
import { type GuidedBriefProps, useGuidedBriefState } from "./GuidedBrief.state";

export const GuidedBrief = (props: GuidedBriefProps) => {
  const { onInsertDraft } = props;
  const { fields, insert, insertDisabled, open, panelId, setField, toggle, values } = useGuidedBriefState(props);

  return onInsertDraft === undefined ? undefined : (
    <div className={styles.brief}>
      <Button
        ariaControls={panelId}
        ariaExpanded={open}
        icon={SlidersHorizontal}
        onClick={toggle}
        text={tUi(`guidedBrief`)}
        type="ghost"
      />
      <div hidden={!open} id={panelId}>
        {open ? (
          <div className={styles.fields}>
            {fields.map(label => (
              <Input
                key={label}
                label={label}
                onChange={value => setField(label, value)}
                onEnter={insert}
                value={values[label] ?? ``}
              />
            ))}
            <Button disabled={insertDisabled} onClick={insert} text={tUi(`addBriefToDraft`)} type="primary" />
          </div>
        ) : undefined}
      </div>
    </div>
  );
};
