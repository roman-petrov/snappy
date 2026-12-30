import type { TaskAttachment } from "@snappy/tasks";
import type { ReactNode } from "react";

import type { ComposerModelsProps } from "./ComposerModels";

import { composerLabels } from "./Composer.labels";
import { useComposerState } from "./Composer.state";
import { ComposerView } from "./Composer.view";

export type ComposerProps = {
  autoFocus?: boolean;
  busy?: boolean;
  canStop?: boolean;
  controls?: ReactNode;
  disabled?: boolean;
  draft: string;
  extra?: ReactNode;
  hint?: string;
  model?: string;
  modelsPanel?: ComposerModelsProps;
  onDraftChange: (value: string) => void;
  onModelChange?: (model: string) => void;
  onSend: (input: { attachments: TaskAttachment[]; model?: string }) => boolean | Promise<boolean>;
  onStop?: () => void;
  placeholder?: string;
  sendBlocked?: boolean;
  showStopButton?: boolean;
  toolbar?: ReactNode;
};

export const Composer = (props: ComposerProps) => <ComposerView {...useComposerState(composerLabels(), props)} />;
