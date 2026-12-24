/* eslint-disable @typescript-eslint/no-unsafe-type-assertion, functional/no-expression-statements, no-duplicate-imports, no-void, react/jsx-child-element-spacing */
import { _ } from "@snappy/core";
import { Button, Chip, Icon, Switch } from "@snappy/ui";
import { Brain, Check, Plus, Trash2 } from "lucide-react";

import type { StudioPreference } from "../core/types";
import type { StudioMemoryPageState } from "./StudioMemoryPage.state";

import { plural } from "../core/helpers";
import { MEMORY_CATEGORIES, memoryCategoryMeta, STYLE_OPTIONS } from "./StudioMemoryPage.state";
import styles from "./StudioPages.module.scss";
import { StudioNotices, StudioPageIntro, StudioSectionHead } from "./StudioShared";

export type StudioMemoryPageViewProps = StudioMemoryPageState;

const groupedPreferences = (preferences: readonly StudioPreference[]) => {
  const order = MEMORY_CATEGORIES.map(item => item.id);

  const categories = [
    ...order.filter(id => preferences.some(item => item.category === id)),
    ...new Set(preferences.map(item => item.category).filter(id => !order.includes(id as never))),
  ];

  return categories.map(id => ({
    category: id,
    items: preferences.filter(item => item.category === id),
    meta: memoryCategoryMeta(id),
  }));
};

export const StudioMemoryPageView = ({
  addPreference,
  cancelClear,
  category,
  changeStyle,
  clearAll,
  confirmClear,
  error,
  label,
  note,
  pendingDelete,
  preferences,
  profile,
  removePreference,
  saving,
  setCategory,
  setLabel,
  setPendingDelete,
  setValue,
  toggleLearning,
  value,
}: StudioMemoryPageViewProps) => {
  const groups = groupedPreferences(preferences);

  return (
    <div className={styles.pageNarrow}>
      <StudioPageIntro
        eyebrow="Профиль Studio"
        lead="Здесь только то, что вы подтвердили. Предпочтения помогают подбирать палитры, тон и решения — их можно удалить по одному или очистить все."
        title="Память и стиль общения"
      />

      <StudioNotices error={error} note={note} />

      <section className={styles.card}>
        <StudioSectionHead lead="Одинаково для всех сценариев: вопросов, отчётов и открыток." title="Стиль общения" />
        <div className={styles.styleGrid}>
          {STYLE_OPTIONS.map(option => {
            const active = profile.style === option.id;

            return (
              <button
                className={_.cn(styles.styleOption, active && styles.styleOptionActive)}
                key={option.id}
                onClick={() => void changeStyle(option.id)}
                type="button"
              >
                <span className={styles.styleOptionTitle}>
                  {option.label} {active ? `✓` : ``}
                </span>
                <span className={styles.styleOptionDesc}>{option.description}</span>
              </button>
            );
          })}
        </div>
        <div className={styles.toggleRow}>
          <div className={styles.toggleCopy}>
            <span className={styles.itemTitle}>Предлагать запоминать предпочтения</span>
            <span className={styles.itemSub}>
              Без подтверждения ничего не сохраняется. Уже сохранённое можно удалить ниже.
            </span>
          </div>
          <Switch
            checked={profile.learning}
            onChange={checked => void toggleLearning(checked)}
            tip="Предлагать запоминать предпочтения"
          />
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHead}>
          <div>
            <h2 className={styles.cardTitle}>Сохранённые предпочтения</h2>
            <p className={styles.cardLead}>
              {preferences.length === 0 ? `Пока пусто` : plural(preferences.length, `запись`, `записи`, `записей`)}
            </p>
          </div>
          {preferences.length > 0 && (
            <div className={styles.pillRow}>
              {confirmClear ? (
                <>
                  <Chip
                    color="error"
                    disabled={saving}
                    onClick={() => void clearAll()}
                    text="Да, удалить всё"
                    tip="Очистить всю память"
                  />
                  <Chip color="soft" onClick={cancelClear} text="Отмена" />
                </>
              ) : (
                <Chip
                  color="soft"
                  disabled={saving}
                  left={<Icon icon={Trash2} size="sm" />}
                  onClick={() => void clearAll()}
                  text="Очистить всё"
                  tip="Удалить все предпочтения"
                />
              )}
            </div>
          )}
        </div>

        {groups.length === 0 ? (
          <div className={styles.empty}>
            Добавьте первое предпочтение вручную ниже или подтвердите предложение во время задачи.
          </div>
        ) : (
          groups.map(group => (
            <div className={styles.row} key={group.category}>
              <div className={styles.sectionHead}>
                <span className={styles.itemTitle}>
                  {group.meta.emoji} {group.meta.label}
                </span>
                <span className={styles.itemSub}>{group.items.length}</span>
              </div>
              <div className={styles.memoryGrid}>
                {group.items.map(item => (
                  <div className={styles.itemCard} key={item.id}>
                    <div className={styles.itemCopy}>
                      <span className={styles.itemTitle}>{item.label}</span>
                      <span className={styles.itemContent}>{item.value}</span>
                    </div>
                    <div className={styles.itemActions}>
                      {pendingDelete === item.id ? (
                        <>
                          <Chip
                            color="error"
                            left={<Icon icon={Check} size="sm" />}
                            onClick={() => void removePreference(item.id)}
                            text="Удалить?"
                          />
                          <Chip color="soft" onClick={() => setPendingDelete(undefined)} text="Нет" />
                        </>
                      ) : (
                        <button
                          className={_.cn(styles.iconButton, styles.danger)}
                          onClick={() => setPendingDelete(item.id)}
                          title="Удалить предпочтение"
                          type="button"
                        >
                          <Icon icon={Trash2} size="sm" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      <section className={styles.card}>
        <div className={styles.cardHead}>
          <div>
            <h2 className={styles.cardTitle}>Добавить вручную</h2>
            <p className={styles.cardLead}>Например: «Любимые цвета» → «тёплые, приглушённые».</p>
          </div>
          <Icon color="primary" icon={Brain} size="md" />
        </div>
        <div className={styles.pillRow}>
          {MEMORY_CATEGORIES.map(item => (
            <Chip
              color={category === item.id ? `accent` : `soft`}
              key={item.id}
              left={<span>{item.emoji}</span>}
              onClick={() => setCategory(item.id)}
              text={item.label}
              tip={item.label}
            />
          ))}
        </div>
        <div className={styles.fieldGrid}>
          <label className={styles.fieldLabel}>
            Название
            <input
              className={styles.textField}
              onChange={event => setLabel(event.target.value)}
              placeholder="Например: Любимые цвета"
              value={label}
            />
          </label>
          <label className={styles.fieldLabel}>
            Значение
            <input
              className={styles.textField}
              onChange={event => setValue(event.target.value)}
              onKeyDown={event => {
                if (event.key === `Enter`) {
                  void addPreference();
                }
              }}
              placeholder="Например: тёплые, приглушённые"
              value={value}
            />
          </label>
        </div>
        <div className={styles.pillRow}>
          <Button
            disabled={saving}
            icon={Plus}
            onClick={() => void addPreference()}
            text={saving ? `Сохраняю…` : `Добавить в память`}
            type="primary"
          />
        </div>
      </section>
    </div>
  );
};
