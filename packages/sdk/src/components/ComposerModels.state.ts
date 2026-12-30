/* eslint-disable functional/no-expression-statements */
import { AiConstants, type AiImageQuality, type AiReasoningChoice } from "@snappy/ai";
import { AiModelChoice, AiModels, type EnabledModels, type ModelChoices, type ModelPurpose } from "@snappy/ai/model";
import { Language } from "@snappy/ui";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import type { composerModelsLabels } from "./ComposerModels.labels";

import { PopupViewport } from "./PopupViewport";

export type ComposerModelsProps = {
  disabled?: boolean;
  enabled?: EnabledModels;
  imageQuality?: AiImageQuality;
  loading?: boolean;
  models?: ModelChoices;
  onBusyChange?: (busy: boolean) => void;
  onImageQualityChange?: (value: AiImageQuality) => boolean | Promise<boolean>;
  onModelChange?: (purpose: ModelPurpose, id: string) => boolean | Promise<boolean>;
  onOpenSettings?: () => void;
  onReasoningChange?: (value: AiReasoningChoice) => boolean | Promise<boolean>;
  reasoningEffort?: AiReasoningChoice;
  scope?: `home` | `task`;
};

type PanelLevel = `quality` | `reasoning` | `root` | ModelPurpose;

type Phase = `closed` | `closing` | `open` | `opening`;

const exitMs = 130;
const flashMs = 900;
const mobileQuery = `(max-width: 900px)`;
const panelMaxHeight = 520;
const panelWidth = 392;
const searchAfter = 5;
const wideMinWidth = 1100;
const localeOf = () => (Language.locale() === `en` ? `en` : `ru`);
const { reducedMotion } = PopupViewport;
const isMobileViewport = () => PopupViewport.isMobileViewport(mobileQuery);
const itemOf = (id: string | undefined) => AiModels.items.find(item => item.name === id);

export const useComposerModelsState = (
  labels: ReturnType<typeof composerModelsLabels>,
  {
    disabled = false,
    enabled,
    imageQuality = AiConstants.defaults.imageQuality,
    loading = false,
    models,
    onBusyChange,
    onImageQualityChange,
    onModelChange,
    onOpenSettings,
    onReasoningChange,
    reasoningEffort = AiConstants.defaults.reasoningEffort,
    scope = `home`,
  }: ComposerModelsProps,
) => {
  const purposeTitle: Record<ModelPurpose, string> = {
    chat: labels.text,
    image: labels.image,
    speechRecognition: labels.speech,
    vision: labels.vision,
    webSearch: labels.webSearch,
  };

  const purposeHint: Record<ModelPurpose, string> = {
    chat: labels.textDescription,
    image: labels.imageDescription,
    speechRecognition: labels.speechDescription,
    vision: labels.visionDescription,
    webSearch: labels.webSearchDescription,
  };

  const costTitle = {
    high: labels.highCost,
    low: labels.lowCost,
    medium: labels.mediumCost,
    unknown: labels.costUnknown,
  } as const;

  const qualityTitle: Record<AiImageQuality, string> = {
    auto: labels.auto,
    hd: `HD`,
    high: labels.qualityHigh,
    low: labels.qualityLow,
    medium: labels.qualityMedium,
    standard: labels.qualityStandard,
  };

  const reasoningTitle: Record<AiReasoningChoice, string> = {
    high: labels.qualityHigh,
    low: labels.qualityLow,
    medium: labels.qualityMedium,
    none: labels.off,
  };

  const reasoningHint: Record<AiReasoningChoice, string> = {
    high: labels.reasoningHigh,
    low: labels.reasoningLow,
    medium: labels.reasoningMedium,
    none: labels.reasoningOff,
  };

  const qualityHint: Record<AiImageQuality, string> = {
    auto: labels.qualityAutoDesc,
    hd: labels.qualityHdDesc,
    high: labels.qualityHighDesc,
    low: labels.qualityLowDesc,
    medium: labels.qualityMediumDesc,
    standard: labels.qualityStandardDesc,
  };

  const panelId = useId().replaceAll(`:`, ``);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const phaseRef = useRef<Phase>(`closed`);
  const exitTimer = useRef<number>(undefined);
  const rootScroll = useRef(0);
  const [phase, setPhase] = useState<Phase>(`closed`);
  const lastLevel = useRef<PanelLevel>(`root`);
  const [level, setLevel] = useState<PanelLevel>(`root`);
  const [modelsOpen, setModelsOpen] = useState(true);
  const [parametersOpen, setParametersOpen] = useState(false);
  const [query, setQuery] = useState(``);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | undefined>(undefined);
  const [flash, setFlash] = useState<string | undefined>(undefined);
  const [mobile, setMobile] = useState(false);
  const [wide, setWide] = useState(false);
  const [placement, setPlacement] = useState<ReturnType<typeof PopupViewport.placement>>();
  const allowed = enabled ?? AiModelChoice.defaultEnabled();
  const locale = localeOf();
  const expanded = phase === `opening` || phase === `open`;
  const mounted = phase !== `closed`;
  const locked = disabled || saving;

  const titleOf = (id: string | undefined) => {
    const item = itemOf(id);

    return item === undefined ? undefined : AiModelChoice.title(item, locale);
  };

  const purposeRows = AiModelChoice.purposes.map(purpose => {
    const options = AiModelChoice.allowed(purpose, allowed);
    const current = models?.[purpose];
    const selected = options.find(item => item.name === current) ?? options[0];

    const value = loading
      ? labels.loading
      : options.length === 0
        ? labels.noneEnabled
        : (titleOf(selected?.name) ?? labels.noneSelected);

    return {
      flashed: flash === purpose,
      id: purpose,
      label: `${purposeTitle[purpose]}: ${value}`,
      title: purposeTitle[purpose],
      value,
    };
  });

  const chatTitle = titleOf(models?.chat) ?? purposeRows.find(row => row.id === `chat`)?.value;

  const triggerDetail =
    wide && chatTitle !== undefined && chatTitle !== labels.noneEnabled && chatTitle !== labels.loading
      ? chatTitle
      : undefined;

  const scopeText = scope === `task` ? labels.thisTaskOnly : labels.futureTasks;
  const showParameters = onImageQualityChange !== undefined || onReasoningChange !== undefined;

  const parametersSummary = [
    onImageQualityChange === undefined ? undefined : qualityTitle[imageQuality],
    onReasoningChange === undefined ? undefined : reasoningTitle[reasoningEffort],
  ]
    .filter(part => part !== undefined)
    .join(` · `);

  const purpose = AiModelChoice.purposes.find(item => item === level);
  const purposeOptions = purpose === undefined ? [] : AiModelChoice.allowed(purpose, allowed);

  const filtered = purposeOptions.filter(item => {
    const needle = query.trim().toLowerCase();
    if (needle === ``) {
      return true;
    }

    return [item.name, AiModelChoice.title(item, locale), AiModelChoice.description(item, purpose ?? `chat`, locale)]
      .join(` `)
      .toLowerCase()
      .includes(needle);
  });

  const selectedName =
    purposeOptions.find(item => item.name === models?.[purpose ?? `chat`])?.name ?? purposeOptions[0]?.name;

  const optionGroups = AiModelChoice.groups(filtered).map(group => ({
    cost: group.cost,
    items: group.items.map(item => {
      const selected = item.name === selectedName;

      return {
        description: AiModelChoice.description(item, purpose ?? `chat`, locale),
        id: item.name,
        selected,
        title: AiModelChoice.title(item, locale),
      };
    }),
    title: costTitle[group.cost],
  }));

  const showSearch = purposeOptions.length > searchAfter;
  const atRoot = level === `root`;
  const atQuality = level === `quality`;
  const atReasoning = level === `reasoning`;
  const atPurpose = purpose !== undefined;

  const levelTitle = atRoot
    ? labels.models
    : atQuality
      ? labels.imageQuality
      : atReasoning
        ? labels.reasoning
        : purposeTitle[level];

  const setPhaseSafe = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const finishClose = useCallback(
    (focusTrigger: boolean) => {
      if (exitTimer.current !== undefined) {
        window.clearTimeout(exitTimer.current);
        exitTimer.current = undefined;
      }
      phaseRef.current = `closed`;
      setPhase(`closed`);
      setLevel(`root`);
      setQuery(``);
      setSaveError(undefined);
      if (focusTrigger) {
        triggerRef.current?.focus();
      }
    },
    [setQuery],
  );

  const close = useCallback(
    (focusTrigger: boolean) => {
      if (phaseRef.current === `closed` || phaseRef.current === `closing`) {
        return;
      }
      if (reducedMotion()) {
        finishClose(focusTrigger);

        return;
      }
      phaseRef.current = `closing`;
      setPhase(`closing`);
      exitTimer.current = window.setTimeout(() => {
        finishClose(focusTrigger);
      }, exitMs);
    },
    [finishClose],
  );

  useEffect(
    () => () => {
      window.clearTimeout(exitTimer.current);
    },
    [],
  );
  const open = () => {
    if (locked && !expanded) {
      return;
    }
    window.clearTimeout(exitTimer.current);
    exitTimer.current = undefined;
    setMobile(isMobileViewport());
    lastLevel.current = `root`;
    setLevel(`root`);
    setQuery(``);
    setSaveError(undefined);
    setPhaseSafe(reducedMotion() ? `open` : `opening`);
  };

  const toggle = () => {
    if (expanded) {
      close(true);

      return;
    }
    open();
  };

  const measure = () => {
    const trigger = triggerRef.current;
    if (trigger !== null) {
      setPlacement(
        PopupViewport.placement(trigger.getBoundingClientRect(), isMobileViewport(), panelWidth, panelMaxHeight),
      );
    }
  };

  const goRoot = () => {
    setLevel(`root`);
    setQuery(``);
    setSaveError(undefined);
    if (typeof window === `undefined`) {
      return;
    }
    window.requestAnimationFrame(() => {
      const scroller = panelRef.current?.querySelector(`[data-scroll]`);
      if (scroller instanceof HTMLElement) {
        scroller.scrollTop = rootScroll.current;
      }
    });
  };

  const openLevel = (next: PanelLevel) => {
    const scroller = panelRef.current?.querySelector(`[data-scroll]`);
    if (scroller instanceof HTMLElement) {
      rootScroll.current = scroller.scrollTop;
    }
    lastLevel.current = next;
    setLevel(next);
    setQuery(``);
    setSaveError(undefined);
  };

  const applySave = async (work: () => boolean | Promise<boolean>, flashId: string) => {
    const ok = await work();
    if (!ok) {
      setSaveError(labels.saveFailed);

      return;
    }
    setFlash(flashId);
    goRoot();
  };

  const runSave = async (work: () => boolean | Promise<boolean>, flashId: string) => {
    setSaving(true);
    setSaveError(undefined);
    try {
      await applySave(work, flashId);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : labels.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const pickModel = (id: string) => {
    if (purpose === undefined || onModelChange === undefined || saving) {
      return;
    }
    void runSave(async () => onModelChange(purpose, id), purpose);
  };

  const pickQuality = (value: AiImageQuality) => {
    if (onImageQualityChange === undefined || saving) {
      return;
    }
    setParametersOpen(true);
    void runSave(async () => onImageQualityChange(value), `quality`);
  };

  const pickReasoning = (value: AiReasoningChoice) => {
    if (onReasoningChange === undefined || saving) {
      return;
    }
    setParametersOpen(true);
    void runSave(async () => onReasoningChange(value), `reasoning`);
  };

  const toggleModels = () => {
    setModelsOpen(current => !current);
  };

  const toggleParameters = () => {
    setParametersOpen(current => !current);
  };

  const onPanelCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close(true);
  };

  const onPanelKey = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (![`ArrowDown`, `ArrowUp`, `Tab`].includes(event.key)) {
      return;
    }
    const root = panelRef.current;
    if (root === null) {
      return;
    }
    /* Keep native caret/selection keys inside the search field. The panel's
       arrow navigation is for its model and parameter rows only. */
    if (event.key !== `Tab` && event.target instanceof HTMLInputElement) {
      return;
    }
    const focusable = [
      ...root.querySelectorAll<HTMLElement>(
        `button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])`,
      ),
    ].filter(item => item.getAttribute(`aria-hidden`) !== `true` && item.closest(`[hidden], [inert]`) === null);
    if (focusable.length === 0) {
      return;
    }
    if (event.key !== `Tab`) {
      const choices = focusable.filter(item =>
        item.matches(`button[data-level],button[aria-pressed],button[aria-expanded]`),
      );
      if (choices.length === 0) {
        return;
      }
      event.preventDefault();
      const current = choices.findIndex(item => item.matches(`:focus`));

      const next =
        event.key === `ArrowDown` ? (current + 1) % choices.length : (current <= 0 ? choices.length : current) - 1;
      choices[next]?.focus();

      return;
    }
    if (!mobile) {
      /* This is a desktop popover. Continue from the trigger in document order
         instead of tabbing into the portaled panel at the end of <body>. */
      const pageFocusableItems = [
        ...document.querySelectorAll<HTMLElement>(
          `button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])`,
        ),
      ].filter(
        item =>
          item !== root &&
          !root.contains(item) &&
          item.getAttribute(`aria-hidden`) !== `true` &&
          item.closest(`[hidden], [inert]`) === null &&
          item.getClientRects().length > 0,
      );

      const trigger = triggerRef.current;
      const triggerIndex = trigger === null ? -1 : pageFocusableItems.indexOf(trigger);
      const next = pageFocusableItems[triggerIndex + (event.shiftKey ? -1 : 1)];
      event.preventDefault();
      close(false);
      next?.focus();

      return;
    }
    const [first] = focusable;
    const last = focusable.at(-1);
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === root)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  useEffect(() => {
    onBusyChange?.(saving);

    return () => onBusyChange?.(false);
  }, [onBusyChange, saving]);

  useEffect(() => {
    const media = window.matchMedia(`(min-width: ${wideMinWidth}px)`);

    const sync = () => {
      setWide(media.matches);
    };
    sync();
    media.addEventListener(`change`, sync);

    return () => media.removeEventListener(`change`, sync);
  }, []);

  useEffect(() => {
    if (flash === undefined) {
      return undefined;
    }
    const timer = window.setTimeout(() => setFlash(undefined), flashMs);

    return () => window.clearTimeout(timer);
  }, [flash]);

  useLayoutEffect(() => {
    if (!mounted) {
      return undefined;
    }
    measure();
    if (phase === `opening`) {
      setPhaseSafe(`open`);
    }
    const onWin = () => {
      setMobile(isMobileViewport());
      measure();
    };

    const onScroll = (event: Event) => {
      if (!isMobileViewport() && event.target instanceof Node && event.target.contains(triggerRef.current)) {
        measure();
      }
    };
    window.addEventListener(`scroll`, onScroll, true);
    window.addEventListener(`resize`, onWin);
    window.visualViewport?.addEventListener(`resize`, onWin);
    window.visualViewport?.addEventListener(`scroll`, onWin);

    return () => {
      window.removeEventListener(`scroll`, onScroll, true);
      window.removeEventListener(`resize`, onWin);
      window.visualViewport?.removeEventListener(`resize`, onWin);
      window.visualViewport?.removeEventListener(`scroll`, onWin);
    };
  }, [level, modelsOpen, mounted, parametersOpen, phase, query]);

  useEffect(() => {
    if (!expanded) {
      return undefined;
    }
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key !== `Escape` ||
        !(event.target instanceof Node) ||
        panelRef.current?.contains(event.target) !== true
      ) {
        return;
      }
      event.preventDefault();
      if (level !== `root`) {
        goRoot();

        return;
      }
      close(true);
    };

    const onPointer = (event: PointerEvent) => {
      const { target } = event;
      if (!(target instanceof Node)) {
        return;
      }
      if (panelRef.current?.contains(target) === true || triggerRef.current?.contains(target) === true) {
        return;
      }
      close(false);
    };
    window.addEventListener(`keydown`, onKey);
    window.addEventListener(`pointerdown`, onPointer);

    return () => {
      window.removeEventListener(`keydown`, onKey);
      window.removeEventListener(`pointerdown`, onPointer);
    };
  }, [close, expanded, level]);

  useEffect(() => {
    if (!expanded) {
      return;
    }
    if (level !== `root` && showSearch && !mobile) {
      searchRef.current?.focus();

      return;
    }
    const panel = panelRef.current;

    const selected =
      level === `root`
        ? panel?.querySelector<HTMLElement>(`[data-level="${CSS.escape(lastLevel.current)}"]`)
        : panel?.querySelector<HTMLElement>(`[aria-pressed="true"]`);
    (selected ?? panel)?.focus({ preventScroll: level === `root` });
  }, [expanded, level, mobile, showSearch]);

  return {
    atPurpose,
    atQuality,
    atReasoning,
    atRoot,
    back: goRoot,
    changeQuery: (value: string) => {
      setQuery(value);
      if (value === ``) {
        searchRef.current?.focus();
      }
      const scrollArea = panelRef.current?.querySelector(`[data-scroll]`);
      if (typeof scrollArea?.scrollTo === `function`) {
        scrollArea.scrollTo(0, 0);
      }
    },
    close: () => close(true),
    disabled: locked && !expanded,
    emptySearch: showSearch && filtered.length === 0 && query.trim() !== ``,
    error: saveError,
    expanded,
    imageQualityLabel: qualityTitle[imageQuality],
    levelTitle,
    loading,
    modelsOpen,
    onOpenSettings,
    onPanelCancel,
    onPanelKey,
    openLevel,
    openUp: placement?.openUp === true,
    optionGroups,
    panelId,
    panelRef,
    panelStyle: placement?.style,
    parametersOpen,
    parametersSummary,
    pickModel,
    pickQuality,
    pickReasoning,
    purposeEmpty: purpose !== undefined && purposeOptions.length === 0,
    purposeHint: purpose === undefined ? undefined : purposeHint[purpose],
    purposeNote: purpose === `speechRecognition` ? labels.dictationHint : undefined,
    purposeRows,
    qualityFlashed: flash === `quality`,
    qualityOptions: AiConstants.imageQuality.map(value => ({
      hint: qualityHint[value],
      selected: value === imageQuality,
      title: qualityTitle[value],
      value,
    })),
    query,
    reasoningFlashed: flash === `reasoning`,
    reasoningLabel: reasoningTitle[reasoningEffort],
    reasoningOptions: AiConstants.reasoningEffort.map(value => ({
      hint: reasoningHint[value],
      selected: value === reasoningEffort,
      title: reasoningTitle[value],
      value,
    })),
    saving,
    scopeText,
    searchRef,
    showParameters,
    showPortal: mounted && typeof document !== `undefined`,
    showQuality: onImageQualityChange !== undefined,
    showReasoning: onReasoningChange !== undefined,
    showScrim: mobile,
    showSearch,
    toggle,
    toggleModels,
    toggleParameters,
    triggerDetail,
    triggerRef,
  };
};
