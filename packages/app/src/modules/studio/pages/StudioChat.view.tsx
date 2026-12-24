/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unnecessary-condition, @typescript-eslint/prefer-optional-chain, no-duplicate-imports, no-void */
import { _ } from "@snappy/core";
import { Button, Chip, Icon, Page, PageChrome, Spinner } from "@snappy/ui";
import { FolderOpen, Sparkles } from "lucide-react";

import type { StudioTurn } from "../core/types";
import type { StudioChatState } from "./StudioChat.state";

import { BalanceTap } from "../../../components";
import { Routes } from "../../../Routes";
import { ResultStudio } from "../components/ResultStudio";
import { StudioCanvas } from "../components/StudioCanvas";
import { StudioComposer } from "../components/StudioComposer";
import { latestReadyExportAsset } from "../core/helpers";
import { SCENARIO_EMOJI, SCENARIO_LABELS } from "../core/types";
import styles from "./StudioPages.module.scss";

export type StudioChatViewProps = StudioChatState;

const START_PROMPTS: readonly { emoji: string; prompt: string }[] = [
  { emoji: `💡`, prompt: `Что выбрать: ноутбук для учёбы до 70 тысяч?` },
  { emoji: `📊`, prompt: `Построй отчёт по продажам за год` },
  { emoji: `💌`, prompt: `Поздравь маму с днём рождения` },
  { emoji: `🛋️`, prompt: `Переделай гостиную в скандинавском стиле` },
  { emoji: `✏️`, prompt: `Сделай иконку для заметок` },
  { emoji: `◈`, prompt: `Логотип для кофейни «Тёплый угол»` },
];

const workingHeading = (turn: StudioTurn) => {
  const heading = turn.blocks.find(block => block.type === `heading`);
  if (heading !== undefined && heading.type === `heading`) {
    return heading;
  }

  return undefined;
};

const TurnView = ({
  busy,
  isLatest,
  onAction,
  onMemory,
  onReportExport,
  onSuggestion,
  onUpload,
  turn,
}: {
  busy: boolean;
  isLatest: boolean;
  onAction: (action: string, value: string) => void;
  onMemory: (suggestion: Parameters<StudioChatState[`handleMemory`]>[1], save: boolean) => void;
  onReportExport: (format: `csv` | `html`) => void;
  onSuggestion: (prompt: string) => void;
  onUpload: (action: string, file: File) => void;
  turn: StudioTurn;
}) => {
  const heading = turn.status === `working` ? workingHeading(turn) : undefined;
  const attachments = turn.attachments ?? [];

  return (
    <article className={styles.turn}>
      {turn.prompt.trim() !== `` || attachments.length > 0 ? (
        <div className={styles.userPrompt}>
          <span className={styles.userRole}>Вы</span>
          <div className={styles.userBody}>
            {turn.prompt.trim() === `` ? undefined : <div className={styles.userText}>{turn.prompt}</div>}
            {attachments.length > 0 && (
              <div className={styles.userFiles}>
                {attachments.map(file => (
                  <span className={styles.userFile} key={file.id}>
                    {file.kind === `image` ? `🖼️` : `📄`} {file.name}
                  </span>
                ))}
              </div>
            )}
            {isLatest && turn.status !== `working` && turn.scenario !== `ask` && turn.scenario !== `memory` ? (
              <span className={styles.itemSub}>
                {SCENARIO_EMOJI[turn.scenario]} {SCENARIO_LABELS[turn.scenario]}
              </span>
            ) : undefined}
          </div>
        </div>
      ) : undefined}

      {turn.status === `working` ? (
        <div className={styles.pendingCard}>
          <span className={styles.pendingOrb}>
            <Spinner size="md" />
          </span>
          <div className={styles.pendingCopy}>
            <div className={styles.pendingTitle}>{heading?.title ?? `Собираю результат…`}</div>
            <div className={styles.pendingText}>{heading?.subtitle ?? `Определяю сценарий и формат канваса`}</div>
          </div>
        </div>
      ) : (
        <div className={styles.canvasCard}>
          <StudioCanvas
            busy={busy && isLatest}
            isLatest={isLatest}
            onAction={onAction}
            onMemory={onMemory}
            onReportExport={onReportExport}
            onSuggestion={onSuggestion}
            onUpload={onUpload}
            turn={turn}
          />
        </div>
      )}
    </article>
  );
};

export const StudioChatView = ({
  attachments,
  busy,
  chatTitle,
  contexts,
  draft,
  error,
  exportReport,
  handleAction,
  handleFilesPicked,
  handleMemory,
  handleSuggestion,
  handleUpload,
  latestTurns,
  loaded,
  picking,
  preferences,
  removeAttachment,
  send,
  setDraft,
  submit,
}: StudioChatViewProps) => {
  const activeContexts = contexts.filter(item => item.enabled && item.content.trim() !== ``);
  const exportAsset = latestReadyExportAsset(latestTurns);
  const latestId = latestTurns.at(-1)?.id;

  return (
    <>
      <Page back fill title={chatTitle} trailing={<BalanceTap />}>
        <div className={styles.chatContent}>
          <div className={styles.chatMeta}>
            <div className={styles.contextInfo}>
              <span className={styles.contextItem}>
                <Icon icon={FolderOpen} size="sm" />
                {activeContexts.length === 0
                  ? `Контекст не подключён`
                  : `Применяется: ${activeContexts
                      .slice(0, 3)
                      .map(item => item.title)
                      .join(`, `)}${activeContexts.length > 3 ? ` +${activeContexts.length - 3}` : ``}`}
              </span>
              {preferences.length > 0 && (
                <span className={styles.contextItem}>
                  <Icon icon={Sparkles} size="sm" />
                  Память: {preferences.length}
                </span>
              )}
            </div>
            <div className={styles.chatMetaLinks}>
              <Chip color="soft" link={Routes.studio.context} text="Контекст" tip="Что применяется в этом чате" />
              <Chip color="soft" link={Routes.studio.memory} text="Память" tip="Предпочтения и стиль общения" />
            </div>
          </div>

          {error !== undefined && <div className={_.cn(styles.note, styles.noteWarning)}>{error}</div>}

          {!loaded && (
            <div className={styles.pendingCard}>
              <span className={styles.pendingOrb}>
                <Spinner size="md" />
              </span>
              <div className={styles.pendingCopy}>
                <div className={styles.pendingTitle}>Открываю чат</div>
                <div className={styles.pendingText}>Загружаю сохранённые канвасы</div>
              </div>
            </div>
          )}

          {loaded && latestTurns.length === 0 && (
            <div className={styles.canvasCard}>
              <div className={styles.pageIntro}>
                <span className={styles.eyebrow}>Новая задача</span>
                <h2 className={styles.pageTitle}>С чего начнём?</h2>
                <p className={styles.pageLead}>
                  Опишите задачу в поле ниже или выберите пример — я сама определю сценарий и соберу канвас. Можно
                  прикрепить фото, CSV или текст.
                </p>
              </div>
              <div className={styles.pillRow}>
                {START_PROMPTS.map(item => (
                  <Chip
                    color="soft"
                    disabled={busy}
                    key={item.prompt}
                    left={<span>{item.emoji}</span>}
                    onClick={() => void submit(item.prompt)}
                    text={item.prompt}
                    tip={`Запустить: ${item.prompt}`}
                  />
                ))}
              </div>
            </div>
          )}

          {latestTurns.map(turn => (
            <TurnView
              busy={busy}
              isLatest={turn.id === latestId}
              key={turn.id}
              onAction={(action, value) => handleAction(turn.id, action, value)}
              onMemory={(suggestion, save) => void handleMemory(turn.id, suggestion, save)}
              onReportExport={format => exportReport(turn.id, format)}
              onSuggestion={handleSuggestion}
              onUpload={(action, file) => handleUpload(turn.id, action, file)}
              turn={turn}
            />
          ))}

          {exportAsset !== undefined && (
            <div className={styles.exportAnchor} id="studio-result-export">
              <ResultStudio asset={exportAsset} />
            </div>
          )}

          {latestTurns.length > 0 && !busy && (
            <div className={styles.pillRow}>
              <Button
                icon={Sparkles}
                onClick={() => handleSuggestion(`Начать новую задачу`)}
                text="Новая задача"
                type="default"
              />
            </div>
          )}
        </div>
      </Page>
      <PageChrome active cn={styles.composerDock}>
        <div className={styles.composerShell}>
          <StudioComposer
            attachments={attachments}
            busy={busy || picking}
            disabled={!loaded}
            hint="Фото, CSV или текст — можно прикрепить"
            onChange={setDraft}
            onFilesPicked={files => void handleFilesPicked(files)}
            onRemoveAttachment={removeAttachment}
            onSend={send}
            placeholder="Продолжите задачу или опишите правку…"
            value={draft}
          />
        </div>
      </PageChrome>
    </>
  );
};
