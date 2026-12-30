/* eslint-disable functional/no-expression-statements */
import { useId, useState } from "react";

export type GuidedBriefProps = { fields: readonly string[]; onInsertDraft?: (text: string) => void; title: string };

const fieldLimit = 400;

export const useGuidedBriefState = ({ fields, onInsertDraft, title }: GuidedBriefProps) => {
  const panelId = useId();
  const [values, setValues] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);

  const items = fields.flatMap(label => {
    const value = values[label]?.trim() ?? ``;

    return value === `` ? [] : [[label, value].join(` · `)];
  });

  const insert = () => {
    if (items.length === 0) {
      return;
    }
    onInsertDraft?.([title, ...items].join(`\n`));
    setValues({});
    setOpen(false);
  };

  return {
    fields,
    insert,
    insertDisabled: items.length === 0,
    open,
    panelId,
    setField: (label: string, value: string) =>
      setValues(current => ({ ...current, [label]: value.slice(0, fieldLimit) })),
    toggle: () => setOpen(current => !current),
    values,
  };
};
