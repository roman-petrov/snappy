import type { PluginComposerProps } from "@snappy/sdk/contract";

import { type KeyboardEvent, useState } from "react";

import { tUi } from "./Locales";

export const useProjectComposerControlsState = ({
  onCreateProject,
  onProjectChange,
  projectId,
  projects,
  standalone,
}: PluginComposerProps) => {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState(``);
  const [path, setPath] = useState(``);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [nameTouched, setNameTouched] = useState(false);
  const [pathTouched, setPathTouched] = useState(false);
  const missingName = nameTouched && name.trim() === ``;
  const missingPath = pathTouched && path.trim() === ``;
  const showForm = adding || projects.length === 0;
  const submitDisabled = saving || name.trim() === `` || path.trim() === ``;
  const submitLabel = saving ? tUi(`connecting`) : tUi(`connect`);

  const connect = async () => {
    if (submitDisabled) {
      setNameTouched(true);
      setPathTouched(true);

      return;
    }
    setSaving(true);
    setFormError(undefined);
    try {
      await onCreateProject({ localPath: path.trim(), name: name.trim() });
      setName(``);
      setPath(``);
      setNameTouched(false);
      setPathTouched(false);
      setAdding(false);
    } catch (error: unknown) {
      setFormError(error instanceof Error ? error.message : tUi(`addProjectFailed`));
    } finally {
      setSaving(false);
    }
  };

  const submit = () => {
    connect().catch(() => undefined);
  };

  const submitOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === `Enter` && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  const hideForm = () => {
    setFormError(undefined);
    setNameTouched(false);
    setPathTouched(false);
    setAdding(false);
  };

  const showAddForm = () => {
    setAdding(true);
  };

  const changeProject = (value: string) => {
    onProjectChange(value === `` ? undefined : value);
  };

  return {
    changeProject,
    formError: formError ?? (missingName ? tUi(`enterName`) : missingPath ? tUi(`enterPath`) : undefined),
    hideForm,
    missingName,
    missingPath,
    name,
    path,
    projectId,
    projects,
    saving,
    setName: (value: string) => {
      setFormError(undefined);
      setName(value);
    },
    setPath: (value: string) => {
      setFormError(undefined);
      setPath(value);
    },
    showAddForm,
    showForm,
    standalone,
    submit,
    submitDisabled,
    submitLabel,
    submitOnEnter,
    touchName: () => setNameTouched(true),
    touchPath: () => setPathTouched(true),
  };
};
