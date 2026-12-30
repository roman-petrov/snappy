/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-try-statements */
import { useEffect, useState } from "react";
import { z } from "zod";

const checks = z.lazy(() => z.array(z.string()));

const savedChecks = (key: string) => {
  const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? `[]`);

  return checks.safeParse(saved).data ?? [];
};

const read = (key: string) => {
  try {
    return savedChecks(key);
  } catch {
    return [];
  }
};

const save = (key: string, selected: readonly string[]) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(selected));
  } catch {
    // Keep checklist state in memory when the browser blocks storage.
  }
};

export const useChecklistState = (taskId: string) => {
  const key = [`snappy`, `checklist`, taskId].join(`:`);
  const [selected, setSelected] = useState(() => read(key));

  useEffect(() => {
    save(key, selected);
  }, [key, selected]);

  return {
    selected,
    toggle: (item: string, checked: boolean) => {
      setSelected(current => (checked ? [...new Set([...current, item])] : current.filter(value => value !== item)));
    },
  };
};
