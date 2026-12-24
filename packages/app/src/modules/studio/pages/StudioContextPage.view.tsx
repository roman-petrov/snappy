/* eslint-disable functional/immutable-data, functional/no-expression-statements, no-duplicate-imports, no-void, react/jsx-child-element-spacing */
import { _ } from "@snappy/core";
import { Button, Chip, Icon, Switch } from "@snappy/ui";
import { Check, ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { useRef } from "react";

import type { StudioContextItem } from "../core/types";
import type { StudioContextPageState } from "./StudioContextPage.state";

import { plural } from "../core/helpers";
import { CONTEXT_KINDS, contextKindMeta } from "./StudioContextPage.state";
import styles from "./StudioPages.module.scss";
import { StudioNotices, StudioPageIntro, StudioSectionHead } from "./StudioShared";

export type StudioContextPageViewProps = StudioContextPageState;

const ContextCard = ({
  cancelEdit,
  editContent,
  editing,
  editTitle,
  item,
  onRemove,
  onSaveEdit,
  onStartEdit,
  onToggle,
  pendingDelete,
  removeContext,
  setEditContent,
  setEditTitle,
  setPendingDelete,
}: {
  cancelEdit: () => void;
  editContent: string;
  editing: boolean;
  editTitle: string;
  item: StudioContextItem;
  onRemove: () => void;
  onSaveEdit: () => void;
  onStartEdit: () => void;
  onToggle: () => void;
  pendingDelete: boolean;
  removeContext: (id: string) => void;
  setEditContent: (value: string) => void;
  setEditTitle: (value: string) => void;
  setPendingDelete: (value: string | undefined) => void;
}) => {
  const meta = contextKindMeta(item.kind);

  return (
    <div className={styles.itemCard}>
      <div className={styles.itemTop}>
        <div className={styles.itemCopy}>
          <span className={styles.itemTitle}>
            {meta.emoji} {item.title}
          </span>
          <span className={styles.itemSub}>
            {meta.label} · {item.enabled ? `применяется` : `выключен`}
          </span>
        </div>
        <div className={styles.pillRow}>
          <span className={styles.itemSub}>{item.enabled ? `Вкл` : `Выкл`}</span>
          <Switch
            checked={item.enabled}
            onChange={() => {
              if (editing) {
                return;
              }
              onToggle();
            }}
            tip={item.enabled ? `Выключить контекст «${item.title}»` : `Включить контекст «${item.title}»`}
          />
        </div>
      </div>

      {editing ? (
        <>
          <div className={styles.fieldGrid}>
            <label className={_.cn(styles.fieldLabel, styles.fieldFull)}>
              Название
              <input
                className={styles.textField}
                onChange={event => setEditTitle(event.target.value)}
                value={editTitle}
              />
            </label>
            <label className={_.cn(styles.fieldLabel, styles.fieldFull)}>
              Содержимое
              <textarea
                className={styles.textarea}
                onChange={event => setEditContent(event.target.value)}
                value={editContent}
              />
            </label>
          </div>
          <div className={styles.pillRow}>
            <Button icon={Check} onClick={onSaveEdit} text="Сохранить" type="primary" />
            <Button onClick={cancelEdit} text="Отмена" />
          </div>
        </>
      ) : (
        <>
          {item.kind === `image` && item.src !== `` && (
            <img alt={item.title} className={styles.itemImage} src={item.src} />
          )}
          <div className={styles.itemContent}>{item.content}</div>
          <div className={styles.itemActions}>
            {pendingDelete ? (
              <>
                <Chip
                  color="error"
                  left={<Icon icon={Trash2} size="sm" />}
                  onClick={() => removeContext(item.id)}
                  text="Удалить?"
                />
                <Chip color="soft" onClick={() => setPendingDelete(undefined)} text="Нет" />
              </>
            ) : (
              <>
                <button className={styles.iconButton} onClick={onStartEdit} title="Редактировать" type="button">
                  <Icon icon={Pencil} size="sm" />
                </button>
                <button
                  className={_.cn(styles.iconButton, styles.danger)}
                  onClick={onRemove}
                  title="Удалить"
                  type="button"
                >
                  <Icon icon={Trash2} size="sm" />
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export const StudioContextPageView = ({
  addContext,
  busy,
  cancelEdit,
  content,
  contexts,
  editContent,
  editingId,
  editTitle,
  error,
  kind,
  note,
  pendingDelete,
  removeContext,
  saveEdit,
  setContent,
  setEditContent,
  setEditTitle,
  setKind,
  setPendingDelete,
  setTitle,
  startEdit,
  title,
  toggleContext,
  uploadImageContext,
  uploading,
}: StudioContextPageViewProps) => {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const active = contexts.filter(item => item.enabled && item.content.trim() !== ``);

  return (
    <div className={styles.pageNarrow}>
      <StudioPageIntro
        eyebrow="Глобальный контекст"
        lead="Файлы, факты о бренде, вкусы и скриншоты. Включённые пункты применяются во всех сценариях — их можно отредактировать, выключить или удалить."
        title="Что Studio знает о вас и проекте"
      />

      <StudioNotices error={error} note={note} />

      <section className={styles.card}>
        <StudioSectionHead
          lead={
            active.length === 0
              ? `Ничего не подключено — задачи решаются без дополнительного контекста.`
              : `${plural(active.length, `элемент`, `элемента`, `элементов`)} влияют на ответы и генерации.`
          }
          title="Применяется сейчас"
        />
        {active.length === 0 ? (
          <div className={styles.empty}>Добавьте текст, бренд, вкусы или изображение ниже.</div>
        ) : (
          <div className={styles.appliedList}>
            {active.map(item => (
              <span className={styles.appliedChip} key={item.id}>
                {contextKindMeta(item.kind).emoji} {item.title}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className={styles.card}>
        <div className={styles.cardHead}>
          <div>
            <h2 className={styles.cardTitle}>Добавить контекст</h2>
            <p className={styles.cardLead}>Текст, факты о бренде, вкусы или изображение-референс.</p>
          </div>
          <Icon color="primary" icon={ImagePlus} size="md" />
        </div>
        <div className={styles.pillRow}>
          {CONTEXT_KINDS.map(item => (
            <Chip
              color={kind === item.id ? `accent` : `soft`}
              key={item.id}
              left={<span>{item.emoji}</span>}
              onClick={() => setKind(item.id)}
              text={item.label}
              tip={item.description}
            />
          ))}
          <input
            accept="image/*"
            aria-label="Загрузить изображение в контекст"
            className={styles.visuallyHidden}
            onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = ``;
              if (file !== undefined) {
                void uploadImageContext(file);
              }
            }}
            ref={imageInputRef}
            tabIndex={-1}
            type="file"
          />
          <Chip
            color="soft"
            disabled={uploading}
            left={<Icon icon={ImagePlus} size="sm" />}
            onClick={() => imageInputRef.current?.click()}
            text={uploading ? `Загружаю…` : `Загрузить изображение`}
            tip="Скриншот, референс или фото"
          />
        </div>
        <div className={styles.fieldGrid}>
          <label className={_.cn(styles.fieldLabel, styles.fieldFull)}>
            Название
            <input
              className={styles.textField}
              onChange={event => setTitle(event.target.value)}
              placeholder={
                kind === `brand`
                  ? `Например: Бренд «Тёплый угол»`
                  : kind === `taste`
                    ? `Например: Визуальные вкусы`
                    : `Например: Обо мне`
              }
              value={title}
            />
          </label>
          <label className={_.cn(styles.fieldLabel, styles.fieldFull)}>
            Содержимое
            <textarea
              className={styles.textarea}
              onChange={event => setContent(event.target.value)}
              placeholder="Опишите, что важно учитывать. Этот текст попадёт в системный контекст задач."
              value={content}
            />
          </label>
        </div>
        <div className={styles.pillRow}>
          <Button
            disabled={busy}
            icon={Plus}
            onClick={() => void addContext()}
            text={busy ? `Сохраняю…` : `Добавить контекст`}
            type="primary"
          />
        </div>
        <div className={styles.note}>
          Изображение описывается один раз и сохраняется как редактируемый текстовый контекст. Сам файл хранится по
          защищённой ссылке и виден только в этом разделе.
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHead}>
          <div>
            <h2 className={styles.cardTitle}>Все материалы</h2>
            <p className={styles.cardLead}>
              {contexts.length === 0
                ? `Пока ничего не добавлено`
                : plural(contexts.length, `элемент`, `элемента`, `элементов`)}
            </p>
          </div>
        </div>
        {contexts.length === 0 ? (
          <div className={styles.empty}>Здесь появятся ваши тексты, бренд-факты и референсы.</div>
        ) : (
          <div className={styles.row}>
            {contexts.map(item => (
              <ContextCard
                cancelEdit={cancelEdit}
                editContent={editContent}
                editing={editingId === item.id}
                editTitle={editTitle}
                item={item}
                key={item.id}
                onRemove={() => setPendingDelete(item.id)}
                onSaveEdit={async () => saveEdit(item)}
                onStartEdit={() => startEdit(item)}
                onToggle={() => void toggleContext(item)}
                pendingDelete={pendingDelete === item.id}
                removeContext={id => void removeContext(id)}
                setEditContent={setEditContent}
                setEditTitle={setEditTitle}
                setPendingDelete={setPendingDelete}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
