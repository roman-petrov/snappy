import { Tap } from "@snappy/ui";
import {
  ArrowUp,
  Check,
  FileText,
  FileUp,
  LoaderCircle,
  Mic,
  Paperclip,
  SlidersHorizontal,
  Square,
  X,
} from "lucide-react";

import type { useComposerState } from "./Composer.state";

import { tUi } from "../Locales";
import styles from "./Composer.module.scss";
import { formatSize } from "./ComposerAttachments";
import { ComposerModels } from "./ComposerModels";
import { PaperImage } from "./PaperImage";

const bars = Array.from({ length: 36 }, (_, index) => String(index));

export type ComposerViewProps = ReturnType<typeof useComposerState>;

export const ComposerView = ({
  attachDisabled,
  attachments,
  attachSelectedFiles,
  cancelHold,
  canSend,
  changeDraft,
  chooseFiles,
  controls,
  disabled,
  discardSpeech,
  draft,
  draftPlaceholder,
  dragging,
  dragLeave,
  dragOver,
  dropFiles,
  endComposition,
  endHold,
  extra,
  feedback,
  fieldId,
  fileInputRef,
  handleDraftKey,
  listening,
  micLabel,
  micTitle,
  onStop,
  panel,
  pasteFiles,
  reading,
  recordSeconds,
  recordTime,
  removeAttachment,
  sending,
  sendLabel,
  sendTitle,
  setModelsBusy,
  settingsOpen,
  showStop,
  startComposition,
  startHold,
  statusHint,
  submit,
  textareaRef,
  toggleMic,
  toggleSettings,
  toolbar,
}: ComposerViewProps) => (
  <div
    className={styles.composer}
    data-dragging={dragging ? `true` : `false`}
    data-recording={listening ? `true` : `false`}
    onDragLeave={dragLeave}
    onDragOver={dragOver}
    onDrop={dropFiles}
  >
    {dragging ? (
      <output className={styles.drop}>
        <FileUp aria-hidden size={20} />
        {tUi(`dropToAttach`)}
      </output>
    ) : undefined}
    <form onSubmit={submit}>
      <label className={styles.srOnly} htmlFor={fieldId}>
        {tUi(`promptInput`)}
      </label>
      <input
        aria-hidden
        className={styles.srOnly}
        multiple
        onChange={attachSelectedFiles}
        ref={fileInputRef}
        tabIndex={-1}
        type="file"
      />

      {reading ? <output className={styles.composerHint}>{tUi(`readingFiles`)}</output> : undefined}
      {attachments.length > 0 ? (
        <div className={styles.attachments}>
          {attachments.map(attachment => (
            <span className={styles.attachment} key={attachment.id ?? attachment.name}>
              {attachment.mime.startsWith(`image/`) && attachment.dataUrl !== undefined ? (
                <PaperImage cn={styles.attachmentImage} title={attachment.name} url={attachment.dataUrl} />
              ) : (
                <span className={styles.attachmentIcon}>
                  <FileText aria-hidden size={13} />
                </span>
              )}
              <span className={styles.attachmentName}>{attachment.name}</span>
              <span className={styles.attachmentSize}>{formatSize(attachment.size)}</span>
              <Tap
                ariaLabel={tUi(`removeAttachment`, { title: attachment.name })}
                cn={styles.attachmentRemove}
                disabled={sending}
                onClick={() => removeAttachment(attachment.id)}
              >
                <X size={11} />
              </Tap>
            </span>
          ))}
        </div>
      ) : undefined}

      <textarea
        className={styles.composerInput}
        disabled={disabled}
        id={fieldId}
        onChange={changeDraft}
        onCompositionEnd={endComposition}
        onCompositionStart={startComposition}
        onKeyDown={handleDraftKey}
        onPaste={pasteFiles}
        placeholder={draftPlaceholder}
        readOnly={listening || sending}
        ref={textareaRef}
        rows={1}
        value={draft}
      />

      {extra === undefined ? undefined : <div className={styles.pluginExtra}>{extra}</div>}

      {statusHint === undefined ? undefined : <output className={styles.composerHint}>{statusHint}</output>}
      {feedback === undefined ? undefined : (
        <span className={styles.composerError} role="alert">
          {feedback}
        </span>
      )}

      <div
        className={styles.composerBar}
        data-model-only={controls === undefined && toolbar === undefined && !showStop ? true : undefined}
      >
        <div className={styles.composerTools}>
          <Tap
            ariaLabel={tUi(`attachFiles`)}
            cn={styles.toolButton}
            disabled={attachDisabled}
            onClick={chooseFiles}
            tip={tUi(`attachFiles`)}
          >
            <Paperclip size={17} />
          </Tap>

          {controls === undefined && panel === undefined ? undefined : (
            <Tap
              ariaControls={`${fieldId}-settings`}
              ariaExpanded={settingsOpen}
              ariaLabel={tUi(`openSettings`)}
              cn={styles.toolButton}
              onClick={toggleSettings}
              tip={tUi(`openSettings`)}
            >
              <SlidersHorizontal aria-hidden size={17} />
            </Tap>
          )}
          {toolbar}
        </div>

        {(controls === undefined && panel === undefined) || !settingsOpen ? undefined : (
          <div className={styles.settings} id={`${fieldId}-settings`}>
            {controls}
            {panel === undefined ? undefined : (
              <ComposerModels {...panel} disabled={disabled || panel.disabled === true} onBusyChange={setModelsBusy} />
            )}
          </div>
        )}
        {listening ? (
          <div className={styles.recordingStatus}>
            <Tap ariaLabel={tUi(`cancel`)} cn={styles.recordingCancel} onClick={discardSpeech} tip={tUi(`cancel`)}>
              <X size={18} />
            </Tap>
            <span aria-label={tUi(`recording`, { count: recordSeconds })} role="timer">
              {recordTime}
            </span>
            <span aria-hidden className={styles.recordingWave}>
              {bars.map(bar => (
                <span key={bar} />
              ))}
            </span>
          </div>
        ) : undefined}
        <div className={styles.composerActions}>
          {showStop ? (
            <Tap ariaLabel={tUi(`stopTask`)} cn={styles.stopButton} onClick={onStop} tip={tUi(`stop`)}>
              <Square size={14} />
            </Tap>
          ) : undefined}
          <button
            aria-label={micLabel}
            aria-pressed={listening}
            className={styles.iconButton}
            disabled={disabled || sending}
            onClick={toggleMic}
            onKeyDown={event => (listening && event.key === `Escape` ? discardSpeech() : undefined)}
            onPointerCancel={cancelHold}
            onPointerDown={startHold}
            onPointerUp={endHold}
            title={micTitle}
            type="button"
          >
            {listening ? <Check size={20} /> : <Mic size={18} />}
          </button>
          <Tap ariaLabel={sendLabel} cn={styles.sendButton} disabled={!canSend} submit tip={sendTitle}>
            {sending ? (
              <span className={styles.busy}>
                <LoaderCircle aria-hidden size={17} />
              </span>
            ) : (
              <ArrowUp size={18} />
            )}
          </Tap>
        </div>
      </div>
    </form>
  </div>
);
