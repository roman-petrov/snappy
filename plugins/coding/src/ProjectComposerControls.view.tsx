import { Select } from "@snappy/sdk/select";
import { FolderOpen, FolderPlus, X } from "lucide-react";

import type { useProjectComposerControlsState } from "./ProjectComposerControls.state";

import styles from "./Client.module.scss";
import { tUi } from "./Locales";

export type ProjectComposerControlsViewProps = ReturnType<typeof useProjectComposerControlsState>;

export const ProjectComposerControlsView = ({
  changeProject,
  formError,
  hideForm,
  missingName,
  missingPath,
  name,
  path,
  projectId,
  projects,
  saving,
  setName,
  setPath,
  showAddForm,
  showForm,
  standalone,
  submit,
  submitDisabled,
  submitLabel,
  submitOnEnter,
  touchName,
  touchPath,
}: ProjectComposerControlsViewProps) => (
  <div className={styles.pluginProjectBar} data-standalone={standalone === true || undefined}>
    {standalone === true ? undefined : (
      <span className={styles.pluginProjectLabel}>
        <FolderOpen aria-hidden size={13} />
        {tUi(`project`)}
      </span>
    )}
    {standalone !== true && projects.length > 0 ? (
      <Select
        ariaLabel={tUi(`project`)}
        cn={styles.pluginProjectSelect}
        groups={[
          {
            options: [
              { id: ``, label: tUi(`chooseProject`) },
              ...projects.map(project => ({ id: project.id, label: project.name })),
            ],
          },
        ]}
        onChange={changeProject}
        placeholder={tUi(`chooseProject`)}
        value={projectId ?? ``}
        variant="field"
      />
    ) : undefined}

    {showForm ? (
      <div className={styles.pluginProjectForm}>
        <input
          aria-invalid={missingName}
          aria-label={tUi(`projectName`)}
          className={styles.pluginProjectInput}
          onBlur={touchName}
          onChange={event => setName(event.target.value)}
          onKeyDown={submitOnEnter}
          placeholder={tUi(`name`)}
          readOnly={saving}
          required
          value={name}
        />
        <input
          aria-invalid={missingPath}
          aria-label={tUi(`folderPath`)}
          className={`${styles.pluginProjectInput} ${styles.pluginProjectPath}`}
          onBlur={touchPath}
          onChange={event => setPath(event.target.value)}
          onKeyDown={submitOnEnter}
          placeholder={tUi(`folderExample`)}
          readOnly={saving}
          required
          value={path}
        />
        <button className={styles.pluginProjectSubmit} disabled={submitDisabled} onClick={submit} type="button">
          {submitLabel}
        </button>
        {projects.length > 0 ? (
          <button
            aria-label={tUi(`hideProjectForm`)}
            className={styles.pluginProjectClose}
            disabled={saving}
            onClick={hideForm}
            type="button"
          >
            <X size={16} />
          </button>
        ) : undefined}
      </div>
    ) : (
      <button className={styles.pluginProjectAdd} onClick={showAddForm} type="button">
        <FolderPlus aria-hidden size={16} />
        {tUi(`addProject`)}
      </button>
    )}
    {formError === undefined ? undefined : (
      <span className={styles.pluginProjectError} role="alert">
        {formError}
      </span>
    )}
  </div>
);
