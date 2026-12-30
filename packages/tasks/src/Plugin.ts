import type { AgentToolGroup } from "@snappy/agent";
import type { AiChatMessage, AiChatModel } from "@snappy/ai";
import type { StructuredPrompt } from "@snappy/core";
import type { Locale } from "@snappy/intl";

import type {
  TaskArtifact,
  TaskAttachment,
  TaskAutonomy,
  TaskMessage,
  TaskNode,
  TaskStatus,
  TaskStep,
  TaskStepStatus,
  TaskView,
} from "./Types";

export type TaskPluginAgentInput = {
  maxRounds?: number;
  onText?: (text: string) => void;
  systemPrompt: StructuredPrompt;
  tools?: (() => Record<string, AgentToolGroup>) | Record<string, AgentToolGroup>;
};

export type TaskPluginAgentResult = { answer: string; messages: AiChatMessage[]; stopped: boolean };

export type TaskPluginContext = {
  addArtifact: (input: {
    kind: string;
    metadata?: Record<string, unknown>;
    mime?: string;
    text?: string;
    title?: string;
    url?: string;
  }) => Promise<TaskArtifact>;
  addMessage: (role: `assistant` | `user`, content: string, attachments?: TaskAttachment[]) => Promise<TaskMessage>;
  askHuman: (question: string, options?: string[]) => Promise<string>;
  chatModel: () => Promise<AiChatModel>;
  delegate: (input: TaskPluginDelegateInput) => Promise<TaskNode | TaskPluginDelegateError | undefined>;
  delegates?: readonly { description: string; id: string }[];
  generateImage: (input: {
    caption?: string;
    prompt: string;
    sourceUrls?: readonly string[];
    title?: string;
  }) => Promise<TaskPluginImageResult>;
  getTask: () => Promise<TaskNode | undefined>;
  locale: Locale;
  previousResult?: TaskView;
  project?: TaskPluginProject;
  recordCost: (costRub: number) => Promise<void>;
  runAgent: (input: TaskPluginAgentInput) => Promise<TaskPluginAgentResult>;
  setStatus: (status: TaskStatus, view?: TaskView) => Promise<void>;
  setStep: (id: string, status: TaskStepStatus, detail?: string) => Promise<void>;
  setSteps: (steps: readonly TaskStep[]) => Promise<void>;
  setView: (view: TaskView) => Promise<void>;
  readonly taskId: string;
  readonly userId: string;
  webSearch: (query: string) => Promise<string>;
};

export type TaskPluginCopy = { description: string; examples?: readonly string[]; name: string; placeholder?: string };

export type TaskPluginDelegateError = { error: string };

export type TaskPluginDelegateInput = { autonomy?: TaskAutonomy; goal: string; pluginId?: string; title?: string };

export type TaskPluginImageResult = { artifact: TaskArtifact; url: string };

export type TaskPluginInfo = TaskPluginManifest & { enabled: boolean };

export type TaskPluginManifest = TaskPluginCopy & {
  id: string;
  locales?: Partial<Record<Locale, TaskPluginCopy>>;
  required?: boolean;
  steps?: readonly TaskPluginStep[];
};

export type TaskPluginMatchInput = {
  attachments?: readonly TaskAttachment[];
  autonomy?: TaskAutonomy;
  goal: string;
  projectId?: string;
};

export type TaskPluginProject = { id: string; name: string; root: string };

export type TaskPluginStep = { id: string; title: string };

export type TaskServerPlugin = {
  acceptsDelegation?: `generalist` | `specialist`;
  handlesImages?: boolean;
  manifest: TaskPluginManifest;
  match?: (input: TaskPluginMatchInput) => number | Promise<number>;
  run: (context: TaskPluginContext) => Promise<void>;
};
