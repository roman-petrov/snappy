import { AiModelChoice, type ModelLocale } from "@snappy/ai/model";
import { Language } from "@snappy/ui";
import { Check, Search, X } from "lucide-react";

import type { useSettingsModelsListState } from "./SettingsModelsList.state";

import { t } from "../../../core";
import { SettingsCard } from "./SettingsCard";
import { SettingsCards } from "./SettingsCards";
import { SettingsModelRow } from "./SettingsModelRow";
import styles from "./SettingsModelRow.module.scss";

export type SettingsModelsListViewProps = ReturnType<typeof useSettingsModelsListState>;

const localeOf = (): ModelLocale => (Language.locale() === `en` ? `en` : `ru`);

const errorText = (
  error: { code: `lastChat` | `save` | `unknown`; replacementId?: string },
  purpose: SettingsModelsListViewProps[`purpose`],
) => {
  if (error.code === `lastChat`) {
    if (error.replacementId === undefined) {
      return t(`settings.models.availability.lastChat`);
    }
    const replacement = AiModelChoice.candidates(purpose).find(item => item.name === error.replacementId);

    return replacement === undefined
      ? t(`settings.models.availability.lastChat`)
      : t(`settings.models.availability.lastChatReplace`, { name: AiModelChoice.title(replacement, localeOf()) });
  }
  if (error.code === `unknown`) {
    return t(`settings.models.availability.unknown`);
  }

  return t(`settings.models.availability.saveFailed`);
};

export const SettingsModelsListView = ({
  enabledOnly,
  groups,
  loading,
  purpose,
  query,
  reset,
  setEnabledOnly,
  setQuery,
  toggle,
}: SettingsModelsListViewProps) => (
  <>
    <div className={styles.tools} data-catalog="">
      <div className={styles.search}>
        <Search aria-hidden size={16} />
        <input
          aria-label={t(`settings.models.catalog.search`)}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => (event.key === `Escape` ? setQuery(``) : undefined)}
          placeholder={t(`settings.models.catalog.search`)}
          type="text"
          value={query}
        />
        {query === `` ? undefined : (
          <button aria-label={t(`settings.models.catalog.reset`)} onClick={() => setQuery(``)} type="button">
            <X size={16} />
          </button>
        )}
      </div>
      <button
        aria-pressed={enabledOnly}
        className={styles.filter}
        onClick={() => setEnabledOnly(!enabledOnly)}
        type="button"
      >
        <span>{enabledOnly ? <Check size={13} strokeWidth={3} /> : undefined}</span>
        {t(`settings.models.catalog.enabled`)}
      </button>
    </div>
    {groups.length === 0 && !loading ? (
      <div className={styles.empty}>
        <output>{t(`settings.models.catalog.empty`)}</output>
        <button onClick={reset} type="button">
          {t(`settings.models.catalog.reset`)}
        </button>
      </div>
    ) : undefined}
    <SettingsCards>
      {groups.map(group => (
        <SettingsCard key={group.cost} title={t(`settings.models.cost.${group.cost}`)}>
          {group.rows.map(row => (
            <SettingsModelRow
              description={row.description}
              disabled={loading || row.pending}
              enabled={row.enabled}
              error={row.error === undefined ? undefined : errorText(row.error, purpose)}
              key={row.id}
              onToggle={() => toggle(row.id)}
              title={row.title}
            />
          ))}
        </SettingsCard>
      ))}
    </SettingsCards>
  </>
);
