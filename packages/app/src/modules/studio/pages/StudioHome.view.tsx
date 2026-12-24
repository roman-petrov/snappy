/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/no-unnecessary-condition, @typescript-eslint/no-unsafe-type-assertion, functional/no-expression-statements, no-duplicate-imports, no-void */
import { _ } from "@snappy/core";
import { Chip, Icon } from "@snappy/ui";
import { Archive, ArrowRight, Brain, Clock, FolderOpen, Palette, Trash2 } from "lucide-react";

import type { StudioChatSummary, StudioScenario } from "../core/types";
import type { StudioHomeState } from "./StudioHome.state";

import { StudioComposer } from "../components/StudioComposer";
import { formatChatTime, plural } from "../core/helpers";
import { SCENARIO_EMOJI, SCENARIO_LABELS } from "../core/types";
import styles from "./StudioPages.module.scss";

export type StudioHomeViewProps = StudioHomeState;

const PROMPT_CHIPS: readonly { emoji: string; prompt: string }[] = [
  { emoji: `💡`, prompt: `Что выбрать: ноутбук для учёбы до 70 тысяч?` },
  { emoji: `📊`, prompt: `Построй отчёт по продажам за год` },
  { emoji: `💌`, prompt: `Поздравь маму с днём рождения, тепло и без пафоса` },
  { emoji: `🛋️`, prompt: `Переделай гостиную в скандинавском стиле` },
  { emoji: `✏️`, prompt: `Сделай иконку для приложения заметок в стиле flat` },
  { emoji: `◈`, prompt: `Логотип для кофейни «Тёплый угол»` },
];

const recentScenario = (chat: StudioChatSummary) => {
  const scenario = chat.scenario as StudioScenario;

  return { emoji: SCENARIO_EMOJI[scenario] ?? `✨`, label: SCENARIO_LABELS[scenario] ?? `Задача` };
};

export const StudioHomeView = ({
  attachments,
  chats,
  contexts,
  draft,
  error,
  goArchive,
  goContext,
  goMemory,
  handleFilesPicked,
  openChat,
  picking,
  preferences,
  removeAttachment,
  removeChat,
  send,
  setDraft,
  start,
}: StudioHomeViewProps) => {
  const activeContexts = contexts.filter(item => item.enabled).length;

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>Snappy Studio</span>
          <h1 className={styles.heroTitle}>Опишите задачу — соберу готовый результат</h1>
          <p className={styles.heroLead}>
            Вопрос, отчёт, открытка, интерьер, иконка или логотип. Вместо длинных ответов — интерактивный канвас,
            который можно менять и экспортировать.
          </p>
        </div>

        <div className={styles.heroComposer}>
          <StudioComposer
            attachments={attachments}
            busy={picking}
            hint="Фото, CSV или текст — можно прикрепить"
            onChange={setDraft}
            onFilesPicked={files => void handleFilesPicked(files)}
            onRemoveAttachment={removeAttachment}
            onSend={send}
            placeholder="Например: «Сделай логотип для кофейни» или загрузите CSV…"
            value={draft}
          />
        </div>

        <div className={styles.chips}>
          {PROMPT_CHIPS.map(item => (
            <Chip
              color="soft"
              disabled={picking}
              key={item.prompt}
              left={<span>{item.emoji}</span>}
              onClick={() => start(item.prompt)}
              text={item.prompt}
              tip={`Запустить: ${item.prompt}`}
            />
          ))}
        </div>
      </section>

      <div className={styles.contextStrip}>
        <div className={styles.contextInfo}>
          <span className={styles.contextItem}>
            <Icon icon={FolderOpen} size="sm" />
            Контекст: {activeContexts === 0 ? `не добавлен` : `${activeContexts} активно`}
          </span>
          <span className={styles.contextItem}>
            <Icon icon={Brain} size="sm" />
            Память:{` `}
            {preferences.length === 0
              ? `пусто`
              : plural(preferences.length, `предпочтение`, `предпочтения`, `предпочтений`)}
          </span>
        </div>
        <button className={styles.contextLink} onClick={goMemory} type="button">
          Настроить профиль
          <Icon icon={ArrowRight} size="sm" />
        </button>
      </div>

      {error !== undefined && <div className={_.cn(styles.note, styles.noteWarning)}>{error}</div>}

      <div className={styles.quickLinks}>
        <button className={styles.quickLink} onClick={goContext} type="button">
          <span className={styles.quickIcon}>
            <Icon icon={FolderOpen} size="md" />
          </span>
          <span className={styles.quickCopy}>
            <span className={styles.quickTitle}>Контекст</span>
            <span className={styles.quickMeta}>Файлы, бренд и вкусы для всех задач</span>
          </span>
        </button>
        <button className={styles.quickLink} onClick={goMemory} type="button">
          <span className={styles.quickIcon}>
            <Icon icon={Palette} size="md" />
          </span>
          <span className={styles.quickCopy}>
            <span className={styles.quickTitle}>Память и стиль</span>
            <span className={styles.quickMeta}>Предпочтения и манера общения</span>
          </span>
        </button>
        <button className={styles.quickLink} onClick={goArchive} type="button">
          <span className={styles.quickIcon}>
            <Icon icon={Archive} size="md" />
          </span>
          <span className={styles.quickCopy}>
            <span className={styles.quickTitle}>Старые пресеты</span>
            <span className={styles.quickMeta}>Архив Snappy — без миграции</span>
          </span>
        </button>
      </div>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Недавние задачи</h2>
          <span className={styles.sectionMeta}>
            {chats.length === 0 ? `Здесь появятся сохранённые чаты` : `${chats.length} сохранено`}
          </span>
        </div>
        {chats.length === 0 ? (
          <div className={styles.empty}>
            Начните с любого запроса выше. Чат сохранится автоматически — к нему можно вернуться и продолжить
            редактировать результат.
          </div>
        ) : (
          <div className={styles.recentGrid}>
            {chats.map(chat => {
              const meta = recentScenario(chat);

              return (
                <div
                  className={styles.recentCard}
                  key={chat.id}
                  onClick={() => openChat(chat.id)}
                  onKeyDown={event => {
                    if (event.key === `Enter` || event.key === ` `) {
                      event.preventDefault();
                      openChat(chat.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <div className={styles.recentTop}>
                    <span className={styles.recentEmoji}>{meta.emoji}</span>
                    <span className={styles.recentTime}>
                      <Icon icon={Clock} size="sm" />
                      {` `}
                      {formatChatTime(chat.updatedAt)}
                    </span>
                  </div>
                  <div className={styles.recentTitle}>{chat.title || `Новая задача`}</div>
                  <div className={styles.recentPreview}>{chat.preview}</div>
                  <div className={styles.recentFoot}>
                    <span className={styles.badge}>{meta.label}</span>
                    <button
                      aria-label={`Удалить чат ${chat.title}`}
                      className={styles.iconButton}
                      onClick={event => {
                        event.stopPropagation();
                        void removeChat(chat.id);
                      }}
                      type="button"
                    >
                      <Icon icon={Trash2} size="sm" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
