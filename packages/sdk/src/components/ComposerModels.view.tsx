import { Tap } from "@snappy/ui";
import {
  BookOpen,
  Brain,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Eye,
  Globe,
  Image,
  Mic,
  Search,
  Settings2,
  Sparkles,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";

import type { useComposerModelsState } from "./ComposerModels.state";

import { tUi } from "../Locales";
import styles from "./ComposerModels.module.scss";

const purposeIcons = { chat: BookOpen, image: Image, speechRecognition: Mic, vision: Eye, webSearch: Globe };

export type ComposerModelsViewProps = ReturnType<typeof useComposerModelsState>;

export const ComposerModelsView = ({
  atPurpose,
  atQuality,
  atReasoning,
  atRoot,
  back,
  changeQuery,
  close,
  disabled,
  emptySearch,
  error,
  expanded,
  imageQualityLabel,
  levelTitle,
  loading,
  modelsOpen,
  onOpenSettings,
  onPanelCancel,
  onPanelKey,
  openLevel,
  openUp,
  optionGroups,
  panelId,
  panelRef,
  panelStyle,
  parametersOpen,
  parametersSummary,
  pickModel,
  pickQuality,
  pickReasoning,
  purposeEmpty,
  purposeHint,
  purposeNote,
  purposeRows,
  qualityFlashed,
  qualityOptions,
  query,
  reasoningFlashed,
  reasoningLabel,
  reasoningOptions,
  saving,
  scopeText,
  searchRef,
  showParameters,
  showPortal,
  showQuality,
  showReasoning,
  showScrim,
  showSearch,
  toggle,
  toggleModels,
  toggleParameters,
  triggerDetail,
  triggerRef,
}: ComposerModelsViewProps) => {
  const choiceButtons = <Value extends string>(
    options: readonly { hint: string; selected: boolean; title: string; value: Value }[],
    pick: (value: Value) => void,
  ) =>
    options.map(option => (
      <Tap
        ariaPressed={option.selected}
        cn={styles.option}
        disabled={saving}
        key={option.value}
        onClick={() => pick(option.value)}
      >
        <span className={styles.optionCopy}>
          <span className={styles.optionTitle}>{option.title}</span>
          <span className={styles.optionDescription}>{option.hint}</span>
        </span>
        <span className={styles.check}>{option.selected ? <Check size={15} /> : undefined}</span>
      </Tap>
    ));

  return (
    <>
      <button
        aria-controls={expanded ? panelId : undefined}
        aria-expanded={expanded}
        aria-haspopup="dialog"
        aria-label={tUi(`models`)}
        className={styles.trigger}
        disabled={disabled}
        onClick={toggle}
        ref={triggerRef}
        title={triggerDetail}
        type="button"
      >
        <Cpu aria-hidden size={13} />
        <span className={styles.triggerLabel}>{tUi(`models`)}</span>
        {triggerDetail === undefined ? undefined : <span className={styles.triggerDetail}>{triggerDetail}</span>}
        <span className={styles.triggerChevron}>
          <ChevronDown aria-hidden size={13} />
        </span>
      </button>

      {showPortal
        ? createPortal(
            <div
              className={styles.layer}
              data-mobile={showScrim || undefined}
              data-phase={expanded ? `open` : `closing`}
            >
              {showScrim ? (
                <Tap ariaHidden cn={styles.scrim} onClick={close} tabIndex={-1}>
                  {undefined}
                </Tap>
              ) : undefined}
              <dialog
                aria-labelledby={`${panelId}-title`}
                aria-modal={showScrim || undefined}
                className={styles.panel}
                data-mobile={showScrim || undefined}
                data-open-up={openUp || undefined}
                id={panelId}
                onCancel={onPanelCancel}
                onKeyDown={onPanelKey}
                open
                ref={panelRef}
                style={panelStyle}
                tabIndex={-1}
              >
                <div className={styles.header}>
                  {atRoot ? undefined : (
                    <Tap ariaLabel={tUi(`back`)} cn={styles.iconBtn} onClick={back}>
                      <ChevronLeft size={16} />
                    </Tap>
                  )}
                  <div className={styles.headerCopy}>
                    <h2 className={styles.title} id={`${panelId}-title`}>
                      {levelTitle}
                    </h2>
                    {atRoot ? <p className={styles.scope}>{scopeText}</p> : undefined}
                    {atPurpose && purposeHint !== undefined ? <p className={styles.scope}>{purposeHint}</p> : undefined}
                  </div>
                  <Tap ariaLabel={tUi(`close`)} cn={styles.iconBtn} onClick={close}>
                    <X size={16} />
                  </Tap>
                </div>

                <div className={styles.body} data-scroll="" key={levelTitle}>
                  {atRoot ? (
                    <>
                      <section className={styles.section}>
                        <Tap ariaExpanded={modelsOpen} cn={styles.sectionToggle} onClick={toggleModels}>
                          <span className={styles.sectionCopy}>
                            <span>{tUi(`purposes`)}</span>
                            {modelsOpen ? undefined : (
                              <span className={styles.sectionSummary}>
                                {purposeRows.map(row => row.title).join(` · `)}
                              </span>
                            )}
                          </span>
                          <span className={styles.sectionChevron} data-expanded={modelsOpen || undefined}>
                            <ChevronDown aria-hidden size={14} />
                          </span>
                        </Tap>
                        {modelsOpen ? (
                          <div className={styles.rows}>
                            {purposeRows.map(row => {
                              const Icon = purposeIcons[row.id];

                              return (
                                <button
                                  aria-label={row.label}
                                  className={styles.row}
                                  data-flash={row.flashed || undefined}
                                  data-level={row.id}
                                  disabled={saving}
                                  key={row.id}
                                  onClick={() => openLevel(row.id)}
                                  type="button"
                                >
                                  <span className={styles.rowCopy}>
                                    <span className={styles.rowTitle}>
                                      <Icon aria-hidden size={16} />
                                      {row.title}
                                    </span>
                                    <span className={styles.rowValue}>{row.value}</span>
                                  </span>
                                  <ChevronRight aria-hidden size={15} />
                                </button>
                              );
                            })}
                          </div>
                        ) : undefined}
                      </section>

                      {showParameters ? (
                        <section className={styles.section}>
                          <Tap ariaExpanded={parametersOpen} cn={styles.sectionToggle} onClick={toggleParameters}>
                            <span className={styles.sectionCopy}>
                              <span>{tUi(`parameters`)}</span>
                              {parametersOpen || parametersSummary === `` ? undefined : (
                                <span className={styles.sectionSummary}>{parametersSummary}</span>
                              )}
                            </span>
                            <span className={styles.sectionChevron} data-expanded={parametersOpen || undefined}>
                              <ChevronDown aria-hidden size={14} />
                            </span>
                          </Tap>
                          {parametersOpen ? (
                            <div className={styles.rows}>
                              {showQuality ? (
                                <button
                                  className={styles.row}
                                  data-flash={qualityFlashed || undefined}
                                  data-level="quality"
                                  disabled={saving}
                                  onClick={() => openLevel(`quality`)}
                                  type="button"
                                >
                                  <span className={styles.rowCopy}>
                                    <span className={styles.rowTitle}>
                                      <Sparkles aria-hidden size={16} />
                                      {tUi(`imageQuality`)}
                                    </span>
                                    <span className={styles.rowValue}>
                                      {loading ? tUi(`loading`) : imageQualityLabel}
                                    </span>
                                  </span>
                                  <ChevronRight aria-hidden size={15} />
                                </button>
                              ) : undefined}
                              {showReasoning ? (
                                <button
                                  className={styles.row}
                                  data-flash={reasoningFlashed || undefined}
                                  data-level="reasoning"
                                  disabled={saving}
                                  onClick={() => openLevel(`reasoning`)}
                                  type="button"
                                >
                                  <span className={styles.rowCopy}>
                                    <span className={styles.rowTitle}>
                                      <Brain aria-hidden size={16} />
                                      {tUi(`reasoning`)}
                                    </span>
                                    <span className={styles.rowValue}>{loading ? tUi(`loading`) : reasoningLabel}</span>
                                  </span>
                                  <ChevronRight aria-hidden size={15} />
                                </button>
                              ) : undefined}
                            </div>
                          ) : undefined}
                          {parametersOpen ? <p className={styles.note}>{tUi(`accountParameters`)}</p> : undefined}
                        </section>
                      ) : undefined}

                      {onOpenSettings === undefined ? undefined : (
                        <Tap cn={styles.settingsLink} onClick={onOpenSettings}>
                          <Settings2 aria-hidden size={16} />
                          {tUi(`enabledModels`)}
                        </Tap>
                      )}
                    </>
                  ) : undefined}

                  {atPurpose ? (
                    <>
                      {purposeNote === undefined ? undefined : <p className={styles.note}>{purposeNote}</p>}
                      {showSearch ? (
                        <div className={styles.search}>
                          <Search aria-hidden size={14} />
                          <input
                            aria-label={tUi(`findModel`)}
                            onChange={event => changeQuery(event.target.value)}
                            placeholder={tUi(`findModel`)}
                            ref={searchRef}
                            value={query}
                          />
                          {query ? (
                            <Tap
                              ariaLabel={tUi(`clearModelSearch`)}
                              cn={styles.iconBtn}
                              onClick={() => changeQuery(``)}
                            >
                              <X aria-hidden size={15} />
                            </Tap>
                          ) : undefined}
                        </div>
                      ) : undefined}
                      {purposeEmpty ? (
                        <div className={styles.empty}>
                          <p>{tUi(`noEnabledForPurpose`)}</p>
                          {onOpenSettings === undefined ? undefined : (
                            <Tap cn={styles.settingsLink} onClick={onOpenSettings}>
                              {tUi(`openSettings`)}
                            </Tap>
                          )}
                        </div>
                      ) : undefined}
                      {emptySearch ? <p className={styles.empty}>{tUi(`noModelMatches`)}</p> : undefined}
                      {optionGroups.map(group => (
                        <section className={styles.group} key={group.cost}>
                          <h3 className={styles.groupTitle}>{group.title}</h3>
                          {group.items.map(item => (
                            <Tap
                              ariaPressed={item.selected}
                              cn={styles.option}
                              disabled={saving}
                              key={item.id}
                              onClick={() => pickModel(item.id)}
                            >
                              <span className={styles.optionCopy}>
                                <span className={styles.optionTitle}>{item.title}</span>
                                <span className={styles.optionDescription}>{item.description}</span>
                              </span>
                              <span className={styles.check}>{item.selected ? <Check size={15} /> : undefined}</span>
                            </Tap>
                          ))}
                        </section>
                      ))}
                    </>
                  ) : undefined}

                  {atQuality ? choiceButtons(qualityOptions, pickQuality) : undefined}

                  {atReasoning ? choiceButtons(reasoningOptions, pickReasoning) : undefined}
                </div>

                {saving ? <output className={styles.status}>{tUi(`saving`)}</output> : undefined}
                {error === undefined ? undefined : (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}
              </dialog>
            </div>,
            document.body,
          )
        : undefined}
    </>
  );
};
